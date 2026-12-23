# Escribirle a Puzel desde el celular

Le escribes a tu propio bot de Telegram y Puzel trabaja en tu computador, que tiene que estar encendido y con Puzel abierto. Sirve para seguir una app mientras no estás en tu escritorio.

## Conectarlo

1. En Telegram, abre el chat de **@BotFather** (el oficial, con la marca de verificación) y envíale `/newbot`. Ponle un nombre y un usuario que termine en «bot». Que sea solo para Puzel.
2. BotFather te da una clave. Cópiala.
3. En Puzel, entra en **Conectar › Escríbele a Puzel desde tu celular**, aprieta «Conectar» y pega la clave.
4. Puzel muestra un código. Desde tu celular, abre tu bot, aprieta «Iniciar» y envíale el código. Vence en 5 minutos y sirve una sola vez.

Desde ahí el bot solo te hace caso a ti. No le responde a nadie más, ni en grupos.

## Qué puedes hacer

Escribe lo que quieras cambiar y la IA lo hace. Antes de cada cambio o comando te pregunta, con botones que muestran exactamente qué va a hacer. Cada botón sirve una vez y vence en 5 minutos.

| Orden | Para qué |
| --- | --- |
| `/apps` | Elegir la app |
| `/estado` | Ver cómo va, qué IA trabaja y cuánto se ha gastado, y volver a mostrar lo que espera respuesta |
| `/cambios` | Ver los últimos cambios y deshacerlos |
| `/detener` | Detener a la IA |
| `/archivo src/page.tsx` | Pedir un archivo de texto |
| `/nueva` | Empezar otra conversación |
| `/ayuda` | Ver esta lista |

La conversación también queda en el chat de la app, en Puzel. Cuando llega un pedido, Puzel lo avisa en la pantalla.

Desde el celular **no** se puede publicar, borrar apps, cambiar cuentas ni usar «no preguntes nada». Si la IA quiere usar un servicio conectado para algo que publica, cuesta o borra, se contesta en Puzel.

Todavía no entiende fotos ni audios, y no sabe cuánto cupo le queda a cada IA.

### Qué comandos se pueden permitir desde el celular

Los cambios de archivos, sí. Los comandos, solo unos pocos conocidos, escritos tal cual:

- `npm`, `pnpm` o `yarn`: `test` y `run build`, `test`, `lint` o `typecheck`
- `npx tsc --noEmit`
- `git status`, `git diff` y `git log`, con sus opciones más comunes
- `ls`, sobre carpetas que no sean reservadas

Cualquier otro se permite en Puzel, en tu computador. También si trae comillas, varios comandos juntos, `*` o `$`, o si corre en otra carpeta. Desde el celular siempre puedes decir que no. La lista está en `packages/puzel/src/celular/comandos.ts`.

## Tu privacidad

- **Tu correo, tu Notion y la IA de tu computador no salen por aquí.** Si una app puede usar tu correo o tu Notion, ya los leyó, o trabaja con una [IA de tu computador](ia-local.md), puedes pedirle cosas, pero de vuelta llega solo un aviso fijo: terminó, o espera tu respuesta. Lo demás se ve y se contesta en Puzel. Lo que tú escribes sí pasa por Telegram.
  - Con el correo y Notion se acaba al quitarle el acceso y la marca a la app en «Tus cuentas», y empezar otra conversación con `/nueva`.
  - Con una IA de tu computador, al borrar sus conversaciones en esa app. Si la app se hizo con ella, queda así.
- **Lo que escribas y lo que te responda pasa por los servidores de Telegram, y con los bots no va cifrado de punta a punta.** Tampoco escribas claves ahí.
- Puzel tapa lo que reconoce como clave, correo o ruta de tu computador, y los valores de los `.env` de tu app. Reconoce mucho, no todo. Si no puede revisar todos los `.env` (por una carpeta sin permiso, por ejemplo), no manda nada de la app ni lo que diga la IA: solo te avisa que lo mires en Puzel.
- Un archivo sale solo si lo pides. Los `.env` y parecidos (`prod.env`, `env.local`, `.dev.vars`), las claves, las bases de datos, las planillas y los archivos ocultos no salen.
- Si un permiso es muy largo, toca un archivo delicado o habría que tapar algo, desde el celular solo puedes decir que no. Se permite en Puzel.

## Si pierdes el teléfono

En **Conectar**, aprieta «Desemparejar el celular». Los botones dejan de servir y la IA que trabajaba para él se detiene. Cierra también la sesión de ese teléfono desde Telegram en otro equipo (Ajustes › Dispositivos). Mientras tanto, quien lo tenga desbloqueado puede escribirle a tu bot: ponle un código de bloqueo a Telegram.

Si crees que alguien vio la clave del bot, cámbiala en @BotFather con `/revoke` y conéctalo de nuevo.

## Cuando algo no resulta

- **«Dos IA están trabajando».** Mientras [dos IA](dos-ia.md) llevan una app, desde el celular solo puedes ver cómo va o pausarlas.
- **«Otro programa está usando este bot».** Telegram le entrega los mensajes a un solo programa. Usa un bot solo para Puzel.
- **El computador estaba apagado.** Lo que llegó hace más de 3 minutos no se hace solo: el bot te pregunta. Telegram guarda los mensajes 24 horas.
- **Puzel se cerró a la mitad.** Al volver te avisa. No retoma solo, porque gasta.

## Por dentro

- `packages/puzel/src/celular/telegram.ts` comprueba quién escribe y habla con Telegram; `mesa.ts` es lo que se puede hacer y no sabe de Telegram. Otro canal tiene que cumplir `Canal` (`canal.ts`).
- Puzel pregunta por los mensajes (`getUpdates`): no abre puertos ni usa webhooks. Solo un Puzel lee a la vez.
- Todo queda en `<carpeta de Puzel>/.puzel/celular`, fuera de tus apps y solo para tu usuario. La IA encerrada no lo ve.
- Verificado con la documentación oficial el 2026-12-23: [Bot API 10.5](https://core.telegram.org/bots/api) (`getUpdates`, `sendMessage`, `CallbackQuery`, `retry_after`), [preguntas sobre bots](https://core.telegram.org/bots/faq) (un mensaje por segundo por chat) y [preguntas de Telegram](https://telegram.org/faq) (solo los chats secretos van cifrados de punta a punta).
