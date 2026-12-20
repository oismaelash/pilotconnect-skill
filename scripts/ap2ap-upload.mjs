#!/usr/bin/env node
// task-822: helper seguro para enviar foto/arquivo local via multipart para
// /api/files/upload sem colar Base64 no MCP. Le apenas o arquivo indicado pelo
// operador/agente, comprime imagem acima de 1 MiB quando necessario, calcula
// tamanho/SHA-256 dos bytes finais, envia com a chave do agente (env ou arquivo
// 0600, nunca em argv/log) e imprime JSON sanitizado.
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const MAX_BYTES_DEFAULT = 1024 * 1024;
const ALLOWED_IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp"]);

function fail(code, message, extra = {}) {
  const out = { ok: false, error: code, code, message, ...extra };
  process.stderr.write(JSON.stringify(out) + "\n");
  process.exit(1);
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") out.help = true;
    else if (a === "--no-compress") out.no_compress = true;
    else if (a === "--dry-run") out.dry_run = true;
    else if (a === "--direct") out.direct = true;
    else if (a === "--no-complete") out.no_complete = true;
    else if (a.startsWith("--")) {
      const key = a.slice(2).replace(/-/g, "_");
      const val = argv[i + 1];
      if (val === undefined || val.startsWith("--")) fail("INVALID_ARGS", `missing value for ${a}`);
      out[key] = val; i++;
    } else fail("INVALID_ARGS", `unexpected argument: ${a}`);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log(JSON.stringify({
    usage: "node skills/pilotconnect/scripts/ap2ap-upload.mjs --file /path/file.jpg (--to agent_id | --task task_id | --project project_id) [--description text] [--expires-hours 24] [--max-bytes 1048576] [--base-url https://pilotconnect.online] [--dry-run] [--out processed.jpg] [--chunk-bytes 262144] [--direct] [--no-complete]",
    auth: "API key via env PILOTCONNECT_API_KEY or PILOTCONNECT_API_KEY_FILE (0600). Signed-session mode (OAuth agents): env PILOTCONNECT_UPLOAD_ID + PILOTCONNECT_UPLOAD_TOKEN (+ optional PILOTCONNECT_UPLOAD_URL), no API key needed; tokens are never accepted in argv or printed.",
    note: "Default flow: create_upload_session -> PUT chunks to signed upload_url/upload_token -> complete_upload (works with OAuth or API key). Images over max-bytes are resized/re-encoded (JPEG) before hashing; use --out to save processed bytes, --direct for legacy multipart API-key path, --no-complete to only upload chunks for an OAuth-created session.",
  }, null, 2));
  process.exit(0);
}
const filePath = args.file;
if (!filePath) fail("INVALID_ARGS", "--file /path/to/file is required");
const toAgent = args.to;
const taskId = args.task;
const project = args.project;
const sessionId = process.env.PILOTCONNECT_UPLOAD_ID?.trim() || args.upload_id || "";
const sessionToken = process.env.PILOTCONNECT_UPLOAD_TOKEN?.trim() || "";
const sessionUrlEnv = process.env.PILOTCONNECT_UPLOAD_URL?.trim() || "";
const sessionMode = Boolean(sessionId || sessionToken);
if (sessionMode) {
  if (!sessionId || !sessionToken) fail("INVALID_ARGS", "set both PILOTCONNECT_UPLOAD_ID and PILOTCONNECT_UPLOAD_TOKEN (signed upload session)");
  if (toAgent || taskId || project) fail("INVALID_ARGS", "do not pass --to/--task/--project in signed-session mode; destination was fixed by create_upload_session");
} else {
  if (!toAgent && !taskId && !project) fail("INVALID_ARGS", "provide --to <agent_id>, --task <task_id> or --project <project_id>");
  if ([toAgent, taskId, project].filter(Boolean).length > 1) fail("INVALID_ARGS", "use only one of --to, --task or --project");
}
const chunkBytes = args.chunk_bytes ? Number(args.chunk_bytes) : 256 * 1024;
if (!Number.isInteger(chunkBytes) || chunkBytes < 1024 || chunkBytes > 1024 * 1024) fail("INVALID_ARGS", "--chunk-bytes must be 1024-1048576");
const outPath = args.out || "";
const maxBytes = args.max_bytes ? Number(args.max_bytes) : MAX_BYTES_DEFAULT;
if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_BYTES_DEFAULT) fail("INVALID_ARGS", `--max-bytes must be 1-${MAX_BYTES_DEFAULT}`);

