/**
 * «Programas de base»: versiones TERMINADAS de lo que antes se aprendía a construir desde cero (lista de temas de
 * codecrafters-io/build-your-own-x): bases de datos, Git, contenedores, emuladores, lenguajes, servidores web…
 * Son proyectos reales y abiertos, para usarlos y cambiarlos. Pasan por la misma revisión del catálogo que los demás
 * (scripts/categorias.ts): existen, tienen actividad y se sabe su licencia; copyleft y dudosas se marcan, no se quitan.
 * `que` es lo que se muestra en «Apps ya hechas», en español simple. `terminal`: se usa desde la terminal (sin ventana).
 * Sin red ni disco: lo usan el script, la fila del índice y las pruebas.
 */
export interface ProgramaBase { repo: string; tema: string; que: string; terminal?: true }

export const PROGRAMAS_BASE: ProgramaBase[] = [
  // un dibujador en 3D
  { repo: 'mitsuba-renderer/mitsuba3', tema: 'Dibujar en 3D', que: 'Dibuja imágenes en 3D muy realistas a partir de una escena (luz, materiales y cámara). Se usa desde la terminal o desde Python.', terminal: true },
  { repo: 'LuxCoreRender/LuxCore', tema: 'Dibujar en 3D', que: 'Motor que dibuja imágenes en 3D con luz realista. Se usa solo o desde Blender.' },
  { repo: 'ssloy/tinyrenderer', tema: 'Dibujar en 3D', que: 'Un dibujador en 3D pequeño, en unas 500 líneas de C++: toma un modelo 3D y lo guarda como imagen.', terminal: true },
  // un modelo de IA
  { repo: 'karpathy/nanoGPT', tema: 'Un modelo de IA', que: 'Entrena y usa un modelo de lenguaje pequeño, como los de ChatGPT pero simple y corto de leer.', terminal: true },
  { repo: 'karpathy/nanochat', tema: 'Un modelo de IA', que: 'Un ChatGPT completo y pequeño: lo entrena de punta a punta y te deja conversar con él en una página.' },
  // realidad aumentada
  { repo: 'AR-js-org/AR.js', tema: 'Realidad aumentada', que: 'Realidad aumentada en el navegador del teléfono: pone objetos 3D sobre lo que ve la cámara.' },
  { repo: 'google-ai-edge/mediapipe', tema: 'Realidad aumentada', que: 'Reconoce manos, caras y cuerpos en la cámara en tiempo real, para ponerles cosas encima o seguirlos.' },
  // compartir archivos (BitTorrent)
  { repo: 'transmission/transmission', tema: 'Compartir archivos (BitTorrent)', que: 'Programa para bajar y compartir archivos por BitTorrent. Tiene ventana, página web y uso desde la terminal.' },
  { repo: 'qbittorrent/qBittorrent', tema: 'Compartir archivos (BitTorrent)', que: 'Programa con ventana para bajar y compartir archivos por BitTorrent, con buscador incluido.' },
  { repo: 'webtorrent/webtorrent', tema: 'Compartir archivos (BitTorrent)', que: 'BitTorrent que funciona dentro del navegador y en Node.js: baja y comparte archivos y videos.' },
  // cadena de bloques
  { repo: 'bitcoin/bitcoin', tema: 'Cadena de bloques', que: 'El programa original de Bitcoin: guarda la cadena de bloques, valida pagos y tiene billetera.', terminal: true },
  { repo: 'ethereum/go-ethereum', tema: 'Cadena de bloques', que: 'El programa principal de Ethereum (geth): se conecta a la red, guarda la cadena y corre contratos.', terminal: true },
  // bots
  { repo: 'botpress/botpress', tema: 'Bots', que: 'Para hacer bots que conversan (con IA) y ponerlos en tu página, WhatsApp, Telegram y otros.' },
  { repo: 'errbotio/errbot', tema: 'Bots', que: 'Bot para chats de equipo (Slack, Discord, Telegram…) que se amplía con pequeños complementos en Python.', terminal: true },
  { repo: 'Cog-Creators/Red-DiscordBot', tema: 'Bots', que: 'Bot de Discord listo para usar: música, moderación, juegos y muchos complementos.', terminal: true },
  { repo: 'hubotio/hubot', tema: 'Bots', que: 'Bot para chats de equipo hecho en JavaScript: responde órdenes y automatiza tareas.', terminal: true },
  // programas para la terminal
  { repo: 'sharkdp/fd', tema: 'Programas para la terminal', que: 'Busca archivos por nombre, muy rápido y fácil de usar.', terminal: true },
  { repo: 'BurntSushi/ripgrep', tema: 'Programas para la terminal', que: 'Busca un texto dentro de todos los archivos de una carpeta, muy rápido.', terminal: true },
  { repo: 'jqlang/jq', tema: 'Programas para la terminal', que: 'Lee, filtra y transforma datos en formato JSON.', terminal: true },
  // bases de datos
  { repo: 'valkey-io/valkey', tema: 'Bases de datos', que: 'Base de datos en memoria, muy rápida (la continuación abierta de Redis). Guarda claves y valores.', terminal: true },
  { repo: 'rqlite/rqlite', tema: 'Bases de datos', que: 'Base de datos SQLite repartida en varios computadores: si uno se cae, los datos siguen.', terminal: true },
  { repo: 'etcd-io/bbolt', tema: 'Bases de datos', que: 'Base de datos pequeña de claves y valores que va dentro de tu programa en Go, en un solo archivo.' },
  { repo: 'sqlite/sqlite', tema: 'Bases de datos', que: 'SQLite: la base de datos más usada del mundo, en un solo archivo y sin servidor.', terminal: true },
  // sistemas en varios computadores
  { repo: 'etcd-io/etcd', tema: 'Sistemas en varios computadores', que: 'Guarda datos importantes repartidos en varios computadores para que siempre estén de acuerdo. Lo usa Kubernetes.', terminal: true },
  { repo: 'nats-io/nats-server', tema: 'Sistemas en varios computadores', que: 'Servidor de mensajes: hace que muchos programas se hablen entre sí, rápido y en orden.', terminal: true },
  { repo: 'hashicorp/raft', tema: 'Sistemas en varios computadores', que: 'Pieza en Go para que varios computadores se pongan de acuerdo (algoritmo Raft).' },
  // contenedores (como Docker)
  { repo: 'podman-container-tools/podman', tema: 'Contenedores (como Docker)', que: 'Corre contenedores como Docker, sin un servicio de fondo y sin ser administrador.', terminal: true },
  { repo: 'youki-dev/youki', tema: 'Contenedores (como Docker)', que: 'Corre contenedores por dentro (lo que usa Docker debajo), hecho en Rust.', terminal: true },
  { repo: 'opencontainers/runc', tema: 'Contenedores (como Docker)', que: 'El programa que de verdad arranca los contenedores debajo de Docker y Kubernetes.', terminal: true },
  // emuladores
  { repo: 'copy/v86', tema: 'Emuladores', que: 'Un computador entero dentro del navegador: corre Linux, Windows 98 y otros sistemas en una página.' },
  { repo: 'mgba-emu/mgba', tema: 'Emuladores', que: 'Emulador de Game Boy Advance: juega esos juegos en tu computador.' },
  { repo: 'libretro/RetroArch', tema: 'Emuladores', que: 'Juega juegos de muchas consolas antiguas desde un solo programa.' },
  // bibliotecas para páginas (como React)
  { repo: 'preactjs/preact', tema: 'Bibliotecas para páginas', que: 'Una alternativa a React muy liviana (3 kB) para hacer páginas web.' },
  { repo: 'solidjs/solid', tema: 'Bibliotecas para páginas', que: 'Biblioteca para hacer páginas web, parecida a React pero más rápida.' },
  { repo: 'sveltejs/svelte', tema: 'Bibliotecas para páginas', que: 'Para hacer páginas web con menos código: convierte tus componentes en JavaScript liviano.' },
  // juegos
  { repo: 'OpenTTD/OpenTTD', tema: 'Juegos', que: 'Juego de construir y manejar una empresa de transporte: trenes, buses, barcos y aviones.' },
  // guardar versiones (como Git)
  { repo: 'GitoxideLabs/gitoxide', tema: 'Guardar versiones (como Git)', que: 'Git hecho de nuevo en Rust: rápido y seguro, para usar desde la terminal o dentro de tus programas.', terminal: true },
  { repo: 'go-git/go-git', tema: 'Guardar versiones (como Git)', que: 'Git completo como pieza de Go: tus programas pueden guardar versiones sin tener Git instalado.' },
  { repo: 'isomorphic-git/isomorphic-git', tema: 'Guardar versiones (como Git)', que: 'Git hecho en JavaScript: funciona en el navegador y en Node.js.' },
  // administrar la memoria
  { repo: 'microsoft/mimalloc', tema: 'Administrar la memoria', que: 'Administrador de memoria muy rápido: hace que otros programas pidan y suelten memoria más rápido.' },
  { repo: 'google/tcmalloc', tema: 'Administrar la memoria', que: 'El administrador de memoria que usa Google en sus servidores.' },
  // la red por dentro
  { repo: 'smoltcp-rs/smoltcp', tema: 'La red por dentro (TCP/IP)', que: 'Toda la red por dentro (TCP/IP) en Rust, pequeña, para aparatos y sistemas propios.' },
  { repo: 'gvisor/gvisor', tema: 'La red por dentro (TCP/IP)', que: 'Encierra programas en una caja segura y trae su propia red TCP/IP por dentro.', terminal: true },
  // redes neuronales
  { repo: 'tinygrad/tinygrad', tema: 'Redes neuronales', que: 'Para entrenar y correr redes neuronales, simple y corto de leer. Funciona en muchas tarjetas gráficas.' },
  { repo: 'karpathy/micrograd', tema: 'Redes neuronales', que: 'Una red neuronal y su aprendizaje en unas 150 líneas de Python.' },
  { repo: 'karpathy/llm.c', tema: 'Redes neuronales', que: 'Entrena un modelo de lenguaje (GPT-2) en C puro, sin bibliotecas grandes.', terminal: true },
  // sistemas operativos
  { repo: 'SerenityOS/serenity', tema: 'Sistemas operativos', que: 'Un sistema operativo completo con ventanas, al estilo de los años 90, hecho desde cero.' },
  { repo: 'redox-os/redox', tema: 'Sistemas operativos', que: 'Un sistema operativo hecho en Rust, con sus propios programas y ventanas.' },
  { repo: 'mit-pdos/xv6-riscv', tema: 'Sistemas operativos', que: 'Un sistema operativo pequeño, parecido a Unix, que se lee completo en pocos días.', terminal: true },
  // motores de física
  { repo: 'jrouwe/JoltPhysics', tema: 'Motores de física', que: 'Motor de física para juegos: choques, caídas y objetos que se empujan. Lo usan juegos grandes.' },
  { repo: 'dimforge/rapier', tema: 'Motores de física', que: 'Motor de física en 2D y 3D hecho en Rust, también para páginas web.' },
  { repo: 'liabru/matter-js', tema: 'Motores de física', que: 'Motor de física en 2D para páginas web: cajas, pelotas y resortes que caen y chocan.' },
  // procesadores
  { repo: 'darklife/darkriscv', tema: 'Procesadores', que: 'Un procesador RISC-V pequeño, descrito en Verilog, para cargar en una placa FPGA.' },
  { repo: 'SpinalHDL/VexRiscv', tema: 'Procesadores', que: 'Un procesador RISC-V que se arma a la medida, para placas FPGA.' },
  { repo: 'lowRISC/ibex', tema: 'Procesadores', que: 'Un procesador RISC-V pequeño y muy probado, listo para chips y placas FPGA.' },
  // lenguajes de programación
  { repo: 'wren-lang/wren', tema: 'Lenguajes de programación', que: 'Un lenguaje de programación pequeño y rápido que se pone dentro de otros programas.', terminal: true },
  { repo: 'gleam-lang/gleam', tema: 'Lenguajes de programación', que: 'Un lenguaje de programación amable y seguro, para servidores y páginas web.', terminal: true },
  { repo: 'munificent/craftinginterpreters', tema: 'Lenguajes de programación', que: 'Lox, un lenguaje completo con sus dos intérpretes terminados (en C y en Java), y el libro que los explica.', terminal: true },
  // buscar patrones (regex)
  { repo: 'google/re2', tema: 'Buscar patrones (regex)', que: 'Busca patrones en textos (expresiones regulares) rápido y sin trabarse nunca.' },
  { repo: 'rust-lang/regex', tema: 'Buscar patrones (regex)', que: 'Busca patrones en textos (expresiones regulares) para programas en Rust.' },
  // buscadores
  { repo: 'meilisearch/meilisearch', tema: 'Buscadores', que: 'Buscador para tu app o tienda: encuentra al instante aunque escribas con errores.', terminal: true },
  { repo: 'typesense/typesense', tema: 'Buscadores', que: 'Buscador rápido para tu app, tolerante a errores al escribir.', terminal: true },
  { repo: 'quickwit-oss/tantivy', tema: 'Buscadores', que: 'Pieza en Rust para hacer buscadores de texto, como Lucene.' },
  // terminales (shell)
  { repo: 'fish-shell/fish-shell', tema: 'Terminales (shell)', que: 'Una terminal amable: sugiere lo que vas a escribir y muestra colores.', terminal: true },
  { repo: 'nushell/nushell', tema: 'Terminales (shell)', que: 'Una terminal nueva que muestra los datos como tablas y deja filtrarlos fácil.', terminal: true },
  { repo: 'elves/elvish', tema: 'Terminales (shell)', que: 'Una terminal con lenguaje propio y buen manejo de datos.', terminal: true },
  // motores de plantillas
  { repo: 'pallets/jinja', tema: 'Motores de plantillas', que: 'Rellena plantillas de texto o páginas con tus datos, en Python.' },
  { repo: 'handlebars-lang/handlebars.js', tema: 'Motores de plantillas', que: 'Rellena plantillas de páginas con tus datos, en JavaScript.' },
  { repo: 'Shopify/liquid', tema: 'Motores de plantillas', que: 'El motor de plantillas de las tiendas Shopify, seguro para que otros escriban plantillas.' },
  // editores de texto
  { repo: 'micro-editor/micro', tema: 'Editores de texto', que: 'Un editor de texto para la terminal, fácil: se usa con el mouse y los atajos de siempre.', terminal: true },
  { repo: 'helix-editor/helix', tema: 'Editores de texto', que: 'Un editor de código para la terminal, moderno y con ayuda para muchos lenguajes.', terminal: true },
  { repo: 'lapce/lapce', tema: 'Editores de texto', que: 'Un editor de código con ventana, muy rápido, hecho en Rust.' },
  // reconocer imágenes
  { repo: 'opencv/opencv', tema: 'Reconocer imágenes', que: 'La biblioteca más usada para trabajar con imágenes y video: detectar caras, objetos, bordes y más.' },
  { repo: 'ultralytics/ultralytics', tema: 'Reconocer imágenes', que: 'YOLO: reconoce personas, autos y objetos en fotos y video, en tiempo real.', terminal: true },
  { repo: 'ageitgey/face_recognition', tema: 'Reconocer imágenes', que: 'Reconoce caras en fotos desde Python o la terminal.', terminal: true },
  // mundos de cubos
  { repo: 'luanti-org/luanti', tema: 'Mundos de cubos', que: 'Un juego de mundos de cubos (como Minecraft) que se puede cambiar entero con complementos.' },
  { repo: 'ClassiCube/ClassiCube', tema: 'Mundos de cubos', que: 'Un juego de cubos como el Minecraft clásico, liviano, que corre hasta en computadores viejos.' },
  // navegadores
  { repo: 'LadybirdBrowser/ladybird', tema: 'Navegadores web', que: 'Un navegador web hecho desde cero, sin usar Chrome ni Firefox por dentro.' },
  // servidores web
  { repo: 'caddyserver/caddy', tema: 'Servidores web', que: 'Servidor web fácil que pone el candado (HTTPS) solo.', terminal: true },
  { repo: 'nginx/nginx', tema: 'Servidores web', que: 'Nginx: el servidor web más usado para mostrar páginas y repartir visitas.', terminal: true },
  { repo: 'h2o/h2o', tema: 'Servidores web', que: 'Servidor web muy rápido, con lo más nuevo de HTTP.', terminal: true },
]

const POR_REPO = new Map(PROGRAMAS_BASE.map((p) => [p.repo.toLowerCase(), p]))
/** Lo que se dice en español simple de un repo de esta lista (o null). */
export const programaBase = (repo: string): ProgramaBase | null => POR_REPO.get(repo.toLowerCase()) ?? null
