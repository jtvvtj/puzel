# Seguridad

## Reportar una falla

Repórtala en privado con **[este formulario de GitHub](https://github.com/jtvvtj/puzel/security/advisories/new)** (también está en la pestaña **Security › Report a vulnerability**). Solo lo ven quienes mantienen Puzel. Necesitas una cuenta de GitHub. No abras un issue público ni publiques los detalles antes de que haya un arreglo.

Cuenta:

- qué pasa y qué podría hacer alguien con eso;
- los pasos para repetirlo;
- qué versión de Puzel y qué sistema usas.

No pongas claves de verdad ni datos de otras personas. Prueba solo en tu propio computador y con tus propias apps. Te respondemos por el mismo formulario y, si quieres, tu nombre queda en el aviso que se publique con el arreglo.

Solo se corrige la última versión. Si la falla es de una pieza o de una app hecha por otra persona, avísale también a su autor.

*English: please report vulnerabilities privately with [this form](https://github.com/jtvvtj/puzel/security/advisories/new). You can write in English.*

## Cómo te cuida Puzel

**En el chat, en «Crear» y en «Seguir», el asistente trabaja aislado,** sea Claude Code, OpenCode o Codex ([encierro-agente.sh](packages/puzel/comprobar/encierro-agente.sh)):

- Ve la carpeta de la app, y en solo lectura Node, Puzel y su propio programa. No ve el resto de tu carpeta personal, los discos de Windows, Docker, tus terminales abiertas ni tus otros procesos.
- Sale a internet solo por https y a direcciones públicas. No llega a los programas de tu computador (una base de datos local, por ejemplo) ni a tu red.
- Recibe únicamente la clave del servicio que elegiste. De Claude Code y de Codex recibe solo un pase temporal, no el que renueva la sesión. En una app que puede leer tu correo no recibe ninguna.
- Si trabajan dos IA ([guía](docs/dos-ia.md)), lo que una tarea no debe tocar queda cerrado para escribir, y la que planifica o revisa no puede escribir en la app.
- Con una [IA de tu propio computador](docs/ia-local.md) no hay internet, salvo `registry.npmjs.org` si dejas que baje paquetes. La única puerta a tu computador es conversar con el modelo elegido: el pedido se arma de nuevo afuera del encierro, sin direcciones que el servidor pueda abrir. No recibe claves de ningún servicio.
- Si el sistema no permite aislarlo, no arranca. `PUZEL_SIN_ENCIERRO=1` lo salta bajo tu responsabilidad.

**En la terminal del programa de escritorio,** Claude Code y OpenCode abren con ese mismo encierro, viendo solo la carpeta de tu app. Se puede apagar. Ahí Codex y la terminal vacía no van encerrados: ven todo tu computador, y la pantalla lo dice. Solo la ventana de Puzel puede usar la terminal: las piezas y tu app se muestran desde otras direcciones y no la alcanzan.

**La app que escribió** se compila, se prueba y se muestra en otro encierro. Al revisarla y al mostrarla no tiene internet. Correos, pagos e IA son simulados.

**La sección Ciberseguridad** prueba una copia de tu app, en tu computador y con datos inventados, y solo si tú lo autorizas. Los agentes corren encerrados y usan OpenCode. Si además eliges revisar tu sitio publicado, antes tienes que demostrar que el dominio es tuyo, y Puzel solo lo mira desde afuera.

**«Revisar con las reglas de AWS»** (en Arquitectura) usa OpenCode encerrado sobre una copia de solo lectura, sin `.env` y con las claves que Puzel reconoce tapadas. No tiene terminal ni entra a tu cuenta de AWS, y su única salida a internet es el modelo y, si revisa a fondo, docs.aws.amazon.com.

**Tu correo** («Tus cuentas»), si lo conectas:

- La contraseña de aplicación queda en este computador, en un archivo que solo lee tu usuario, fuera de tus apps. No llega a la pantalla, a los registros ni a la IA encerrada. Solo se conecta cifrado y con certificado válido.
- Cada app parte sin acceso. Leer pide permiso en cada conversación y enviar pregunta siempre, con el mensaje entero, aunque el chat esté en «no preguntes nada». No existe forma de borrar, mover ni marcar.
- Un correo puede traer órdenes escondidas para la IA. Lo que lee va como texto simple, entre marcas con un número al azar, y sin lo que el correo esconde a la vista. Eso ayuda, pero no es el freno. El freno es que no pueda sacar lo que leyó sin preguntarte:
  - Antes de entregar el primer correo, Puzel marca la app entera ([correo-leido.ts](packages/puzel/src/correo-leido.ts)) y corta las conexiones que sus asistentes tenían abiertas. Si alguno no contesta, el correo no se entrega.
  - Desde ahí, el chat, la terminal con encierro, «Crear» y «Seguir» de esa app te preguntan por cada sitio nuevo y por cada uso de otro servicio conectado, con el pedido entero a la vista. La marca queda guardada, y solo tú la quitas, en «Tus cuentas».
  - Al modelo se llega por un filtro de Puzel ([salida-modelo.ts](packages/puzel/src/salida-modelo.ts)), que pone tu clave y rechaza cualquier otra. Deja solo pedir una respuesta: ni subir archivos ni las herramientas con que el servidor del modelo saldría a internet (buscar, abrir páginas, correr programas, imágenes por dirección).
  - En el programa de escritorio, la vista de esa app no carga nada de internet, y antes de abrir un enlace te muestra la dirección completa. Si abres Puzel en un navegador, eso no se puede cuidar: ahí la IA no puede leer tu correo, y la vista de una app marcada no se abre.
  - Si cambias de IA o de modelo en una conversación que pudo leer tu correo, la nueva parte de cero y el chat te lo dice. «Crear», «Seguir» y Dos IA nunca reciben tu correo ni esa conversación.
  - Sacar una carpeta tuya de la lista no quita la marca, porque sus archivos siguen ahí: vuelve si la abres de nuevo.

**Tu Notion** sigue las mismas reglas que el correo: cada app parte sin acceso, leer pide permiso, lo leído marca la app y todo cambio pregunta con el pedido entero a la vista. La IA usa las herramientas del propio Notion. Para escribir vale solo una lista corta ([notion.ts](packages/puzel/src/notion.ts)): lo que Puzel no conoce se rechaza, igual que borrar, reemplazar una página entera, quitar columnas o mover páginas. Un cambio que apruebes sí puede cambiar textos. Al pedido se le quitan las letras que no se ven, así que lo que apruebas es lo que se manda. La sesión queda en el mismo archivo que la del correo, y al desconectar se anula en Notion.

**Tu Google** también sigue esas reglas. Además:

- En Google entras con un cliente que creas tú, con PKCE y vuelta a un puerto de tu computador que se abre para una sola entrada. Puzel pide solo los permisos que marcas y nunca los de borrar todo o compartir. De tu archivo usa la llave, no las direcciones que traiga.
- La sesión y la llave quedan en el mismo archivo que solo lee tu usuario. Van únicamente a los servidores de Google, sin seguir redirecciones.
- Puzel usa los servidores MCP oficiales de Google y solo 15 de sus herramientas ([google.ts](packages/puzel/src/google.ts)). Las que borran, comparten, crean filtros o escriben fórmulas no están, y una que no se conoce se rechaza.
- Google puede pedir su propia aprobación. La contestas solo tú, en la pantalla de Puzel, con su texto y lo que se va a hacer a la vista, y siempre «una vez». Si pregunta algo que Puzel no conoce, no se contesta. La pregunta de Puzel va siempre antes, porque Google hace sin preguntar lo que cree que te afecta solo a ti.
- Si la conexión se corta al enviar o escribir, Puzel no lo repite: dice que no se sabe si se hizo.
- Dos permisos de Google abarcan más de lo que Puzel hace: el de crear eventos y el de escribir planillas también dejan borrar. Puzel no tiene ninguna herramienta que borre, pero quien robara la sesión de tu computador sí podría.
- En una planilla no se escriben fórmulas, porque una podría mandar datos afuera, ni se vacían celdas. Si la planilla cambió mientras decidías, no se escribe. Puzel muestra su enlace, porque un texto tramposo podría pedir que se escriba en una planilla ajena con el mismo nombre.
- Al desconectar Google, Puzel ofrece borrar las conversaciones que leyeron de ahí ([lecturas.ts](packages/puzel/src/lecturas.ts)). Lo que la IA haya anotado en los archivos de tu app no se borra.

**Desde el celular** (opcional, apagado hasta que conectes tu bot de Telegram; [guía](docs/celular.md)):

- Puzel pregunta por los mensajes; no abre puertos. Solo obedece a una cuenta, emparejada con un código de un solo uso, y en su chat privado con el bot. Lo demás se ignora sin responder.
- La IA trabaja con el mismo encierro y siempre en el modo que pregunta. Cada botón vale una vez, para ese pedido, y vence. Desde ahí solo se permiten cambios de archivos y una lista corta de comandos conocidos; lo demás, y lo que no se puede mostrar entero, se aprueba en Puzel.
- La clave del bot queda en un archivo que solo lee tu usuario, y no sale en la pantalla, los registros ni los errores.
- De las apps que pueden usar tu correo, tu Google o tu Notion, o que trabajan con una IA de tu computador, solo salen avisos fijos ([reservada.ts](packages/puzel/src/celular/reservada.ts)). Leer, enviar, lo que pregunte Google y salir a internet se contesta en Puzel, igual que si lo hubieras pedido ahí.
- «Desemparejar» corta todo en el acto.

**Las piezas** se copian con su origen y su licencia; Puzel nunca escribe fuera de tu proyecto ni a través de enlaces.

## Qué no cubre

- El asistente puede leer la clave del servicio que elegiste y lo que le escribas: los necesita para trabajar. Como tiene internet, un asistente malicioso podría enviarlos a otro lado.
- Puzel deja fuera los modelos de internet que Ollama y Jan muestran en su lista, pero no puede saber si otro programa tuyo reenvía los pedidos, ni si LM Studio usa un modelo de otro equipo tuyo (LM Link).
- Puzel cuida los repositorios de Git de tu app, pero no revisa los que aparezcan nuevos dentro de `node_modules` al compilar. No corras Git dentro de esos paquetes.
- Después de leer tu correo, la IA todavía podría escribir algo de él en los archivos de tu app. Si abres esa app en tu navegador, fuera de Puzel, o la publicas, podría mandarlo afuera. También lo podría leer otro asistente que abras sin encierro en esa carpeta. Mira los cambios antes.
- Si permites un sitio, la IA puede mandarle cualquier cosa, no solo pedirle: Puzel ve a qué sitio va, no qué lleva. Un sitio donde cualquiera publica (GitHub, npm) también sirve para sacar datos.
- Una IA engañada puede escribirte algo falso en el chat, o proponerte un envío que parece razonable. Lo que se envía es lo que ves, pero decides tú.
- Lo leído queda en la conversación guardada en tu computador y pasa por el servicio de la IA que elegiste. Quitar la marca no lo borra.
- En una app marcada, lo conversado con cada asistente se guarda en una carpeta que ese mismo asistente puede leer, aunque ahora use otro modelo. No se le manda, pero una IA engañada lo podría buscar ahí.
- En la terminal sin encierro (Codex, o si lo apagas), el asistente ve todo tu computador, también el archivo con la contraseña de aplicación y las sesiones de tus servicios.
- Los mensajes con el bot de Telegram pasan por sus servidores y no van cifrados de punta a punta. Puzel tapa las claves que reconoce, no todas. Quien tenga tu teléfono desbloqueado puede escribirle al bot hasta que lo desemparejes.
- El encierro usa los espacios de nombres de Linux. Una falla del propio sistema operativo podría saltárselo: mantenlo al día.
- Abrir tu asistente con `puzel` o usar el servidor MCP **no** lo aísla: corre con los permisos que tú le des.
- Que Ciberseguridad no encuentre nada no significa que no haya fallas.
- Cumplir las 273 reglas reduce errores conocidos; no reemplaza una revisión profesional antes de manejar pagos o datos delicados de verdad.
