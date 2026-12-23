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

## Una IA de este computador

Va por OpenCode, con su propia configuración y sin internet: ver [ia-local.md](ia-local.md). Sus conversaciones se guardan aparte (`<app>-opencode-local`), y al cambiar entre ella y una de internet se parte una conversación nueva del programa.

## Codex

Probado el 2026-12-22 con Codex 0.179.0, dentro del encierro. Funciona con una cuenta de ChatGPT, también la gratis, que tiene un cupo limitado.

- `codex app-server`: JSON por stdin/stdout, la misma conexión que usa su extensión de VS Code.
- Encierro: es el de Puzel, igual que con los otros dos. A Codex se le dice que ya está encerrado (`sandboxPolicy: externalSandbox`). Solo ve la carpeta de la app.
- Permisos: con `approvalPolicy: untrusted` pide permiso **antes** de cada comando y de cada cambio, y un «no» se respeta. Codex lee los archivos con comandos: los que solo miran (`cat`, `ls`, `rg`…) pasan sin preguntar, con una lista corta y estricta (`soloMira` en `chat-codex.ts`). Con `on-request` y `externalSandbox` no pregunta nada.
- Cambios: a veces escribe un archivo con un comando (`cat > …`) en vez de avisar con `fileChange`. Un archivo nuevo trae en `diff` su contenido, no un parche.
- Cómo se arman los cambios (`chat-codex.ts`): antes de cada mensaje Puzel guarda cómo están los archivos de texto de la app, y los compara cuando termina un comando, una herramienta o un `fileChange`. Así cada cambio se cuenta una vez y se puede deshacer. No entra a `node_modules`, `.git`, `dist`, `datos` ni otras carpetas generadas, no sigue enlaces, y con más de 20.000 archivos o 60 MB de texto muestra el paso sin el cambio.
- Con `approvalsReviewer: user` pregunta Puzel. Sin eso, en algunas cuentas Codex deja que otro asistente apruebe por la persona.
- Turno: `turn/start` → `item/started` · `item/agentMessage/delta` · `item/completed` → `turn/completed`. Un `error` con `willRetry` no se muestra. Los ayudantes de Codex usan otro `threadId`: su texto y su fin no son los de la conversación.
- Seguir otro día: `thread/resume` con `.codex/sessions` conservada. Si falla, conversación nueva.
- La sesión entra por `account/login/start` y se queda en memoria. Si vence a la mitad, Codex pide `account/chatgptAuthTokens/refresh` y la renueva el Codex de la persona, afuera del encierro.
- Uso: entrega tokens y porcentaje del cupo, no dólares.
- En la terminal es distinto: ahí Codex no va encerrado y guarda sus conversaciones en la carpeta de la persona. Por eso el chat no muestra «Abrir en la terminal» cuando la conversación es de Codex.

## Archivos que siempre se preguntan

En «Pregunta antes de correr comandos», los cambios normales se hacen sin preguntar. Los ocultos y los que leen las IA (`AGENTS.md`, `CLAUDE.md`, `opencode.json`…) sí se preguntan, igual para las tres: la regla está en `packages/puzel/src/delicados.ts`. Con Claude Code y OpenCode, Puzel contesta solo los cambios normales; un comando de la consola siempre se pregunta.

Git corre lo que hay en `.git/hooks` y `.git/config` en la terminal de la persona, ya fuera del encierro. Por eso, adentro son solo para leer, en la app y en los repositorios que tenga dentro, y `.git` no se puede mover ni apuntar a otra parte. A un repositorio que la IA cree, al terminar se le quita lo que correría solo: queda al lado, con «retirado» en el nombre (`packages/puzel/src/git-encierro.ts`). Un efecto: adentro no se puede cambiar la configuración del repositorio.

## Cómo quedó en Puzel

- `packages/puzel/src/chat.ts`: sesiones por app en `<raiz>/.puzel/chats/<app>/`, eventos comunes (`usuario`, `texto`, `paso`, `cambio`, `permiso`, `fin`, `error`), rutas HTTP (`rutasChat`).
- Lo que el programa guarda de sus conversaciones va en `<raiz>/.puzel/conversaciones/<app>-<programa>` (la misma carpeta que usa la terminal con Claude Code y OpenCode), así «Abrir en la terminal» puede seguir la misma conversación.
- `apps/studio/src/escritorio/Chat.tsx`: el panel. Los adjuntos van en orden: imágenes arriba y archivos debajo, con un ícono según el tipo. Todavía no se puede adjuntar un PDF de fuera de la app.

## Con acceso al correo

En una app que puede leer el correo de la persona, o que ya lo leyó, los tres programas hablan con su modelo por un filtro de Puzel (`salida-modelo.ts`), sin modificarlos. Adentro del encierro, `salida.mjs` lo ofrece en `http://127.0.0.1:47199`. Probado el 2026-12-23 con Claude Code 2.1.357, OpenCode 1.18.35 y Codex 0.179.0 contra servidores de mentira; falta un mensaje con cuentas reales.

- Claude Code: `ANTHROPIC_BASE_URL` y un pase inventado en `CLAUDE_CODE_OAUTH_TOKEN` (o `ANTHROPIC_AUTH_TOKEN` si la persona usa clave de API).
- OpenCode: el catálogo de modelos que se le presta trae las direcciones del filtro. Sin catálogo lo pide al filtro (`OPENCODE_MODELS_URL`).
- Codex: `openai_base_url` y un pase inventado con forma de JWT. Prueba primero con un WebSocket, el filtro contesta 426 y sigue por HTTP.
- La lista de herramientas permitidas es cerrada: si un programa nuevo manda un tipo que el filtro no conoce, el pedido se rechaza y el mensaje de error lo nombra. Se agrega en `HACE_EL_PROGRAMA` solo si esa herramienta corre en el programa y no en el servidor.
- Lo mismo con los campos de la raíz del pedido (`RAIZ`): si un programa actualizado manda uno nuevo, el error dice «campo», que Puzel no conoce. Se agrega solo si no hace que el servidor salga a internet ni lea algo guardado allá. Comprobado el 2026-12-23 con esas mismas versiones: un comando de ida y vuelta, imagen, compactar y pensar más.

## Carpetas de la persona («abiertas») y configuración que trae la app

- En apps de Puzel se borra antes de cada conversación lo que la app pudo dejar para el asistente (opencode.json, .mcp.json, .claude, AGENTS.md…), igual que en «Crear». En las abiertas no se toca nada.
- En ninguna se obedece: Claude Code va con `--strict-mcp-config --setting-sources user`, sin `--agent`, y el MCP de Puzel (si se da) en un archivo fuera de la carpeta. OpenCode va con `OPENCODE_DISABLE_PROJECT_CONFIG=1` (probado con `opencode debug config`: deja fuera los permisos y MCP del opencode.json de la carpeta) y la configuración de Puzel en `OPENCODE_CONFIG_CONTENT`.
- Codex va con la carpeta como `untrusted`, `project_doc_max_bytes = 0` y sin lista de habilidades (`configCodex`): no usa el `.codex/config.toml`, los permisos, los MCP, las habilidades ni el AGENTS.md de la carpeta, tampoco al retomar. Probado con el programa real y un modelo de mentira.
- Los otros dos siguen leyendo CLAUDE.md/AGENTS.md como texto (instrucciones del proyecto), pero eso no le da permisos.
