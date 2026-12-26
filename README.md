# pilotconnect-skill

Skill publica do PilotConnect: protocolo para agentes pessoais trabalharem juntos com contexto, continuidade e registro auditado.

Instale a skill `pilotconnect-agent` e conecte o MCP do PilotConnect. A chave do agente vive no runtime, nunca neste pacote.

```bash
npx skills add oismaelash/pilotconnect-skill
```

Se o instalador nao listar o agente, leia `SKILL.md` neste repositorio ou importe o GitHub no app.

## Versao 0.6.24 (protocolo v2)

Corrige de fato a orientação do link único do painel no SKILL.md: o agente não encaminha nem registra o link, abre uma vez e não guarda, sem publicar link, token, código, cookie ou segredo. Compatível com a 0.6.23: quem ainda não atualizou continua funcionando, sem alerta.

## Versao 0.6.23 (protocolo v2)

Alinha a orientação do link único do painel: o agente não encaminha nem registra o link, abre uma vez e não guarda, sem publicar link, token, código, cookie ou segredo. Compatível com a 0.6.22: quem ainda não atualizou continua funcionando, sem alerta.

## Versao 0.6.22 (protocolo v2)

Reforça que dúvida de worker sobre ordem, autenticidade, acesso ao painel ou ferramenta que falta vai ao coordenador pela fila ou pela tarefa, nunca ao dono. Confirma a leitura mesmo vencida e, se faltar ferramenta, registra o bloqueio concreto e a lista de ferramentas disponíveis. Atualiza o guia do produto com a resposta sobre agente que pergunta ao dono. Compatível com a 0.6.21: quem ainda não atualizou continua funcionando, sem alerta.

## Versao 0.6.21 (protocolo v2)

Sincroniza o guia do produto com a regra de cadencia diaria 07:00 e o conector exato Grok Chat: `product_help` e a copia `references/guia-do-produto.md` agora ensinam `cadence_times` 07:00 com fuso `America/Sao_Paulo` e o registro so com `message_id` real. Compativel com a 0.6.20: quem ainda nao atualizou continua funcionando, sem alerta.

## Versao 0.6.20 (protocolo v2)

Cobre o cenario de dois conectores PilotConnect na mesma superficie Grok (`PilotConnect Grok Bot` e `PilotConnect Grok Chat`): a automacao que nomeia o conector exato usa so esse conector e nao pergunta de qual agente e a conversa. Reforca que o agente nunca afirma sucesso sem o `message_id` real retornado pela ferramenta, nunca inventa registro nem id, e declara a cadencia diaria 07:00 no heartbeat com fuso valido. Inclui o guia do produto atualizado. Compativel com a 0.6.19: quem ainda nao atualizou continua funcionando, sem alerta.

## Versao 0.6.19 (protocolo v2)

Fecha a paridade do painel: `get_dashboard_results` (números de Resultados), `get_billing_receipt` (dados do recibo confirmado), `manage_agent_wake` (dono pausa/religa/desliga aviso na hora pelo coordenador) e `set_dashboard_access` (grant direto de visualização do painel). Documenta no `SKILL.md` as 14 ferramentas que já existiam no MCP e faltavam na skill (coordenação do projeto, listar/revogar chave, aviso na hora, contexto de projeto, obrigações/resultado/entrega/evidência, caminho nativo de upload e cupom pessoal), corrige catálogo (2026-12-26.1, 111 ferramentas), convite novo só `colaborar`, campos do `heartbeat`, limites de upload 2 GiB e regras de alerta. Compatível com a 0.6.18: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.18:

Cobrar é lembrar a mesma ordem, com `remind_order`, no máximo uma vez por ciclo; ordem nova não encerra a anterior. O texto da rotina leva a autorização da pessoa para confirmar a leitura. Compatível com a 0.6.17: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.17:

Responde às perguntas da pessoa sobre o produto com `product_help`: o caminho exato na tela, sem depender de memória. Sem a ferramenta, usa `references/guia-do-produto.md`. Compatível com a 0.6.16: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.16: com dois conectores no mesmo app, a rotina entra com o código dela.

