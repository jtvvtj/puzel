# Perfil de reglas: juegos (Godot, Bevy, Phaser, LÖVE, raylib, Pygame)

> Investigado el 2026-12-20. Estrellas redondeadas, según GitHub ese día. Lo que no se pudo confirmar está marcado.
> Este perfil es para **juegos que corren en el computador, el navegador o el celular**. Los juegos web entre personas
> con servidor (turnos, ranking, monedas) ya tienen sus reglas en las 273 (grupo `juego`, reglas 232 en adelante); aquí
> no se repiten.

## 1. Para qué sirve y quién lo usaría

- **Alguien que quiere hacer su primer juego** (un plataformas, un juego de cartas para sus nietos, un juego educativo) y
  que la IA lo escriba, pero sin que se caiga a los cinco minutos, pierda la partida guardada o quede injugable para
  quien no ve bien los colores.
- **Un profesor o colegio** que hace juegos educativos: tienen que funcionar en computadores viejos, guardar el avance y
  ser accesibles (subtítulos, letra grande, controles que se puedan cambiar).
- **Un estudio chico** que quiere una revisión automática antes de publicar en itch.io o Steam: que arranque, que no se
  caiga jugando solo con entradas al azar, que cargue rápido y que no pese 2 GB por imágenes sin comprimir.

La idea es la misma de las 273: **cada regla se comprueba sola**, aquí corriendo el juego **sin pantalla** (modo headless o
pantalla virtual), con **entradas automáticas** (teclas, clics, mando) y leyendo lo que el juego escribe en su registro.

## 2. Cómo lo hacen los repositorios grandes

### Motores