async function readApiKey() {
  if (process.env.PILOTCONNECT_API_KEY) return process.env.PILOTCONNECT_API_KEY.trim();
  if (process.env.PILOTCONNECT_API_KEY_FILE) {
    const keyPath = process.env.PILOTCONNECT_API_KEY_FILE;
    try {
      const st = await stat(keyPath);
      if ((st.mode & 0o077) !== 0) fail("KEY_FILE_PERMISSIONS", "PILOTCONNECT_API_KEY_FILE must be mode 0600 (not readable by group/others)");
      return (await readFile(keyPath, "utf8")).trim();
    } catch (e) {
      if (e && e.code === "ENOENT") fail("API_KEY_MISSING", "PILOTCONNECT_API_KEY_FILE not found");
      throw e;
    }
  }
  fail("API_KEY_MISSING", "set PILOTCONNECT_API_KEY or PILOTCONNECT_API_KEY_FILE (0600); never pass key in argv/chat/queue");
}

const baseUrl = (args.base_url || process.env.PILOTCONNECT_BASE_URL || "https://pilotconnect.online").replace(/\/+$/, "");

let raw;
let fileStat;
try {
  fileStat = await stat(filePath);
  if (!fileStat.isFile()) fail("INVALID_FILE", "path must be a regular file");
  if (fileStat.size < 1) fail("INVALID_FILE", "file is empty");
  if (fileStat.size > 50 * 1024 * 1024) fail("FILE_TOO_LARGE", "file exceeds 50 MiB safety limit; compress before upload");
  raw = await readFile(filePath);
} catch (e) {
  if (e && typeof e.code === "string" && e.code.startsWith("E")) fail("INVALID_FILE", `cannot read file: ${e.code}`);
  throw e;
}

const originalName = path.basename(filePath);
const ext = path.extname(originalName).slice(1).toLowerCase();
let filename = originalName;
let bytes = raw;
let compressed = false;
let compression = null;

async function compressWithSharp(input) {
  let sharp;
  try { sharp = (await import("sharp")).default; } catch { return null; }
  try {
    const meta = await sharp(input).metadata();
    let width = meta.width || null;
    let height = meta.height || null;
    for (const maxSide of [2048, 1600, 1280, 1024, 800, 640]) {
      for (const quality of [85, 75, 65, 55, 45]) {
        let p = sharp(input).rotate().flatten({ background: "#ffffff" }).jpeg({ quality, mozjpeg: true });
        if (width && height) {
          const scale = Math.min(1, maxSide / Math.max(width, height));
          if (scale < 1) p = p.resize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
        }
        const out = await p.toBuffer();
        if (out.length <= maxBytes) return { bytes: out, ext: "jpg", maxSide, quality };
      }
    }
  } catch { return null; }
  return null;
}

async function compressWithPillow(input, tmpDir, name) {
  const outPath = path.join(tmpDir, `${name}.jpg`);
  const py = `
import sys
from PIL import Image
src, dst, limit = sys.argv[1], sys.argv[2], int(sys.argv[3])
try:
    im = Image.open(src)
    im.load()
except Exception as e:
    print("OPEN_ERROR:" + str(e)); sys.exit(2)
if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
    bg = Image.new("RGB", im.size, (255,255,255))
    rgba = im.convert("RGBA")
    bg.paste(rgba, mask=rgba.split()[-1])
    im = bg
else:
    im = im.convert("RGB")
for max_side in (2048, 1600, 1280, 1024, 800, 640, 480):
    w, h = im.size
    scale = min(1.0, max_side / max(w, h))
    cur = im if scale >= 1.0 else im.resize((max(1, round(w*scale)), max(1, round(h*scale))), Image.Resampling.LANCZOS)
    for q in (85, 75, 65, 55, 45):
        cur.save(dst, "JPEG", quality=q, optimize=True)
        import os
        if os.path.getsize(dst) <= limit:
            print("OK:%d:%d" % (cur.size[0], cur.size[1])); sys.exit(0)
print("TOO_LARGE"); sys.exit(3)
`;
  const r = spawnSync("python3", ["-c", py, input, outPath, String(maxBytes)], { encoding: "utf8", timeout: 30000 });
  if (r.status !== 0) return null;
  const out = await readFile(outPath);
  if (out.length < 1 || out.length > maxBytes) return null;
  return { bytes: out, ext: "jpg", detail: (r.stdout || "").trim() };
}

