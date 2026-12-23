# Tu Google en Puzel

Conéctalo y la IA del chat podrá ver tu agenda, buscar un archivo o leer una planilla cuando se lo pidas. Es distinto de las conexiones de la Tienda, que son para tu app.

## Conectar Google

Puzel no tiene un servidor en medio, así que entras con una **llave tuya**. Se crea gratis en Google, una sola vez. En Puzel abre **Conectar**, **Tus cuentas**, **Conectar una cuenta** y elige **Google**.

1. **Elige qué permites**: correo, agenda, Drive y planillas. Todo parte solo para leer. Si quieres que también cree o escriba, márcalo.
2. **Crea tu llave.** Toca **Crear mi llave en Google** ([esta página](https://console.cloud.google.com/auth/overview/personal?apis=ws,wsmcp,tasksmcp&clientType=desktop&isAgent=true)):
   - acepta las condiciones de Google Cloud, si es la primera vez;
   - deja que cree un proyecto nuevo;
   - ya vienen elegidas **App de escritorio** y la casilla **«Use this client for an AI-powered agent»** (usar este cliente para un agente con IA). Déjalas así: sin esa casilla, Google rechaza la sesión;
   - toca **Continuar** y después **Descargar JSON**. Hazlo antes de cerrar: Google muestra la llave una sola vez.
3. **Elige ese archivo en Puzel**, toca **Entrar con Google**, deja marcados los permisos y acepta. Por este camino los servicios quedan encendidos solos.
4. **Elige qué apps** pueden usar la cuenta. Todas parten sin acceso.

Esto usa el [«modo Personal» de Google](https://support.google.com/cloud/answer/15544987): solo la cuenta que creó la llave la puede usar, no vence a los 7 días y no sale el aviso de «app no verificada».

### El otro camino: varias cuentas con la misma llave

Sirve si usas más de una cuenta de Google o si ya tienes un proyecto.

1. En [Google Auth Platform](https://console.cloud.google.com/auth/overview), toca «Empezar»: nombre, tu correo y público **Externo**.
2. En [Público](https://console.cloud.google.com/auth/audience), toca **Publicar app**, para que quede **En producción**. Si la dejas «En prueba», Google corta el acceso a los 7 días.
3. En [Clientes](https://console.cloud.google.com/auth/clients), crea uno de tipo **App de escritorio**, marca **«Use this client for an AI-powered agent»** y descarga el JSON.
4. En Puzel, después de elegir el archivo, toca **Encender los servicios en Google** y acepta allá. Son dos por cada uno que marcaste: el de siempre y el que usan las herramientas de IA.

Google dirá **«Google no verificó esta app»**. Es normal: la app es tuya y no pasó su revisión. Entra en «Configuración avanzada» y sigue, **solo si la llave la creaste tú**.

### Las reglas de Google para herramientas de IA

Desde el 1 de febrero de 2027 ([calendario de Google](https://developers.google.com/workspace/guides/quota-usage-tiers)), su [anexo sobre herramientas de IA](https://workspace.google.com/terms/ai-tools) pide que se conecten por sus servidores MCP. Puzel ya lo hace así, directo desde tu computador.

Usarlo [es gratis y no pide tarjeta](https://developers.google.com/workspace/guides/quota-pricing), con un tope de 5.000 pedidos al día en cada servicio. Buscar un correo cuenta como 10.

## Qué puede hacer la IA

| | Leer | Escribir |
|---|---|---|
| **Correo** | Buscar y leer. No puede bajar adjuntos | Borradores, enviar y contestar |
| **Agenda** | Los eventos de tu agenda principal | Crear eventos |
| **Drive** | Buscar, leer y guardar copias en tu app | No puede |
| **Planillas** | Leer las que le indiques, con su enlace | Agregar filas o reemplazar celdas, sin fórmulas |

- **Leer** pide permiso una vez por conversación, aparte en cada servicio.
- **Crear, escribir y enviar** preguntan siempre y muestran todo. Un borrador queda en tu correo sin enviarse: pregunta solo si lleva copia oculta, si una dirección se parece a otra conocida o si no estaba en el correo que contesta.
- **Google también puede pedir tu permiso**, por ejemplo antes de enviar o de invitar a alguien. Puzel te muestra lo que dice en otra pregunta, y se lo permites solo por esa vez. La IA no lo puede contestar.
- **Un evento con invitados** les manda un correo a tu nombre. Puzel lo avisa y muestra cada dirección.
- **Reemplazar celdas** muestra lo que hay ahora. No escribe fórmulas ni vacía celdas. Si un texto parece una fecha o un número, Google lo puede guardar como tal.
- **Borrar, compartir y crear filtros** no puede.

**¿Necesitas los adjuntos?** Conecta ese mismo Gmail con una [contraseña de aplicación](correo.md): por ahí sí se guardan en tu app.

### Por qué Google pide permisos tan anchos

Puzel pide el más chico que Google acepta para cada cosa, pero algunos abarcan más de lo que Puzel hace:

- **Crear eventos** (`calendar.events`): también dejaría cambiarlos y borrarlos, en todas tus agendas. Puzel solo crea, y en la principal.
- **Escribir en planillas** (`spreadsheets`): también dejaría borrar, y abarca todas las que tengas.

Puzel no tiene ninguna herramienta que haga eso. Si solo quieres mirar, deja sin marcar «También…» y Google ni siquiera da ese permiso.

Los riesgos y el cuidado de la app son los mismos que con [tu correo](correo.md#los-riesgos).

## Si algo no anda

| Qué pasa | Qué hacer |
|---|---|
| «Google no acepta esa sesión», apenas la conectas | A la llave le falta la casilla de agente con IA. Crea otra con ella marcada. |
| «Ese servicio está apagado» | Enciéndelo con **Encender los servicios en Google**. Puede demorar unos minutos. |
| «No se sabe si Google alcanzó a hacerlo» | Se cortó la conexión a la mitad. Míralo en tu cuenta antes de pedirlo de nuevo. |
| Google dice `client_user_mismatch` | La llave es de otra cuenta: entra con la que la creó, o usa el otro camino. |
| «La sesión venció o la quitaste» | Toca **Entrar de nuevo**. Pasa si cambias tu contraseña con el correo permitido, si no la usas en 6 meses o si la quitaste en Google. |
| La cuenta es del trabajo o colegio | Quien la administra puede bloquear estos permisos. |
| Google borró la llave | Lo hace si no se usa en 6 meses, y te avisa por correo antes. Crea otra. |

## Desconectar

En **Tus cuentas**, toca **Desconectar**. Puzel borra la sesión y le avisa al servicio que ya no vale. También puedes quitarla en [tu cuenta de Google](https://myaccount.google.com/connections). Tu llave queda en tu Google Cloud: bórrala allá si no la vas a usar.

Después Puzel te pregunta si borra **las conversaciones que leyeron de Google**. Lo leído queda guardado en ellas, en tu computador, y el anexo de Google pide no conservarlo después de desconectar. Se borran esos chats y la memoria de los asistentes que leyeron en esas apps. Si queda abierta una terminal con un asistente en una de esas apps, Puzel te pide cerrarla y no borra nada, ni a medias. Nada se borra solo: si eliges dejarlas, la opción sigue en «Tus cuentas». Los archivos de tus apps no se tocan.

*Páginas de Google revisadas el 23 de diciembre de 2026.*