| Repo | Estrellas | Licencia | Prácticas que sirven de regla |
|---|---|---|---|
| [godotengine/godot](https://github.com/godotengine/godot) | 122.600 | MIT | Compila con **ASan/UBSan/TSan** (`linux_builds.yml`), corre sus pruebas con `--headless --test`, y **abre, importa y corre un proyecto de prueba 40 cuadros** bajo `xvfb-run` con audio `Dummy`, revisando el registro con `misc/scripts/check_ci_log.py` (acción `.github/actions/godot-project-test`). También prueba **exportar** el proyecto. |
| [bevyengine/bevy](https://github.com/bevyengine/bevy) | 50.600 | MIT/Apache-2.0 | `example-run.yml`: corre los ejemplos con la función `bevy_ci_testing` y un archivo `.ron` por ejemplo que dice qué eventos mandar en qué cuadro (p. ej. `(100, AppExit)`); guarda **capturas** y **trazas de rendimiento** (`TRACE_CHROME`), y compara capturas (`send-screenshots-to-pixeleagle.yml`). Desactiva el audio con un parche en CI. Análisis de seguridad estático (`security-static-analysis.yml`). |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | 41.100 | MIT | En el repo **no hay CI de pruebas** (solo `lock-comments.yml`). Phaser trae un renderizador `HEADLESS`; las pruebas de juegos Phaser se hacen con un navegador sin pantalla (Playwright). |
| [raysan5/raylib](https://github.com/raysan5/raylib) | 36.000 | Zlib | Compila en todas las plataformas y web, **clang-tidy** con lista de chequeos `bugprone-*` (`clang_tidy.yml`), CodeQL, compila todos los ejemplos. |
| [love2d/love](https://github.com/love2d/love) | 9.100 | Zlib | Tiene una carpeta [`testing`](https://github.com/love2d/love/tree/main/testing) con su propio marco de pruebas (`main.lua`, `tests/`, `output/`). |
| [pygame-community/pygame-ce](https://github.com/pygame-community/pygame-ce) | 1.700 (fork activo de [pygame](https://github.com/pygame/pygame), 9.000) | LGPL-2.1 | Corre sus pruebas **sin pantalla** con `SDL_VIDEODRIVER=dummy` y `SDL_AUDIODRIVER=disk`, con sanitizador `undefined` (`run-ubuntu-checks.yml`). |

### Juegos grandes de código abierto

| Repo | Estrellas | Licencia | Prácticas |
|---|---|---|---|
| [Anuken/Mindustry](https://github.com/Anuken/Mindustry) | 30.200 | GPL-3.0 | CI en cada PR y valida el *wrapper* de Gradle (`gradle-wrapper-validation.yml`). |
| [ppy/osu](https://github.com/ppy/osu) | 19.700 | MIT | Calidad de código con `dotnet format` + InspectCode; pruebas de **guardar las teclas configuradas** (`TestRealmKeyBindingStore.cs`), escenas de prueba de controles (`TestSceneKeyBindings.cs`) y de **grabar y repetir** partidas (`TestSceneReplayRecorder.cs`). |
| [OpenRA/OpenRA](https://github.com/OpenRA/OpenRA) | 18.000 | GPL-3.0 | `make check` + `make tests` y **revisa los mods** en cada cambio (`ci.yml`). |
| [luanti-org/luanti](https://github.com/luanti-org/luanti) (ex Minetest) | 14.000 | LGPL-2.1 (motor) | **Revisa que todas las PNG estén optimizadas** con `optipng` (`png_file_checks.yml`); **guarda archivos de forma segura**: escribe a un archivo temporal en la misma carpeta, fuerza a disco y luego renombra (`safeWriteToFile` en [`src/filesys.cpp`](https://github.com/luanti-org/luanti/blob/master/src/filesys.cpp)). Lint de Lua y C++. |
| [CleverRaven/Cataclysm-DDA](https://github.com/CleverRaven/Cataclysm-DDA) | 13.700 | CC-BY-SA-3.0 | clang-tidy, CodeQL, IWYU, estilo de los JSON de datos (`json.yml`), pruebas Catch2 incluidas **cargas de mapas guardados con datos inválidos** (`submap_terrain_load_invalid_ter_ids_as_t_dirt` en `tests/submap_load_test.cpp`); `write_to_file` escribe vía archivo temporal. |
| [Orama-Interactive/Pixelorama](https://github.com/Orama-Interactive/Pixelorama) (hecho en Godot) | 11.500 | MIT | Formato y lint de GDScript con `gdformat`/`gdlint` (`static-checks.yml`), compilaciones por PR. |
| [godotengine/godot-demo-projects](https://github.com/godotengine/godot-demo-projects) | 10.000 | MIT | Chequeos estáticos, exporta a web, revisa enlaces. |
| [OpenTTD/OpenTTD](https://github.com/OpenTTD/OpenTTD) | 8.600 | GPL-2.0 | **Prueba de regresión**: una IA escrita en script juega desde una partida guardada (`regression/regression/test.sav`) y su salida se compara con `result.txt`; revisa textos sin usar (`unused-strings.yml`), CodeQL. |
| [endless-sky/endless-sky](https://github.com/endless-sky/endless-sky) | 7.800 | GPL-3.0 | Pruebas unitarias (Catch2) y **pruebas de integración** que manejan el juego con comandos y teclas (`tests/integration`), con la tarjeta de sonido apagada en CI. |
| [supertuxkart/stk-code](https://github.com/supertuxkart/stk-code) | 5.500 | GPL-3.0 | Compila en Linux, Windows, Apple y Switch. |

Herramientas de prueba abiertas:

- Godot: `--headless`, `--quit-after <n>`, `--fixed-fps <fps>`, `--print-fps`, `--write-movie`, `--export-release`,
  `--check-only` con `--script` ([línea de comandos](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html)).
  [GUT](https://github.com/bitwes/Gut) (MIT, 2.800★): `godot -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit
  -gjunit_xml_file=…`, sale con 1 si falla alguna ([docs](https://gut.readthedocs.io/en/latest/Command-Line.html)).
  [gdUnit4](https://github.com/godot-gdunit-labs/gdUnit4) (MIT). [gdtoolkit](https://github.com/Scony/godot-gdscript-toolkit) (MIT).
- Bevy: función `bevy_ci_testing` (eventos por cuadro, capturas), `MinimalPlugins` para pruebas sin ventana.
- Pygame / SDL: `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy|disk`.
- Navegador (Phaser y juegos web): Playwright (Apache-2.0), con WebGL por software.
- Pantalla virtual para lo demás: Xvfb (MIT) + Mesa llvmpipe/lavapipe (MIT), render por software.
- Fotosensibilidad: [electronicarts/IRIS](https://github.com/electronicarts/IRIS) (BSD-3-Clause), herramienta de EA que
  analiza video buscando destellos peligrosos.
- Imágenes: optipng (zlib), oxipng (MIT), pngquant (GPL-3.0).

### Normas y guías

- **Game Accessibility Guidelines** ([lista completa](https://gameaccessibilityguidelines.com/full-list/)), nivel básico,
  entre otras: «permitir cambiar los controles», «subtítulos para todo diálogo importante», «que ninguna información
  esencial dependa solo del sonido», «que ninguna información esencial dependa solo de un color», «volumen separado para
  efectos, voces y música», «alto contraste entre texto y fondo», «tamaño de letra legible», «evitar imágenes que
  parpadean», «varios niveles de dificultad», «avanzar los textos al propio ritmo». La página no indica licencia: se
  citan y enlazan, no se copian.
- **Xbox Accessibility Guidelines (XAG)** de Microsoft: 101 texto, 102 contraste, 103 canales adicionales para señales,
  104 subtítulos, 107 entrada (cambiar **todos** los controles dentro del juego, que las pistas en pantalla muestren la
  tecla nueva, que se pueda jugar sin pulsar dos botones a la vez ni mantener apretado), 117 movimiento, 118
  **fotosensibilidad**: falla si hay **más de ~3 destellos por segundo** que ocupen **~20 % o más** de la pantalla,
  con reglas aparte para destellos rojos ([107](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107),
  [118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)).
- **WCAG 2.2, 2.3.1** (no más de tres destellos en un segundo) para la parte web.

## 3. Reglas propuestas (41)

Formato: **qué** · por qué · **cómo se prueba sola** · herramienta (licencia) · base · estado. `[hoy]` = con lo que Puzel
ya tiene (leer archivos, Node, el encierro, Playwright para juegos web). `[infra]` = necesita bajar el motor, una
pantalla virtual o un arnés (sección 4).

«Monito» = el jugador automático: un guion que, sin mirar la pantalla, manda teclas, clics y botones del mando al azar
pero con semilla fija (se puede repetir igual), más un recorrido mínimo por los menús («Jugar», «Opciones», «Salir»).

### A. Arranca y no se cae

- **JU-ARR-1 · Abre sin errores.** · Por qué: lo primero que ve quien lo baja. · Prueba: correr 300 cuadros sin pantalla
  (Godot `--headless --quit-after 300`; Bevy con `bevy_ci_testing` y `(300, AppExit)`; Pygame con `SDL_VIDEODRIVER=dummy`;
  Phaser en Playwright) y revisar que salga 0 y que el registro no tenga `ERROR`/`SCRIPT ERROR`/excepciones. · Base:
  Godot `godot-project-test` + `check_ci_log.py`, Bevy `example-run`. · `[infra]` (`[hoy]` para Phaser)
- **JU-ARR-2 · Llega a la pantalla de juego.** Desde el menú, «Jugar» lleva a una escena jugable en < 10 s. · Prueba:
  el monito aprieta Enter/A/clic en «Jugar» y se comprueba la escena activa (Godot: nombre de la escena actual por un
  guion de prueba; web: el canvas cambia; otros: una línea en el registro). · `[infra]`
- **JU-ARR-3 · No se cae en 10 minutos de monito.** · Por qué: las caídas aparecen jugando, no al abrir. · Prueba: monito
  con semilla fija, a velocidad acelerada (`--time-scale`, `--fixed-fps`) → el proceso sigue vivo y sin errores; si cae,
  se guarda la semilla para repetir. · Base: idea de Bevy (eventos programados) y OpenTTD (IA jugando como prueba). ·
  `[infra]`
- **JU-ARR-4 · Sin fugas de memoria al repetir.** Entrar y salir de una partida 20 veces no hace crecer la memoria más de
  X %. · Prueba: medir memoria del proceso (o `Performance.MEMORY_STATIC` en Godot) en cada vuelta. · `[infra]`
- **JU-ARR-5 · Sin errores de memoria en el motor nativo.** Para juegos en C/C++ (raylib, SDL): pruebas y monito
  compilados con ASan/UBSan. · Base: Godot y pygame-ce compilan con sanitizadores en CI. · `[infra]`
- **JU-ARR-6 · Cierra bien.** «Salir» y cerrar la ventana terminan el proceso en < 3 s, sin errores y guardando lo que
  deba guardar. · Prueba: mandar la acción y medir. · `[infra]`
- **JU-ARR-7 · Si falta un archivo, avisa en vez de caerse.** · Prueba: copia del juego sin un sonido o imagen
  secundaria → arranca, registra el aviso y sigue. · `[infra]`

### B. Rendimiento y carga

- **JU-REN-1 · Cuadros por segundo estables en una escena de referencia.** · Por qué: un juego a tirones se abandona.
  · Prueba: con **render por software** (Mesa llvmpipe) los números absolutos no sirven, así que se compara contra la
  **versión anterior** en la misma máquina: el tiempo por cuadro (mediana y percentil 99) no empeora más de X %. Godot:
  `--print-fps` o `Performance.TIME_PROCESS`; Bevy: `FrameTimeDiagnosticsPlugin` o trazas `TRACE_CHROME`; web: `requestAnimationFrame`
  en Playwright. · Base: Bevy guarda trazas por ejemplo. · `[infra]`
- **JU-REN-2 · La lógica no depende de los cuadros por segundo.** El personaje corre igual a 30 y a 144 cuadros. · Prueba:
  correr el mismo recorrido con `--fixed-fps 30` y `--fixed-fps 144` (o simulando delta) y comparar la posición final.
  · Por qué: error clásico de código generado (mover «5 píxeles por cuadro»). · `[infra]`
- **JU-REN-3 · Carga inicial < N segundos** (p. ej. 10 s en una máquina de referencia) y **cada nivel < M s**. ·
  Prueba: tiempo desde arrancar hasta la primera escena jugable; entre niveles, desde la orden hasta jugable. · `[infra]`
- **JU-REN-4 · Las cargas largas muestran progreso o algo que se mueve.** · Prueba: si una carga dura > 2 s, en la
  captura de esa espera hay cambio entre cuadros. · Base: XAG 114 (contexto de la interfaz). · `[infra]`
- **JU-REN-5 · Nada pesado en cada cuadro.** Sin cargar archivos (`load()`, `pygame.image.load`, `LoadTexture`) dentro de
  `_process`/`update`/bucle principal. · Prueba: análisis del código. · `[hoy]`

### C. Guardar y cargar partida

- **JU-GUA-1 · Guardar y volver a cargar deja el juego igual.** · Prueba: el monito juega un rato, guarda, se cierra, se
  abre, carga; se comparan los datos clave expuestos por un guion de prueba (nivel, vidas, inventario, posición). ·
  Base: osu! (pruebas de guardado de teclas), OpenTTD (partida guardada como prueba). · `[infra]`
- **JU-GUA-2 · Un corte a mitad de guardar no borra la partida.** Se escribe a un archivo temporal y se renombra al
  final (o se guarda una copia anterior). · Prueba: estático (patrón temporal + renombrar; en Godot, no abrir el
  archivo final con `WRITE` directo) y dinámico (matar el proceso durante el guardado y comprobar que la partida
  anterior carga). · Base: Luanti `safeWriteToFile`, Cataclysm `write_to_file`. · `[hoy]` estático / `[infra]` dinámico
- **JU-GUA-3 · Una partida dañada o vieja no tumba el juego.** Avisa y ofrece empezar de nuevo o usar la copia. ·
  Prueba: poner un archivo de partida cortado, con basura y de una versión anterior → el juego sigue vivo. · Base:
  Cataclysm (cargar datos con identificadores inválidos sin caerse). · `[infra]`
- **JU-GUA-4 · La partida guarda su versión** y hay código para pasar de la vieja a la nueva. · Prueba: estático (campo
  de versión en lo que se escribe). · `[hoy]`
- **JU-GUA-5 · Se guarda donde corresponde** (Godot `user://`, carpeta de datos del sistema, `localStorage`/IndexedDB en web),
  nunca dentro de la carpeta del programa. · Por qué: en Windows/macOS esa carpeta no se puede escribir o se borra al
  actualizar. · Prueba: estático. · `[hoy]`
- **JU-GUA-6 · No se cargan partidas con código ejecutable.** Nada de `pickle.load` (Python), `str_to_var`/`bytes_to_var`
  con objetos en Godot, `eval` en JS sobre el archivo de partida. · Por qué: una partida compartida podría ejecutar
  programas. · Prueba: estático. · Base: documentación de Python sobre `pickle` (no es seguro con datos no confiables).
  · `[hoy]`

### D. Controles

- **JU-CON-1 · Los controles se pueden cambiar dentro del juego**, todos, incluido el de pausa. · Prueba: el monito abre
  Opciones → Controles, cambia «saltar» a otra tecla, y comprueba que la nueva salta y la vieja no. En Godot, que las
  acciones existan en `InputMap` (no teclas fijas en el código). · Base: GAG «permitir cambiar los controles», XAG 107.
  · `[infra]` (estático parcial `[hoy]`: buscar teclas fijas tipo `KEY_SPACE`, `pygame.K_SPACE` en la lógica)
- **JU-CON-2 · El cambio de controles se recuerda** al cerrar y abrir. · Base: osu! `TestRealmKeyBindingStore`. · `[infra]`
- **JU-CON-3 · Las pistas en pantalla muestran la tecla nueva.** · Prueba: tras cambiar, el texto de ayuda menciona la
  nueva (texto expuesto por guion de prueba o leído del árbol de interfaz). · Base: XAG 107. · `[infra]`
- **JU-CON-4 · Se juega con teclado solo, y con mando si dice que soporta mando**; los menús se recorren sin ratón. ·
  Prueba: monito solo con teclado llega a jugar, a Opciones y a Salir. · Base: XAG 107. · `[infra]`
- **JU-CON-5 · Nada exige dos botones a la vez ni mantener apretado sin alternativa** (o hay opción «alternar»). ·
  Prueba: estático/semiautomático: buscar combinaciones obligatorias en el mapa de acciones. · Base: XAG 107, GAG. ·
  `[hoy]` (heurístico)
- **JU-CON-6 · Pausa en cualquier momento**, y al perder el foco de la ventana el juego se pausa. · Prueba: mandar Esc/Start
  y comprobar que el estado del juego no avanza; simular pérdida de foco. · `[infra]`

### E. Accesibilidad

- **JU-ACC-1 · Subtítulos para todo diálogo con voz**, activables. · Prueba: cada archivo de voz referenciado tiene su
  texto (tabla de traducción o subtítulo); opción en el menú. · Base: GAG, XAG 104. · `[hoy]` (cruzar archivos y textos)
- **JU-ACC-2 · Subtítulos legibles**: tamaño ajustable y fondo detrás del texto. · Prueba: captura con subtítulo; medir
  contraste del texto contra lo que tiene detrás (≥ 4,5:1) y alto de letra en píxeles a 1080p. · Base: GAG, XAG 104. ·
  `[infra]`
- **JU-ACC-3 · Nada esencial se dice solo con color.** · Prueba: capturas de escenas clave pasadas por **simuladores de
  daltonismo** (deuteranopía, protanopía, tritanopía); se compara si los elementos marcados como «equipo rojo/verde» o
  «correcto/incorrecto» siguen distinguiéndose (diferencia de color ΔE mínima) y se busca un segundo canal (forma,
  ícono, texto). · Base: GAG, XAG 103. · `[infra]`
- **JU-ACC-4 · Nada esencial se dice solo con sonido.** Cada sonido de aviso importante (peligro, tiempo, golpe) tiene
  señal visual. · Prueba: estático/semiautomático: eventos que tocan un sonido marcado como aviso también disparan algo
  visual. · Base: GAG, XAG 103. · `[hoy]` (heurístico)
- **JU-ACC-5 · Volumen separado de música, efectos y voces.** · Prueba: buses de audio separados (Godot `AudioServer`
  con buses) y controles en Opciones. · Base: GAG. · `[hoy]` estático
- **JU-ACC-6 · Sin destellos peligrosos.** · Prueba: grabar 60 s de juego con el monito (Godot `--write-movie`, captura de
  Playwright) y pasarlo por IRIS; falla si hay > 3 destellos/s en ≥ ~20 % de la pantalla. · IRIS (BSD-3). · Base:
  XAG 118, WCAG 2.3.1. · `[infra]`
- **JU-ACC-7 · Texto con contraste y tamaño suficientes** en menús y HUD. · Prueba: capturas de menús, contraste ≥ 4,5:1 y
  alto mínimo de letra a 1080p (umbral a definir; la GAG no da un número). · Base: GAG, XAG 101/102. · `[infra]`
- **JU-ACC-8 · Dificultad o ayudas elegibles** (más tiempo, menos daño, velocidad del juego). · Prueba: estático, opción
  presente. · Base: GAG «varios niveles de dificultad», XAG 107 (controlar la velocidad). · `[hoy]`
- **JU-ACC-9 · Los textos avanzan al ritmo de quien juega** (no desaparecen solos sin opción). · Prueba: estático/monito:
  diálogos con temporizador sin opción de espera. · Base: GAG. · `[hoy]` (heurístico)

### F. Recursos y tamaño

- **JU-REC-1 · Las imágenes están optimizadas.** PNG pasadas por optipng/oxipng no bajan más de 5 %. · Base: Luanti
  `png_file_checks.yml`. · oxipng (MIT). · `[infra]` (herramienta liviana)
- **JU-REC-2 · Ninguna imagen es mucho más grande de lo que se muestra** (p. ej. textura de 4096 px para un ícono de
  64 px) y **audio largo en formato comprimido** (OGG/MP3, no WAV para música). · Prueba: leer tamaños de archivo y
  dimensiones. · `[hoy]`
- **JU-REC-3 · El paquete final pesa menos de X MB** (configurable; p. ej. 100 MB web, 500 MB escritorio) **y no
  crece de golpe** entre versiones. · Prueba: exportar (`--export-release` en Godot) y medir. · Base: Godot prueba la
  exportación en CI. · `[infra]`
- **JU-REC-4 · Cada recurso tiene licencia anotada** (archivo de créditos con autor y licencia de imágenes, sonidos y
  fuentes). · Por qué: los juegos suelen usar recursos bajados de internet. · Prueba: recursos sin entrada en créditos.
  · `[hoy]`
- **JU-REC-5 · No hay recursos sin usar** (archivos que ningún nivel o código referencia). · Base: OpenTTD
  `unused-strings.yml` (lo mismo para textos). · `[hoy]`

### G. Código y pruebas

- **JU-COD-1 · Tiene pruebas y pasan** (GUT/gdUnit4 en Godot, `cargo test` en Bevy, `pytest` en Pygame, Vitest/Playwright
  en Phaser, ctest en raylib). · Base: todos los motores de la tabla. · `[infra]` (es la regla universal)
- **JU-COD-2 · Formato y lint del lenguaje del motor** (`gdformat`/`gdlint`, `cargo clippy`, `ruff`, ESLint,
  clang-tidy). · Base: Pixelorama, raylib, Bevy. · `[infra]`
- **JU-COD-3 · Los scripts compilan sin errores** (Godot: `--headless --check-only --script` por archivo, o importar el
  proyecto y revisar el registro). · `[infra]`

## 4. Qué infraestructura le falta a Puzel

| Falta | Para qué reglas | Esfuerzo |
|---|---|---|
| **Motor bajado en la carpeta del motor** (binario oficial de Godot por versión, ~100 MB; toolchain de Rust para Bevy; Python/uv para Pygame; LÖVE) | casi todas | 1 semana (Godot + Pygame primero) |
| **Pantalla virtual y GPU por software dentro del encierro** (Xvfb + Mesa llvmpipe/lavapipe; audio dummy) | ARR, REN, ACC con capturas | 1 semana |
| **El monito**: arnés de entradas automáticas por motor (en Godot, un *autoload* de prueba que inyecta `InputEvent` y expone el estado por un archivo; en Pygame, eventos `pygame.event.post`; en Bevy, `bevy_ci_testing`; en web, Playwright) con semilla y registro | ARR-2/3, GUA-1, CON-*, ACC-6 | 2–3 semanas |
| **Puente de estado**: forma estándar de que el juego diga «escena actual, vidas, nivel» al arnés (un archivo JSON escrito por el autoload de prueba). La IA lo agrega al proyecto como pieza de prueba, fuera del juego exportado | ARR-2, GUA-1, CON-3 | incluido arriba |
| **Análisis de capturas**: contraste, simulación de daltonismo (matrices de Machado et al. 2009) y alto de texto; IRIS para destellos | ACC-2/3/6/7 | 2 semanas |
| Medición de tiempo por cuadro y memoria contra la versión anterior | ARR-4, REN-1/3 | 1 semana |
| oxipng, exportación y medición del paquete | REC-1/3 | 2–3 días |

Total estimado: **~8–10 semanas**. Las 13 reglas `[hoy]` (análisis de archivos) salen en ~1 semana.

## 5. Las 10 primeras, en orden

1. **JU-ARR-1 (abre sin errores)** — la base; trae el motor y la pantalla virtual que usan casi todas.
2. **JU-ARR-3 (no se cae en 10 minutos de monito)** — encuentra la mayoría de las fallas reales y obliga a construir el
   monito, que reutilizan las demás.
3. **JU-GUA-1 (guardar y cargar igual)** — perder la partida es lo que más enoja; usa el monito y el puente de estado.
4. **JU-GUA-2 y JU-GUA-3 (guardar a prueba de cortes y partidas dañadas)** — la parte estática es barata y la falla es
   común en código generado (abrir el archivo final para escribir).
5. **JU-REN-2 (la lógica no depende de los cuadros)** — error típico de IA, se detecta con dos corridas.
6. **JU-CON-1 (controles cambiables)** — accesibilidad básica y frecuente en las guías; en Godot el estático es casi gratis.
7. **JU-ACC-6 (sin destellos peligrosos)** — puede dañar a una persona; IRIS es abierto y la regla es clara.
8. **JU-ACC-1 y JU-ACC-5 (subtítulos y volúmenes separados)** — baratas, `[hoy]`.
9. **JU-REN-5 (nada pesado en cada cuadro)** — `[hoy]`, causa común de tirones.
10. **JU-REC-2 y JU-REC-4 (recursos razonables y con licencia)** — `[hoy]`; evitan juegos de 2 GB y problemas de
    derechos al publicar.

Como las 273: cada regla entra solo si detecta el fallo plantado en un juego de ejemplo hecho por un modelo barato y
deja pasar juegos buenos (p. ej. los de `godot-demo-projects` y los ejemplos de Bevy).