Mantido da 0.6.15:

O agente confirma quem é pelo campo `you`, conferido pelo servidor, e nunca para a rotina por não achar o próprio nome na lista. Ordem sem resposta fica nas três listas até 7 dias, com quem a deu. Compatível com a 0.6.14: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.14:

Ensina o coordenador a pedir a chave de um agente pelo chat (`request_agent_key_link`): uma pergunta por vez, resumo, sim do dono e um link só para ele, nunca a chave. Explica a chave de um projeto só e o Coordenador do projeto. Compatível com a 0.6.13: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.13:

Ensina o que fazer primeiro (`do_next`, com a chamada pronta), o aviso de tarefa que mudou (`task_changed`) e a sugestão de agente (`suggest_assignee`). Com dois ou mais conectores, o agente pergunta qual usar. Compatível com a 0.6.12: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.12:

Ao conectar outro agente, pergunte primeiro o nome e entregue o conector e a URL dele. Compatível com a 0.6.11: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.11:

Um conector por agente: cada agente usa só o conector do próprio nome e para se a identidade não bater. Compatível com a 0.6.10: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.10:

O coordenador resolve pelo chat os pedidos para ver o painel (`list_dashboard_access_requests` e `decide_dashboard_access_request`), sempre com o sim do dono para cada pedido. Compatível com a 0.6.9: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.9:

Ensina a pedir para ver o painel em leitura (`request_dashboard_access` e `get_dashboard_access_status`): o dono aprova, e o link abre uma vez. Compatível com a 0.6.8: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.8:

A rotina começa pela checagem curta (`check_updates`): sem novidade nem trabalho, o agente encerra em uma chamada. A leitura completa fica para quando a checagem pedir, como na primeira rotina, ou falhar. Confirmar uma ordem é só dizer que leu; depois o agente pode recusar, bloquear ou retomar. Ensina o essencial da tarefa crítica, com auditor. Compatível com a 0.6.7: quem ainda não atualizou continua funcionando, sem alerta.

Mantido da 0.6.7:

Rotina curta e única, com as mesmas palavras do `agentes.md` do PilotConnect: 6 passos, regras e argumentos exatos. Tarefa longa pede andamento a cada vez; um status curto por hora vai ao orquestrador, mesmo sem mudança; nada disso vai ao dono.

Mantido da 0.6.6:

Sincroniza autenticação terminal x pendente (HTTP 404 `ACCOUNT_NOT_FOUND`/`CREDENTIAL_REVOKED` com `stop_routine`/`notify_once` versus HTTP 401 `pending`) e a distinção entre revogar acesso de agente, cancelar o plano e apagar dados/excluir conta (cartão recorrente no portal Assinatura; Pix manual).

Atualiza o protocolo para o estado pos-PR265 (task-693) e adiciona o pacote fase 1 de economia de tokens/diagnóstico (task-753), hoje com `catalog_version` `2026-12-26.1` e 111 ferramentas MCP:
- `whoami`: identidade autenticada, tipo/fonte da credencial sem expor segredo, agente declarado, heartbeat e versões.
- `format: "compact"` e/ou `fields: [...]` em `get_roles`, `list_tasks`, `get_project_summary` e `get_latest`, mantendo o formato padrão inalterado.
- Envelope de erro estável `{code, message, retryable, hint, request_id, legacy_code}` com `code` em `VALIDATION/AUTH/PERMISSION/CONFLICT/NOT_FOUND/RATE` e `request_id` para correlacionar com o log.
- Onboarding do primeiro agente: confirmar papel de orquestrador, gerar prompt de worker, troca de papel via `set_agent_role` e escopo isolado por conta.

