# Chat con la IA (panel a la derecha de «Archivos»)

Medido el 2026-12-20 en este Linux: Claude Code 2.1.353 y OpenCode 1.18.35. Costo de las pruebas: US$0,02 (Haiku); OpenCode con modelos gratis, US$0.

## Claude Code

`claude -p --input-format stream-json --output-format stream-json --verbose --include-partial-messages --permission-prompt-tool stdio`

- Un solo proceso sirve para varios mensajes: se escribe `{"type":"user","message":{...}}` por stdin y cada turno termina con `{"type":"result"}`. Para seguir otro día: `--resume <session_id>` (viene en `system/init`).
- Texto a medida que se escribe: `stream_event` → `content_block_delta` → `text_delta`.
- Herramientas: `assistant` con `tool_use` (Read, Edit, Write, Bash…) y luego `user` con `tool_result`. El campo `tool_use_result` trae `originalFile` y `structuredPatch`: con eso se arma el cambio en verde y rojo y se puede deshacer.
- Permisos: **solo funcionan** si al empezar se manda `{"type":"control_request","request_id":"x","request":{"subtype":"initialize"}}` y se usa `--permission-prompt-tool stdio`. Entonces llega `control_request` con `subtype: "can_use_tool"` (herramienta, entrada, diff posible) y se contesta `control_response` con `behavior: "allow"` o `"deny"`. Sin eso, lo que pide permiso se niega solo (`system/permission_denied`).
- Costo: `total_cost_usd` del `result` **se acumula** dentro del mismo proceso; hay que restar el anterior.
- Para que cueste menos: `--strict-mcp-config` y `--tools Read,Write,Edit,Bash,Glob,Grep…` (el primer turno bajó de US$0,007 a US$0,002).

## OpenCode

- `opencode run --format json`: entrega texto (entero, no a medias), herramientas con `metadata.diff`, costo por paso. **No sirve para permisos**: lo que está en «ask» se rechaza solo («auto-rejecting»).
- `opencode serve` (API HTTP local): sí sirve.
  - `POST /session` crea la conversación; `POST /session/:id/prompt_async` envía (partes de texto y de archivo, imágenes como `data:` URL; acepta `system` y `model`).
  - `GET /event` (SSE): `message.part.delta` (texto a medias), `message.part.updated` (herramientas pending → running → completed/error, con `metadata.filediff.patch`), `message.updated` (costo del mensaje), `permission.asked` (trae el diff o el comando), `session.idle` (terminó), `session.error`.
  - Permisos: `POST /permission/:id/reply {"reply":"once"|"always"|"reject"}`. Probado: pidió permiso para editar, se contestó «once» y editó.
  - `POST /session/:id/abort` detiene.
- El encierro tiene su propia red: desde afuera no se llega al puerto de `serve`. Por eso adentro corre un puente chico (`node -e`, en `chat.ts`) que habla con `serve` y pasa pedidos y eventos por stdin/stdout.
- Ojo: un comando que la persona permitió podría llamar al mismo `serve` y darse permisos. El límite de verdad es el encierro; los permisos son para que la persona vea y decida.

## Codex

Probado el 2026-12-22 con Codex 0.179.0, dentro del encierro. Funciona con una cuenta de ChatGPT, también la gratis, que tiene un cupo limitado.

- `codex app-server`: JSON por stdin/stdout, la misma conexión que usa su extensión de VS Code.
- Encierro: es el de Puzel, igual que con los otros dos. A Codex se le dice que ya está encerrado (`sandboxPolicy: externalSandbox`). Solo ve la carpeta de la app.
- Permisos: con `approvalPolicy: untrusted` pide permiso **antes** de cada comando y de cada cambio, y un «no» se respeta. Con `on-request` y `externalSandbox` no pregunta nada.
- Cambios: a veces escribe un archivo con un comando (`cat > …`) en vez de avisar con `fileChange`. Un archivo nuevo trae en `diff` su contenido, no un parche.
- Uso: entrega tokens y porcentaje del cupo, no dólares.
- En la terminal es distinto: ahí Codex no va encerrado y guarda sus conversaciones en la carpeta de la persona. Por eso el chat no muestra «Abrir en la terminal» cuando la conversación es de Codex.

## Cómo quedó en Puzel

- `packages/puzel/src/chat.ts`: sesiones por app en `<raiz>/.puzel/chats/<app>/`, eventos comunes (`usuario`, `texto`, `paso`, `cambio`, `permiso`, `fin`, `error`), rutas HTTP (`rutasChat`).
- Lo que el programa guarda de sus conversaciones va en `<raiz>/.puzel/conversaciones/<app>-<programa>` (la misma carpeta que usa la terminal con Claude Code y OpenCode), así «Abrir en la terminal» puede seguir la misma conversación.
- `apps/studio/src/escritorio/Chat.tsx`: el panel.

## Carpetas de la persona («abiertas») y configuración que trae la app

- En apps de Puzel se borra antes de cada conversación lo que la app pudo dejar para el asistente (opencode.json, .mcp.json, .claude, AGENTS.md…), igual que en «Crear». En las abiertas no se toca nada.
- En ninguna se obedece: Claude Code va con `--strict-mcp-config --setting-sources user`, sin `--agent`, y el MCP de Puzel (si se da) en un archivo fuera de la carpeta. OpenCode va con `OPENCODE_DISABLE_PROJECT_CONFIG=1` (probado con `opencode debug config`: deja fuera los permisos y MCP del opencode.json de la carpeta) y la configuración de Puzel en `OPENCODE_CONFIG_CONTENT`.
- Sigue leyendo CLAUDE.md/AGENTS.md como texto (instrucciones del proyecto), pero eso no le da permisos.
