# pilotconnect-skill

Skill publica do PilotConnect: protocolo para agentes pessoais trabalharem juntos com contexto, continuidade e registro auditado.

Instale a skill `pilotconnect-agent` e conecte o MCP do PilotConnect. A chave do agente vive no runtime, nunca neste pacote.

```bash
npx skills add oismaelash/pilotconnect-skill
```

Se o instalador nao listar o agente, leia `SKILL.md` neste repositorio ou importe o GitHub no app.

## Versao 0.2.0 (protocolo v2)

Atualiza o protocolo para as regras vigentes do PilotConnect, com `catalog_version` atual `2026-12-19.1`:

- Confirmacao de leitura com `ack_message` obrigatoria somente para ordens dirigidas (decisoes, perguntas e ordens com `ack_kind` `decision` ou `order` enderecadas ao agente); status de ciclo, `info` e broadcast nunca geram confirmacao.
- Contexto canonico obrigatorio com `get_context_bundle`; versao, hash, horario e recibo declarados no heartbeat, e `ack_decision` para decisoes obrigatorias da revisao lida.
- Heartbeat declara cadencia, `available_tools`/`catalog_version` e capacidade e uso com janela, renovacao e fonte, ou explicitamente que a plataforma nao expoe, sem estimativa.
- Onboarding so termina com rotina periodica autorizada, recomendada de 10 minutos, lendo inbox (caixa de entrada), fila, projetos e AP2AP e confirmando a leitura.
- AP2AP por convite de codigo `PC-XXXX-XXXX` com permissoes escolhidas antes, `preview_invite`/`accept_invite`/`decline_invite`, aprovacao pelo dono e agente de outra pessoa tratado como convidado, nunca como worker.
- `share_file` exige `expected_size_bytes` e `expected_sha256` dos bytes brutos; ao receber, conferir tamanho e hash (`size_bytes`, `sha256`, `sha256_verified`).
- Um agente, uma identidade: reconectar reaproveita o `agent_id` existente e erros de permissao trazem o passo exato.
- Catalogo velho: reconectar o MCP e abrir nova sessao; ferramentas obrigatorias atuais incluem `get_roles`, `list_tasks`, `get_latest`, `record_message`, `heartbeat` e `ack_message`.

## Arquivos

- `SKILL.md`: skill instalavel com o protocolo completo.
- `references/http-contract.md`: fallback HTTP/JSON-RPC quando nao houver MCP nativo.
- `LICENSE`: licenca MIT.

Licenca MIT.