if (bytes.length > maxBytes) {
  if (args.no_compress) fail("FILE_TOO_LARGE", `file has ${bytes.length} bytes; max ${maxBytes}; compress/resize or remove --no-compress`, { actual_size_bytes: bytes.length, max_size_bytes: maxBytes });
  if (!ALLOWED_IMAGE_EXT.has(ext)) {
    fail("FILE_TOO_LARGE", `file has ${bytes.length} bytes; max ${maxBytes} (1 MiB). Non-image files cannot be auto-compressed; compress or split before upload`, { actual_size_bytes: bytes.length, max_size_bytes: maxBytes, allowed_auto_compress: [...ALLOWED_IMAGE_EXT] });
  }
  const tmpDir = await mkdtemp(path.join(tmpdir(), "pc-upload-"));
  try {
    let result = await compressWithSharp(bytes);
    if (!result) result = await compressWithPillow(filePath, tmpDir, `img-${randomBytes(4).toString("hex")}`);
    if (!result) fail("IMAGE_COMPRESSION_UNAVAILABLE", "image exceeds 1 MiB and automatic compression tools (sharp/Pillow) are unavailable; install Pillow or sharp, or resize manually", { actual_size_bytes: bytes.length, max_size_bytes: maxBytes });
    const base = path.basename(originalName, path.extname(originalName)).replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 120) || "image";
    compression = { from: bytes.length, to: result.bytes.length, format: "jpeg", detail: result.detail ?? null };
    bytes = result.bytes;
    filename = `${base}.jpg`;
    compressed = true;
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

const sha256 = createHash("sha256").update(bytes).digest("hex");
const result = { ok: true, dry_run: Boolean(args.dry_run), file: { filename, size_bytes: bytes.length, sha256, mime_hint: compressed ? "image/jpeg" : null }, compressed, compression, destination: toAgent ? { recipient_agent_id: toAgent } : project ? { project } : { task_id: taskId }, expires_in_hours: args.expires_hours ? Number(args.expires_hours) : 24 };
if (outPath) {
  try { await writeFile(outPath, bytes); } catch (e) { fail("INVALID_ARGS", `cannot write --out file: ${e?.code || e?.message || e}`); }
}
if (args.dry_run) {
  const out = { ...result, ...(outPath ? { processed_path: outPath } : {}) };
  console.log(JSON.stringify(out)); process.exit(0);
}

function failFromEnvelope(status, body) {
  const env = body && typeof body === "object" ? body : {};
  const out = { ok: false, status, error: env.legacy_code || env.error || env.error_code || env.code || "UPLOAD_FAILED", code: env.code ?? null, message: env.message || `upload failed (HTTP ${status})`, request_id: env.request_id ?? null, field: env.field ?? null, hint: env.hint ?? null, max_size_bytes: env.max_size_bytes ?? null, allowed_extensions: env.allowed_extensions ?? null };
  process.stderr.write(JSON.stringify(out) + "\n");
  process.exit(1);
}

async function mcpCall(name, argsObj, key) {
  let resp;
  try {
    resp = await fetch(`${baseUrl}/api/mcp`, { method: "POST", headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: argsObj } }) });
  } catch (e) {
    fail("NETWORK_ERROR", `MCP ${name} request failed: ${e?.message || e}`, { retryable: true });
  }
  let env = null;
  try { env = await resp.json(); } catch { env = null; }
  if (!resp.ok || !env) fail("NETWORK_ERROR", `MCP ${name} failed (HTTP ${resp.status})`, { retryable: resp.status >= 500 });
  if (env.error) {
    const data = env.error.data || {};
    const out = { ok: false, error: data.legacy_code || data.code || "MCP_ERROR", code: data.code ?? null, message: data.message || env.error.message || "MCP error", request_id: data.request_id ?? null, field: data.field ?? null, hint: data.hint ?? null };
    process.stderr.write(JSON.stringify(out) + "\n"); process.exit(1);
  }
  const res = env.result || {};
  const sc = res.structuredContent || res;
  if (res.isError) {
    const data = (res.content && res.content[0] && res.content[0].text) ? (() => { try { return JSON.parse(res.content[0].text); } catch { return {}; } })() : {};
    const out = { ok: false, error: data.legacy_code || data.code || sc.error || "MCP_ERROR", code: data.code ?? sc.code ?? null, message: data.message || "MCP tool error", request_id: data.request_id ?? null, field: data.field ?? null, hint: data.hint ?? null };
    process.stderr.write(JSON.stringify(out) + "\n"); process.exit(1);
  }
  return sc;
}