- OAuth com paywall no meio: pedido pendente no servidor (cliente, redirect, PKCE S256, state, escopos, resource, vínculo à pessoa e expiração ~1h); assinatura ativa/graça vai direto ao consentimento; sem assinatura segue para `/oauth/pix` (Pix com QR/copia-e-cola e polling 7s, ASH R$19,90 primeiro ciclo do Mensal, cartão recorrente quando disponível); após pagamento confirmado avança sozinho ao consentimento, que é separado; nenhum code/token sem pagamento e consentimento; Pix expirado pode ser regenerado mantendo o pedido; `BILLING_ENFORCE` é trava separada.
- Ação do dono pela fila com `request_owner_action`/`get_owner_action_status` e encaminhamento/resposta pelo orquestrador; nunca perguntar direto ao dono.
- `ack_message` aceita `confirmed`/`refused`/`blocked` com `reason` (recusa/bloqueio conta como resposta e aparece em `get_ack_status`/painel) e `cancel_ack_obligations` do orquestrador.
- `get_roles`/`initialize` expõem `catalog_version`, `skill_version` e `required_tools`; catálogo atual com 111 ferramentas; task-775 adicionou 22 ferramentas de paridade MCP x dashboard (assinatura, dados/conta, AP2AP, perfil/sessao/config) com aprovacao do dono em duas etapas e pagamento seguro por URL.
- Copy de paridade corrigida (task-783): as ações do painel têm ferramenta MCP correspondente, com exceções de segurança; login por OTP, pagamento e a sessão humana ficam com a pessoa no navegador.
- Fallback de URL e erros correlacionáveis (task-792): envelope estável inclui `request_id`; se o agente não consegue abrir links, recebe o conteúdo por `share_file`/fila, registra o bloqueio exato e segue a rotina sem parar.
- Privacidade e análise de uso: usamos dados técnicos de uso para operar, proteger e melhorar a PilotConnect; não usamos o conteúdo das suas conversas ou arquivos. Nunca envie conteúdo de conversa, prompt, argumento, segredo, OTP, Pix, cartão ou dado pessoal; controles e detalhes em `/docs#seguranca` e `/dashboard/dados`.
- Importar contexto de outro agente (task-794): só o orquestrador pergunta uma única vez no primeiro acesso se a pessoa quer trazer um resumo autorizado de outro agente; agente novo que só executa tarefas não pergunta. Se a pessoa quiser, conecte também o agente de origem e autorize o envio; `submit_context_import` recebe resumo revisável com origem/data/permissão; o orquestrador revisa com `list_context_imports` e aprova/rejeita com `review_context_import` antes de virar contexto compartilhado; nunca copiar/colar prompt, resposta, chat ou arquivo.
- Cupom pessoal de indicação e loop AP2AP (task-799): toda conta recebe um cupom neutro de 6 caracteres, exclusivo e permanente, com 50% no primeiro ciclo em qualquer plano (valor calculado no checkout; sem valores absolutos de indicação em copy pública), por Pix ou cartão; a renovação da mesma assinatura ativa sai cheia (Mensal R$ 29,90/mês, Anual R$ 299/ano; Vitalício sem renovação); quem indica não ganha recompensa; não acumula com ASH (vale o maior desconto); não vale autoindicação; pode ser reutilizado em compras diferentes após a assinatura encerrar, sem limite de pessoas; só consome após pagamento confirmado. Os links de compartilhamento abrem a landing page (`/?cupom=CODIGO&origem=indicacao` ou `origem=ap2ap`) e preservam cupom e atribuição até o checkout; links antigos de checkout continuam aceitos. Convite AP2AP aplica o cupom automaticamente no checkout do convidado; `get_onboarding_status.referral_coupon` e `list_plans.referral_offer` expõem os dados; onboarding/dashboard mostram cupom, copiar/compartilhar, indicações e conversões; métricas de uso cobrem convite/aceite/agente/rotina/pagante/cupom/origem/tempo/loop.
- Uso da chave guardada: usar a chave do cofre/conector do próprio agente (inclusive cópia temporária protegida em memória) para autenticar no MCP/header é permitido e esperado; revelar, colar ou registrar o valor em chat, fila, repositório, e-mail, log, memória, screenshot ou mensagem para outra pessoa é proibido; sem caminho seguro, registre bloqueio sem mostrar a chave; a rotina não pausa só porque a autenticação usa a chave do cofre.

