# Cambios

Lo más importante de cada versión. Los instaladores y sus huellas están en [Versiones](https://github.com/jtvvtj/puzel/releases).

## 0.7.10

- **Escríbele a Puzel desde tu celular.** Conecta tu propio bot de Telegram en «Conectar» y conversa con la IA de tus apps desde donde estés. Puzel trabaja en tu computador, que debe estar encendido. Solo te hace caso a ti y pregunta antes de cada cambio, con botones que muestran qué va a hacer. Puedes ver cómo va, detenerla, mirar lo que cambió y deshacerlo. Publicar, borrar apps y cambiar cuentas sigue siendo solo en Puzel. Los mensajes pasan por Telegram y no van cifrados de punta a punta. De las apps que usan tu correo, tu Google, tu Notion o una IA de tu computador, al celular solo llegan avisos. [Cómo funciona](docs/celular.md).
- **Arreglo:** si dos mensajes llegaban al mismo tiempo a la misma app, el segundo podía cortar al primero.

## 0.7.9

- **Tu Notion, con un botón.** En «Conectar», «Tus cuentas», entras en la página de Notion con tu cuenta de siempre y eliges qué apps lo pueden usar. La IA del chat y de la terminal busca y lee tus páginas. [Cómo se hace](docs/notion.md).
- **Tú decides cada vez.** Leer pide permiso en cada conversación. Crear o cambiar una página pregunta siempre, con el pedido entero a la vista. No puede borrar ni reemplazar una página entera.
- **El mismo freno que con el correo.** Desde que la IA lee algo tuyo, esa app queda con cuidado y te pregunta antes de conectarse a cada sitio nuevo.
- **Sesiones al día.** Puzel renueva el acceso solo. Si venció o lo quitaste, te pide entrar de nuevo, y al desconectar también lo anula en Notion.
- **Tu Google completo.** Correo, agenda, Drive y planillas, y eliges qué permites en cada uno. Usa los servidores oficiales de Google para herramientas de IA, con una llave gratis que creas en tu propia cuenta: Puzel te guía paso a paso y no hay un servidor nuestro en medio. Parte solo leyendo; crear un evento, escribir en una planilla o enviar un correo pregunta siempre, con todo a la vista. No puede borrar, compartir ni bajar adjuntos de Gmail (con contraseña de aplicación sí). Al desconectar, te ofrece borrar lo que la IA leyó de ahí. [Cómo se hace](docs/google.md).

## 0.7.8

- **Tu correo, a mano de la IA.** En «Conectar», «Tus cuentas», conectas tu Gmail, iCloud, Yahoo o el correo de tu dominio, y eliges qué apps lo pueden usar. La IA del chat y de la terminal (Claude Code y OpenCode) busca, lee, guarda adjuntos en tu app, deja borradores y envía. Outlook y Hotmail todavía no se pueden. [Cómo se conecta y qué riesgos tiene](docs/correo.md).
- **Tú decides cada vez.** Leer pide permiso en cada conversación. Enviar pregunta siempre, con el mensaje entero a la vista, y avisa si un destinatario se parece a otro conocido o no estaba en el correo que contestas. La IA no puede borrar, mover ni marcar correos.
- **Freno a los correos tramposos.** Un correo puede traer órdenes escondidas para la IA. Desde que ella lee uno, toda esa app queda con cuidado, también al cerrar y abrir Puzel: el chat, la terminal, «Crear» y «Seguir» te preguntan antes de conectarse a cada sitio nuevo, y se cortan las conexiones que ya estaban abiertas. Dentro de Puzel, la vista de esa app no carga nada de internet. El cuidado se quita en «Tus cuentas».
- **La clave de tu IA no entra** al lugar donde ella trabaja en las apps con acceso a tu correo: la pone Puzel desde afuera, y no deja pasar otra clave ni las búsquedas web que hacen los servidores del modelo.
- **Enlaces del chat a la vista.** Al lado de cada enlace que escribe la IA sale a qué sitio va.

## 0.7.7

Incluye lo de la 0.7.6, que no se publicó: al probarla apareció la falla de Git de más abajo.

- **El chat avisa si la IA no contesta.** Cuando el servicio de un modelo de OpenCode fallaba, el chat esperaba callado hasta 10 minutos. Ahora dice que lo está intentando de nuevo y, si no resulta, se detiene cerca del minuto y te cuenta por qué. Si se acabó el uso gratis, lo dice de inmediato.
- **Arreglo con Git.** Si Puzel miraba las versiones de tu app justo cuando una IA partía o terminaba, a veces salía un error que no correspondía. Ya no pasa.
- **Dos IA de tu computador.** En «Dos IA» puedes elegir dos modelos tuyos distintos. La página ya no les busca un cupo que no tienen.
- **Ves todo antes de aprobar.** En la lista de tareas de «Dos IA» sale también cómo se comprueba cada una y qué no se debe tocar.
- **Si una tarea se devuelve, se saca solo lo suyo.** Lo que hicieron otras tareas después queda. [Guía](docs/dos-ia.md).

## 0.7.5

- **La IA de tu propio computador.** Si ya tienes Ollama, LM Studio, llama.cpp, LocalAI, vLLM, Jan u otro programa compatible con OpenAI, actívala en «Conectar» y elígela en el chat, en «Crear» y en «Seguir». Es gratis y lo que escribes no sale de tu equipo: trabaja sin internet, y los modelos de nube que algunos programas mezclan en su lista no se muestran. El botón «Probar» dice si de verdad sabe cambiar archivos. Puzel no instala ni baja modelos. [Guía](docs/ia-local.md).
- **Lo que falta probar.** La comprobamos con OpenCode de verdad y servidores de mentira, también cruzando de Windows a Linux. Falta probarla con modelos reales y en Mac: si tienes una, [cuéntanos cómo te fue](docs/ia-local.md#compruébalo-y-cuéntanos).

## 0.7.4

- **Dos IA para trabajos largos.** Elige una principal y una de repuesto. La principal divide tu pedido en tareas, tú apruebas la lista, y si se le acaba el cupo sigue la otra. Cuando vuelve, revisa lo que se hizo sin ella. Está al crear una app, al pedir un cambio, en «Seguir» y en el menú, en «Dos IA». Viene apagada.
- **Ves qué hace cada una:** quién trabaja, qué cambió, qué falta revisar, cuánto cupo le queda y a qué hora vuelve. Puedes pausar, pasar a la otra o tomar una tarea tú.
- **El computador no se duerme solo mientras trabajan**, y si se reinicia, el trabajo sigue desde lo último que servía.
- **Lo que hay que saber antes:** las dos ven el código de tu app, no sirve para usar dos cuentas del mismo servicio, y el gasto puede pasarse del tope por un turno. Todo está en la [guía](docs/dos-ia.md).

## 0.7.3

- **Revisar con las reglas de AWS.** Si tu app usa AWS, en Arquitectura hay un botón nuevo: una IA compara tu código y tu infraestructura con la guía Well-Architected de AWS y te dice qué hacer primero, en qué archivo está y qué página de AWS lo explica. Puede ser rápida, de un tema o completa, con el gasto y el tiempo máximos que tú pongas. Solo lee: no cambia tu app ni entra a tu cuenta de AWS. No es una certificación, y lo hecho a mano en la consola de AWS no se ve. [Cómo funciona](docs/ciberseguridad.md#revisar-con-las-reglas-de-aws).
- **Más cuidado con los archivos ocultos.** En el chat, Claude Code, OpenCode y Codex preguntan antes de cambiar un archivo oculto (los que empiezan con punto) o uno que leen las IA, porque pueden correr solos más tarde. Los inofensivos, como `.gitignore`, no molestan. Y encerradas en tu app, las IA ya no pueden cambiar los ganchos ni la configuración de Git.

## 0.7.2

- **Codex, como las demás IA.** Ya no está solo en la terminal: elígelo en el chat, en «Crear» y en «Seguir», con tu cuenta de ChatGPT. Sirve también la gratis, que tiene un cupo limitado. Ahí trabaja viendo solo la carpeta de tu app. En la terminal sigue viendo todo tu computador, y Puzel lo avisa.
- **Menciona archivos con @.** En el chat, escribe `@` y elige un archivo de tu app. También hay un botón.
- **Imágenes a la vista.** Lo que adjuntas, pegas o arrastras al chat se ve en chico antes de enviarlo y queda en la conversación. Con un clic se agranda.
- **Documentos a la vista.** En «Archivos» puedes ver las páginas de un PDF, un Excel (`.xlsx`) o un CSV como tabla y un Word (`.docx`) con sus títulos, listas, tablas e imágenes. Son para mirar; el CSV se sigue editando como texto. En los `.md`, un botón cambia entre el texto y la vista previa. Puzel no ejecuta el código que traiga un documento ni carga nada de internet. No abre los `.xls` y `.doc` antiguos, y el tope es de 20 MB por documento.
- **Adjuntos en orden.** En el chat, las imágenes van arriba y los archivos debajo, con un ícono según el tipo.
- **La lista de IA, por programa:** OpenCode, Claude y Codex, cada uno en su grupo.
- **La IA del chat conoce el menú de Puzel** y te dice en qué sección se hace cada cosa.
- **Iniciar sesión desde Conectar.** Si a una IA le falta entrar a su cuenta, hay un botón que deja el comando escrito en la terminal. El estado cambia solo cuando entras.
- **Arreglos:** en ventanas angostas el chat se salía por el borde; Conectar decía que faltaba entrar a Codex aunque ya hubieras entrado; al abrir una conversación larga, la última respuesta salía cortada, y en el chat ahora también se puede deshacer cuando la IA borra un archivo.

## 0.7.1

- **Puzel vuelve solo.** Si su motor se corta, lo enciende de nuevo y te devuelve a la pantalla donde estabas, con tus terminales. Prueba tres veces; si no resulta, te avisa. El trabajo de la IA no se retoma solo, porque gasta: tú eliges «Seguir».
- **Inglés y chino más completos.** Quedaban textos en español en las reglas, las piezas, la arquitectura, la ciberseguridad, el catálogo y los avisos.
- **Errores de la IA en claro.** Antes podía salir «Unexpected server error» y nada más. Ahora Puzel dice qué pasó y qué hacer, sin mostrar claves. Además, ya no hace falta bajar la lista de modelos cada vez que la IA parte, que podía hacerla fallar.
- **Aviso de poco espacio.** Puzel avisa cuando a tu disco le quedan menos de 2 GB. En Windows, la guía explica [cómo evitar que Linux lo llene](docs/escritorio.md#si-puzel-se-cierra-o-el-disco-c-se-llena-solo).
- **Descargas firmadas.** Cada versión lleva la firma de Puzel, y el programa solo se actualiza a versiones que la traen.
- **Conectar:** cada servicio se ve con su logo o con el ícono de su sitio.
- **Arreglos:** una clave subida al repositorio sale como «Urgente» en los tres idiomas; el armado del instalador de Mac ya no falla si el sistema está ocupado; y se actualizó `domutils`, que se volvía muy lento con documentos muy anidados.

## 0.7.0

La primera versión pública.

- **Mis reglas.** Escribe tus propias reglas y elige dónde valen: en una app, en todas las de su tipo o siempre. La IA las sigue y Puzel comprueba las que se pueden; las demás las revisa una persona.
- **Ciberseguridad.** Una sección nueva que comprueba las reglas de seguridad de tu tipo de app. Si lo autorizas, un grupo de agentes de IA prueba una copia en tu computador, con datos inventados y con el tiempo y el gasto que tú pongas. Al final hay un informe: eliges qué arreglar y Puzel repite la prueba. No encontrar nada no garantiza que no haya fallas.
- **Íconos por tipo de app.** Cada tipo (tienda, reservas, chat, juego…) tiene su propio ícono.
- **Página del proyecto:** [puzelagent.com](https://puzelagent.com), en español, inglés y chino.
- **Mac:** las guías explican cómo abrir Puzel la primera vez en las versiones nuevas de macOS (Ajustes del Sistema › Privacidad y seguridad › Abrir igualmente).
- **Arreglo:** cerrar Puzel mientras se instala por primera vez ya no muestra un error ni lo deja trabado.
- **Para colaborar:** guía nueva, código de conducta y formularios para avisar de fallas y proponer ideas.

## 0.6.1

Versión de prueba, no fue pública.

- **Control de código:** tus cambios en rojo y verde, línea de tiempo de cada archivo y gráfico de versiones. Lo que borras por error se puede recuperar.
- **Arquitectura real de tu app:** el diseño del sistema y la infraestructura salen de tu código, con el archivo y la línea de cada cosa.
- **Pantallas rehechas:** Mapa de piezas, Revisar y Terminar, y las notas en un tablero.
- **Tienda de conexiones:** 390 servicios de 79 países, 48 de ellos ya programados y probados.
- **Aspecto:** estilo plano en claro y oscuro, logo nuevo y una pantalla de inicio que muestra los pasos reales.
- **Arreglos:** Puzel instala las piezas que le falten a una app antes de encenderla, «Apps ya hechas» abre más rápido, y Puzel ya no escribe ni lee a través de enlaces que traiga una app.