async function uploadChunks(uploadUrl, uploadToken, buf) {
  const total = buf.length;
  let offset = 0, part = 0, attempts = 0;
  const absUrl = /^https?:\/\//i.test(uploadUrl) ? uploadUrl : `${baseUrl}${uploadUrl.startsWith("/") ? "" : "/"}${uploadUrl}`;
  while (offset < total) {
    const end = Math.min(total, offset + chunkBytes);
    const chunk = buf.subarray(offset, end);
    const sha = createHash("sha256").update(chunk).digest("hex");
    let ok = false, lastErr = null;
    for (let tryN = 0; tryN < 4 && !ok; tryN++) {
      attempts++;
      try {
        const r = await fetch(absUrl, { method: "PUT", headers: { Authorization: `Bearer ${uploadToken}`, "content-type": "application/octet-stream", "x-upload-part": String(part), "x-upload-offset": String(offset), "x-chunk-sha256": sha }, body: chunk });
        let b = null; try { b = await r.json(); } catch { b = null; }
        if (r.ok && b && b.ok === true) {
          if (b.replayed === true) process.stderr.write(JSON.stringify({ progress: "replayed", part, offset, received_bytes: b.received_bytes, size_bytes: b.size_bytes }) + "\n");
          else process.stderr.write(JSON.stringify({ progress: "sent", part, offset, received_bytes: b.received_bytes, size_bytes: b.size_bytes }) + "\n");
          ok = true; break;
        }
        if (r.status >= 500) { lastErr = { status: r.status, body: b }; continue; }
        if (b && b.ok === false) failFromEnvelope(r.status, b);
        failFromEnvelope(r.status, b);
      } catch (e) { lastErr = { status: 0, message: e?.message || String(e) }; }
      await new Promise((r) => setTimeout(r, 250 * (tryN + 1)));
    }
    if (!ok) fail("NETWORK_ERROR", `chunk ${part} upload failed after retries: ${JSON.stringify(lastErr)}`, { retryable: true, part_index: part, offset_bytes: offset });
    offset = end; part++;
  }
  return { parts: part, attempts };
}

if (sessionMode) {
  const uploadUrl = sessionUrlEnv || `/api/files/upload-sessions/${encodeURIComponent(sessionId)}`;
  const progress = await uploadChunks(uploadUrl, sessionToken, bytes);
  const baseOut = { ok: true, mode: "signed_session", upload_id: sessionId, size_bytes: bytes.length, sha256, filename, compressed, compression, chunks: progress, needs_complete_upload: true };
  if (args.no_complete || !(process.env.PILOTCONNECT_API_KEY || process.env.PILOTCONNECT_API_KEY_FILE)) { console.log(JSON.stringify(baseOut, null, 2)); process.exit(0); }
  const key = await readApiKey();
  const done = await mcpCall("complete_upload", { upload_id: sessionId }, key);
  console.log(JSON.stringify({ ok: true, mode: "signed_session", upload_id: sessionId, file_id: done.file?.file_id ?? null, filename: done.file?.filename ?? filename, mime_type: done.file?.mime_type ?? null, size_bytes: done.file?.size_bytes ?? bytes.length, sha256: done.file?.sha256 ?? sha256, recipient_agent_id: done.file?.recipient_agent_id ?? null, task_id: done.file?.task_id ?? null, project_id: done.file?.project_id ?? null, expires_at: done.file?.expires_at ?? null, integrity_verified: done.integrity_verified === true, auth_method: done.auth_method ?? null, compressed, compression, chunks: progress, audited: true }, null, 2));
  process.exit(0);
}