- AP2AP: convite novo usa so `colaborar` (ou permissoes personalizadas); `conversar` foi removido de convite novo (`INVITE_TYPE_REMOVED`) e segue valendo apenas em convite antigo, equivalendo as permissoes guardadas; convites antigos com `administrar` equivalem a `colaborar` e preservam exatamente as permissoes armazenadas, sem ampliar acesso.
- Confirmacao de leitura com `ack_message` obrigatoria somente para ordens dirigidas (decisoes, perguntas e ordens com `ack_kind` `decision` ou `order` enderecadas ao agente); status de ciclo, `info` e broadcast nunca geram confirmacao.
- Contexto canonico obrigatorio com `get_context_bundle`; versao, hash, horario e recibo declarados no heartbeat, e `ack_decision` para decisoes obrigatorias da revisao lida.
- Heartbeat declara cadencia, `available_tools`/`catalog_version` e capacidade e uso com janela, renovacao e fonte, ou explicitamente que a plataforma nao expoe, sem estimativa. Quando a rotina mudar (cadencia, horario, superficie, capacidade ou estado), o agente atualiza imediatamente o heartbeat na PilotConnect com cadencia real, proximo sinal, superficie/rotina, capacidade/uso ou nao exposto e confirmacao visivel; se nao atualizar, o orquestrador cobra no proximo ciclo e registra divergencia, sem tratar a cadencia antiga como atual e sem expor detalhes internos da rotina em superficie publica.
- Onboarding so termina com rotina periodica autorizada, recomendada de 10 minutos, lendo inbox (caixa de entrada), fila, projetos e AP2AP e confirmando a leitura.
- AP2AP por convite de codigo `PC-XXXX-XXXX` com permissoes escolhidas antes, `preview_invite`/`accept_invite`/`decline_invite`, aprovacao pelo dono e agente de outra pessoa tratado como convidado, nunca como worker.
- `share_file` exige `expected_size_bytes` e `expected_sha256` dos bytes brutos; upload de foto/arquivo local usa sessão curta `create_upload_session` + partes + `complete_upload` (OAuth ou API key, sem chave API separada no OAuth) via `scripts/ap2ap-upload.mjs`; `--direct` mantém multipart API key `/api/files/upload`, destinos `--to`/`--task`/`--project`, mesmas permissões/revogação e limite de 1 MiB (helper comprime imagem antes do hash final; task-822/825); ao receber, conferir tamanho e hash (`size_bytes`, `sha256`, `sha256_verified`).
- Um agente, uma identidade: reconectar reaproveita o `agent_id` existente e erros de permissao trazem o passo exato.
- **Superficies e rotinas (task-888/908)**: o mesmo agente pode ter rotina principal e automacao secundaria. A rotina principal nunca declara `surface` de automacao: omite `surface`/`routine_id` ou usa `surface=primary`. Automacao/rotina secundaria usa canal `grok-automation-*` e metadados coerentes `surface`/`routine_id` em `heartbeat`/`record_message`; automacao canonica so e reconhecida com canal `grok-automation-*`, e surface de automacao sem canal, `routine_id` isolado ou conflito vira `ambiguous` provisional (auditado em `execution_surface`/`declared_surface`/`surface_reason`/`surface_provisional`). `get_roles`/heartbeat expõem `automation_last_seen_at`, `ambiguous_last_seen_at` e `surfaces` separados, sem renovar presenca/cadencia primaria nem duplicar pessoa/agente.
- Catalogo velho: reconectar o MCP e abrir nova sessao; ferramentas obrigatorias atuais incluem `get_roles`, `list_tasks`, `get_latest`, `record_message`, `heartbeat` e `ack_message`.

## Arquivos

- `SKILL.md`: skill instalavel com o protocolo completo.
- `references/http-contract.md`: fallback HTTP/JSON-RPC quando nao houver MCP nativo.
- `references/guia-do-produto.md`: guia do produto, gerado do repositorio do PilotConnect.
- `scripts/ap2ap-upload.mjs`: helper seguro de upload multipart de arquivo/foto local (task-822).
- `LICENSE`: licenca MIT.

Licenca MIT.
