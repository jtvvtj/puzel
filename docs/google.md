# Tu Google en Puzel

Conéctalo y la IA del chat podrá ver tu agenda, buscar un archivo o leer una planilla cuando se lo pidas. Es distinto de las conexiones de la Tienda, que son para tu app.

## Conectar Google

Puzel no tiene un servidor en medio, así que entras con una **llave tuya**. Se crea gratis en Google, una sola vez. En Puzel abre **Conectar**, **Tus cuentas**, **Conectar una cuenta** y elige **Google**.

1. **Elige qué permites**: correo, agenda, Drive y planillas. Todo parte solo para leer. Si quieres que también cree o escriba, márcalo.
2. **Crea tu llave.** Toca **Crear mi llave en Google** ([esta página](https://console.cloud.google.com/auth/overview/personal)):
   - acepta las condiciones de Google Cloud, si es la primera vez;
   - deja que cree un proyecto nuevo;
   - en el tipo de aplicación elige **App de escritorio** («Desktop app»);
   - toca **Continuar** y después **Descargar JSON**. Hazlo antes de cerrar: Google muestra la llave una sola vez.
3. **Elige ese archivo en Puzel**, toca **Encender los servicios en Google** y acepta allá. Después toca **Entrar con Google**, deja marcados los permisos y acepta.
4. **Elige qué apps** pueden usar la cuenta. Todas parten sin acceso.

Esto usa el [«modo Personal» de Google](https://support.google.com/cloud/answer/15544987): solo la cuenta que creó la llave la puede usar, no vence a los 7 días y no sale el aviso de «app no verificada».

### El otro camino: varias cuentas con la misma llave

Sirve si usas más de una cuenta de Google o si ya tienes un proyecto.

1. En [Google Auth Platform](https://console.cloud.google.com/auth/overview), toca «Empezar»: nombre, tu correo y público **Externo**.
2. En [Público](https://console.cloud.google.com/auth/audience), toca **Publicar app**, para que quede **En producción**. Si la dejas «En prueba», Google corta el acceso a los 7 días.
3. En [Clientes](https://console.cloud.google.com/auth/clients), crea uno de tipo **App de escritorio** y descarga el JSON.

Google dirá **«Google no verificó esta app»**. Es normal: la app es tuya y no pasó su revisión. Entra en «Configuración avanzada» y sigue, **solo si la llave la creaste tú**.

### Ojo: Google cambia sus reglas el 1 de febrero de 2027

Desde ese día ([calendario de Google](https://developers.google.com/workspace/guides/quota-usage-tiers)), su [anexo sobre herramientas de IA](https://workspace.google.com/terms/ai-tools) pide que toda herramienta manejada por una IA use los servidores MCP de Google. Puzel hoy usa sus API directas, así que desde esa fecha no cumpliría esa regla. La única excepción que nombra el anexo es la de uso interno, que aprueba quien administra Google Workspace en una empresa. Google dice que puede limitar o suspender el acceso de quien haga con los datos algo que el anexo prohíbe.

Sobre el costo: el nivel normal de Google [no cobra ni pide tarjeta](https://developers.google.com/workspace/guides/quota-pricing), y tiene un tope de uso.

## Qué puede hacer la IA

| | Leer | Escribir |
|---|---|---|
| **Correo** | Buscar, leer y guardar adjuntos en tu app | Borradores y enviar |
| **Agenda** | Los eventos de tu agenda principal | Crear eventos |
| **Drive** | Buscar, leer y guardar copias en tu app | No puede |
| **Planillas** | Leer las que le indiques, con su enlace | Agregar filas o reemplazar celdas |

- **Leer** pide permiso una vez por conversación, aparte en cada servicio.
- **Crear, escribir y enviar** preguntan siempre y muestran todo. Los borradores no: quedan en tu correo sin enviarse.
- **Un evento con invitados** les manda un correo a tu nombre. Puzel lo avisa y muestra cada dirección.
- **Reemplazar celdas** muestra lo que hay ahora. Las fórmulas quedan como texto.
- **Borrar y compartir** no puede.

Los riesgos y el cuidado de la app son los mismos que con [tu correo](correo.md#los-riesgos).

## Si algo no anda

| Qué pasa | Qué hacer |
|---|---|
| «Ese servicio está apagado» | Falta encenderlo en Google (paso 3). Puede demorar unos minutos. |
| Google dice `client_user_mismatch` | La llave es de otra cuenta: entra con la que la creó, o usa el otro camino. |
| «La sesión venció o la quitaste» | Toca **Entrar de nuevo**. Pasa si cambias tu contraseña con el correo permitido, si no la usas en 6 meses o si la quitaste en Google. |
| La cuenta es del trabajo o colegio | Quien la administra puede bloquear estos permisos. |
| Google borró la llave | Lo hace si no se usa en 6 meses, y te avisa por correo antes. Crea otra. |

## Desconectar

En **Tus cuentas**, toca **Desconectar**. Puzel borra la sesión y le avisa al servicio que ya no vale. También puedes quitarla en [tu cuenta de Google](https://myaccount.google.com/connections). Tu llave queda en tu Google Cloud: bórrala allá si no la vas a usar.

*Páginas de Google revisadas el 23 de diciembre de 2026.*