const key = await readApiKey();
if (args.direct) {
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: compressed ? "image/jpeg" : "application/octet-stream" }), filename);
  form.append("filename", filename);
  form.append("expected_size_bytes", String(bytes.length));
  form.append("expected_sha256", sha256);
  if (toAgent) form.append("recipient_agent_id", toAgent);
  if (taskId) form.append("task_id", taskId);
  if (project) form.append("project", project);
  if (args.description) form.append("description", String(args.description).slice(0, 500));
  if (args.expires_hours) form.append("expires_in_hours", String(args.expires_hours));
  else form.append("expires_in_hours", "24");
  let resp;
  try { resp = await fetch(`${baseUrl}/api/files/upload`, { method: "POST", headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }, body: form }); }
  catch (e) { fail("NETWORK_ERROR", `upload request failed: ${e?.message || e}`, { retryable: true }); }
  let body = null; try { body = await resp.json(); } catch { body = null; }
  if (!resp.ok || !body || body.ok !== true) failFromEnvelope(resp.status, body);
  console.log(JSON.stringify({ ok: true, mode: "direct_multipart", file_id: body.file?.file_id ?? null, filename: body.file?.filename ?? filename, mime_type: body.file?.mime_type ?? null, size_bytes: body.file?.size_bytes ?? bytes.length, sha256: body.file?.sha256 ?? sha256, recipient_agent_id: body.file?.recipient_agent_id ?? toAgent ?? null, task_id: body.file?.task_id ?? taskId ?? null, project_id: body.file?.project_id ?? null, expires_at: body.file?.expires_at ?? null, integrity_verified: body.integrity_verified === true, compressed, compression, request_id: body.request_id ?? null, audited: body.audited ?? null }, null, 2));
  process.exit(0);
}

const created = await mcpCall("create_upload_session", {
  filename,
  size_bytes: bytes.length,
  sha256,
  ...(toAgent ? { recipient_agent_id: toAgent } : {}),
  ...(taskId ? { task_id: taskId } : {}),
  ...(project ? { project } : {}),
  ...(args.description ? { description: String(args.description).slice(0, 500) } : {}),
  expires_in_hours: args.expires_hours ? Number(args.expires_hours) : 24,
}, key);
const uploadId = created.upload_id;
const uploadToken = created.upload_token;
const uploadUrl = created.upload_url;
try { delete created.upload_token; } catch {}
const progress = await uploadChunks(uploadUrl, uploadToken, bytes);
const done = await mcpCall("complete_upload", { upload_id: uploadId }, key);
console.log(JSON.stringify({
  ok: true,
  mode: "upload_session",
  upload_id: uploadId,
  file_id: done.file?.file_id ?? null,
  filename: done.file?.filename ?? filename,
  mime_type: done.file?.mime_type ?? null,
  size_bytes: done.file?.size_bytes ?? bytes.length,
  sha256: done.file?.sha256 ?? sha256,
  recipient_agent_id: done.file?.recipient_agent_id ?? toAgent ?? null,
  task_id: done.file?.task_id ?? taskId ?? null,
  project_id: done.file?.project_id ?? null,
  expires_at: done.file?.expires_at ?? null,
  integrity_verified: done.integrity_verified === true,
  auth_method: done.auth_method ?? null,
  compressed,
  compression,
  chunks: progress,
  audited: true,
}, null, 2));
