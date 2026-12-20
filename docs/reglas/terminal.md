# Perfil «programas de terminal» (CLI)

> Perfil de Puzel para programas que se usan escribiendo comandos: herramientas de búsqueda, de conversión de archivos,
> clientes de servicios (como `gh` o `kubectl`), scripts de automatización. Investigado el 2026-12-20; estrellas según
> la API de GitHub ese día. Se suma a las [reglas universales](universales.md).

## 1. Para qué sirve en la vida real

- **Automatizar trabajo repetitivo en una empresa**: un programa que toma las ventas del día de una planilla, genera
  facturas y las manda. Si devuelve «todo bien» cuando falló, nadie se entera hasta fin de mes.
- **Herramientas que usan otros programas y agentes de IA**: un agente que trabaja «de verdad» en una empresa llama a
  programas de terminal. Necesita que digan claramente si fallaron (código de salida), que su salida se pueda leer
  (`--json`) y que **nunca se queden esperando una respuesta** que nadie va a dar.
- **Alguien que publica su herramienta** en GitHub o la entrega a un cliente: estas reglas son las que distinguen un
  programa «de juguete» de uno como ripgrep o `gh`.

Los programas de terminal son **ideales para probar solos**: todo entra y sale por texto, códigos y archivos. Casi todo
este perfil se puede medir sin arnés web, sin IA y sin gastar.

## 2. Cómo lo hacen los repositorios grandes y qué dicen las guías

### Guías reconocidas

| Guía | Qué aporta | Enlace |
|---|---|---|
| **Command Line Interface Guidelines** (clig.dev) | La guía moderna más completa: código 0 al tener éxito y distinto de 0 al fallar; salida principal a stdout, mensajes y errores a stderr; `-h`/`--help`; detectar si hay una persona (TTY); `--json`, `--plain`, `-q`; color solo si es terminal, `NO_COLOR`, `TERM=dumb`, `--no-color`; `--no-input`; confirmar acciones peligrosas (y `--confirm=nombre` para scripts); `-` para stdin/stdout; **no recibir secretos por flags**; validar todo antes de cambiar algo; responder en < 100 ms; Ctrl-C funciona siempre; XDG; precedencia flags > entorno > config del proyecto > del usuario > del sistema; nada de analítica sin consentimiento. | [clig.dev](https://clig.dev/) |
| **12 Factor CLI Apps** (Jeff Dickey, Heroku) | 12 reglas: buena ayuda, preferir flags a argumentos, versión fácil de ver (`--version`, `-V`), stdout/stderr, errores con código, título, solución y enlace, ser «fancy» solo en terminal, pedir datos solo si hay TTY, tablas parseables, ser rápido (100–500 ms), invitar a contribuir, subcomandos claros, XDG. | [medium.com/@jdxcode](https://medium.com/@jdxcode/12-factor-cli-apps-dd3c227a0e46) (resumen leído en [charlesreid1](https://www.charlesreid1.com/wiki/12_Factor_CLI_Apps); Medium bloquea la lectura automática) |
| **POSIX Utility Syntax Guidelines** (Open Group, XBD cap. 12) | Opciones de una letra precedidas por `-`, agrupables (`-abc`), `--` termina las opciones, operandos después de las opciones. | [pubs.opengroup.org](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap12.html) |
| **GNU Coding Standards, «Command-Line Interfaces»** | Toda opción larga con `--`; `--version` y `--help` estándar (a stdout y saliendo con éxito). | [gnu.org](https://www.gnu.org/prep/standards/html_node/Command_002dLine-Interfaces.html) (el sitio respondió 429 al leerlo; contenido según la norma conocida) |
| **NO_COLOR** | Si la variable `NO_COLOR` existe y no está vacía, no agregar colores ANSI. | [no-color.org](https://no-color.org/) |
| **XDG Base Directory** | Configuración en `$XDG_CONFIG_HOME` (o `~/.config`), caché en `$XDG_CACHE_HOME`, datos en `$XDG_DATA_HOME`. | [freedesktop.org](https://specifications.freedesktop.org/basedir-spec/latest/) |
| **Códigos de salida por señal** | 128 + número de señal: Ctrl-C (SIGINT=2) → 130. | Convención de shells; la usan httpie (`ERROR_CTRL_C = 130`) y fd (`KilledBySigint => 130`). |

### Repositorios de referencia

| Repo | ★ | Licencia | Prácticas concretas verificadas |
|---|---|---|---|
| [BurntSushi/ripgrep](https://github.com/BurntSushi/ripgrep) | 71k | Unlicense/MIT | **Códigos de salida documentados en el man**: 0 encontró, 1 no encontró, 2 error ([rg.1](https://github.com/BurntSushi/ripgrep/blob/master/crates/core/flags/doc/template.rg.1)); trata la **tubería rota** («broken pipe means graceful termination») para que `rg … | head` no imprima errores ([main.rs](https://github.com/BurntSushi/ripgrep/blob/master/crates/core/main.rs)); CI en más de 12 combinaciones (musl, x86, aarch64, armv7, powerpc64, Windows, macOS) con versión mínima de Rust fijada (`build: pinned`); carpeta `fuzz/`; `benchsuite/`; `RELEASE-CHECKLIST.md`; `CHANGELOG.md`; `GUIDE.md`. |
| [cli/cli](https://github.com/cli/cli) (gh) | 48k | MIT | `gh help environment` documenta `NO_COLOR`, `CLICOLOR`, `CLICOLOR_FORCE`, `GH_FORCE_TTY`, `GH_PROMPT_DISABLED`, `GH_PAGER`/`PAGER`, `GH_DEBUG`, `GH_NO_UPDATE_NOTIFIER`, `GH_TOKEN` con precedencia; `gh help exit-codes`: 0 éxito, 1 fallo, **2 cancelado**, **4 requiere autenticación** ([help_topic.go](https://github.com/cli/cli/blob/trunk/pkg/cmd/root/help_topic.go)); `--json` con campos elegibles y `--jq`/`--template`; carpeta `acceptance/` con pruebas de aceptación (workflow `acceptance.yml`); `codeql.yml`, `govulncheck.yml`, `.golangci.yml`, `.goreleaser.yml`. |
| [sharkdp/fd](https://github.com/sharkdp/fd) | 45k | Apache-2.0/MIT | Lee `NO_COLOR` (`is_some_and(|x| !x.is_empty())`, exactamente la norma); enum `ExitCode` con `KilledBySigint => 130` ([exit_codes.rs](https://github.com/sharkdp/fd/blob/master/src/exit_codes.rs)); respeta `.gitignore` por defecto; CI con MSRV leída de `Cargo.toml` y `cargo clippy -- -Dwarnings`; `SECURITY.md`; `doc/` con página man. |
| [sharkdp/bat](https://github.com/sharkdp/bat) | 62k | Apache-2.0/MIT | Lee `NO_COLOR`; pager configurable (`BAT_PAGER` > `PAGER`, `--paging=never/always/auto`); archivo de configuración propio; workflow **`require-changelog-for-PRs.yml`** (no se fusiona sin tocar el CHANGELOG); `tests/` con pruebas de integración y de salida esperada; `SECURITY.md`. |
| [httpie/cli](https://github.com/httpie/cli) | 39k | BSD-3 | `ExitStatus`: 0, 1, 2 timeout, **3/4/5 para HTTP 3xx/4xx/5xx con `--check-status`**, 6 demasiadas redirecciones, 7 plugin, 130 Ctrl-C ([status.py](https://github.com/httpie/cli/blob/master/httpie/status.py)); workflows de prueba **del paquete instalado** en cada canal (`test-package-linux-snap.yml`, `test-package-mac-brew.yml`), `coverage.yml`, `benchmark.yml`, `docs-check-markdown.yml`. |
| [jqlang/jq](https://github.com/jqlang/jq) | 37k | MIT (GitHub dice NOASSERTION) | `-e/--exit-status` (código según el último valor); CI con **valgrind** (`valgrind.yml`), análisis estático `scanbuild.yml`, pruebas en Linux, macOS, Windows y **BSD** (`bsd.yml`); man page generada y probada (`manpage.yml`); `SECURITY.md`. |
| [kubernetes/kubectl](https://github.com/kubernetes/kubectl) (código en kubernetes/kubernetes, 128k★) | 3,4k | Apache-2.0 | `-o json|yaml|jsonpath|name` en casi todos los comandos; **`--dry-run=client|server`** antes de cambiar; patrón «sustantivo verbo» consistente; `KUBECONFIG` y flags con precedencia; confirmación y `--force`/`--grace-period` en borrados; `SECURITY_CONTACTS`. |
| [sharkdp/hyperfine](https://github.com/sharkdp/hyperfine) | 29,5k | Apache-2.0/MIT | La herramienta de referencia para **medir tiempos de comandos** (`--warmup`, `--export-json`); este perfil la usa para las reglas de velocidad. |
| [junegunn/fzf](https://github.com/junegunn/fzf) | 85k | MIT | Interactivo solo con TTY; se usa en tuberías (`… | fzf`); variables `FZF_DEFAULT_OPTS`; ejemplo de programa interactivo que igual es «scriptable». (Prácticas no verificadas en su CI.) |

**Lo que se repite**: códigos de salida **documentados** y distintos por tipo de fallo; `NO_COLOR` y TTY respetados;
salida para máquinas (`--json`); pruebas que **corren el binario de verdad** y comparan su salida; CI en varios
sistemas operativos.

### Herramientas para probar programas de terminal

| Herramienta | ★ | Licencia | Para qué |
|---|---|---|---|
| [bats-core](https://github.com/bats-core/bats-core) | 6,4k | MIT | Pruebas de comandos en Bash, para cualquier lenguaje. |
| [assert_cmd](https://github.com/assert-rs/assert_cmd) | 0,6k | Apache-2.0/MIT | Correr el binario y comprobar salida y código (Rust). |
| [insta](https://github.com/mitsuhiko/insta) | 3k | Apache-2.0 | Comparar salidas con una «foto» guardada (snapshots). |
| [testscript](https://github.com/rogpeppe/go-internal) | 1k | BSD-3 | Guiones de prueba de comandos (Go; lo usa el propio Go). |
| [hyperfine](https://github.com/sharkdp/hyperfine) | 29,5k | Apache-2.0/MIT | Medir tiempos. |
| [ShellCheck](https://github.com/koalaman/shellcheck) | 40,5k | **GPL-3.0** (programa aparte) | Errores en scripts de shell. |
| `script` (util-linux) / [node-pty](https://github.com/microsoft/node-pty) | — | GPL-2.0 / MIT | Correr el programa **como si hubiera una terminal** (TTY) para probar colores, prompts y paginador. Puzel ya usa terminales en el escritorio. |

## 3. Las reglas

**Cómo se prueban todas:** Puzel corre el programa (encerrado, en una carpeta temporal, sin red salvo que la ficha lo
declare, con `HOME` y `XDG_*` nuevos) **de dos formas**: sin terminal (stdin/stdout son tuberías) y con terminal falsa
(pty). Compara stdout, stderr, código de salida, archivos creados y tiempo. La ficha de arranque dice el comando
(`cargo run --`, `python -m x`, `node bin/x.js`, el binario construido) y, si existen, un ejemplo de uso válido y uno
inválido (si no, se deducen del `--help`).
`Estado`: **Hoy** = sale con lo que Puzel ya tiene más un ejecutor de comandos con pty (pequeño). **Infra** = necesita
algo más (servicios de mentira, simulador de red, otro SO).

### A. Ayuda y versión

**TER-01 · `--help` y `-h` muestran ayuda y salen con 0.**
- Por qué: es lo primero que alguien escribe; si falla, el programa no existe para esa persona.
- Prueba sola: correr con `--help` y `-h`; código 0, salida no vacía **en stdout**, menciona el nombre del programa y al menos una opción.
- Herramienta: ejecutor de Puzel.
- Base: clig.dev (Help); GNU `--help`; 12 Factor CLI #1.
- Estado: **Hoy**.

**TER-02 · Cada subcomando tiene su ayuda.**
- Prueba sola: de la ayuda principal se sacan los subcomandos; para cada uno `prog sub --help` sale con 0 y es distinta de la principal.
- Por qué: en programas como `gh` o `kubectl` la ayuda útil está en el subcomando.
- Herramienta: ejecutor de Puzel.
- Base: clig.dev («including on subcommands»); `gh help`, `kubectl … --help`.
- Estado: **Hoy**.

**TER-03 · Sin argumentos (cuando los necesita), muestra una ayuda corta, no un error críptico.**
- Prueba sola: correr sin nada; o funciona (si no requiere argumentos) o imprime uso + «--help» y sale con código distinto de 0 (o 0 si muestra ayuda completa), sin traza de error interna.
- Por qué: la primera impresión no puede ser un `Traceback`.
- Herramienta: ejecutor.
- Base: clig.dev; 12 Factor CLI #11.
- Estado: **Hoy**.

**TER-04 · La ayuda trae ejemplos.**
- Prueba sola: la ayuda contiene una sección de ejemplos o al menos una línea que empieza con el nombre del programa y argumentos.
- Por qué: la gente copia ejemplos, no lee definiciones.
- Herramienta: ejecutor.
- Base: clig.dev («Lead with examples»).
- Estado: **Hoy**.

**TER-05 · Los ejemplos de la ayuda y del README funcionan.**
- Prueba sola: se extraen los ejemplos (de `--help` y bloques del README), se corren en la carpeta temporal con archivos de muestra; código 0 o el documentado.
- Por qué: un ejemplo roto hace perder la confianza en todo.
- Herramienta: ejecutor (como UNI-28).
- Base: clig.dev; httpie `docs-check-markdown.yml`.
- Estado: **Hoy** (con archivos de muestra simples; los que necesitan red → **Infra**).

**TER-06 · `--version` imprime la versión y sale con 0.**
- Prueba sola: `--version` (y `-V` si existe) → código 0, una línea con algo tipo `1.2.3`, igual a la del manifiesto (UNI-39).
- Por qué: es lo primero que se pide en un reporte de falla.
- Herramienta: ejecutor.
- Base: GNU `--version`; 12 Factor CLI #3; clig.dev.
- Estado: **Hoy**.

**TER-07 · Una opción mal escrita se rechaza y se sugiere la correcta.**
- Prueba sola: `prog --hepl`, `prog --colro`; código distinto de 0, mensaje en stderr que nombra la opción y (bonus) sugiere la parecida. **Nunca** ignorarla en silencio.
- Por qué: ignorar opciones desconocidas hace que un `--dry-run` mal escrito ejecute de verdad.
- Herramienta: ejecutor.
- Base: clig.dev («suggest the correction»); bat documenta un caso en que algo mal escrito «is silently ignored and the run exits 0» como problema.
- Estado: **Hoy**.

### B. Códigos de salida

**TER-08 · Éxito sale con 0, fallo con distinto de 0.**
- Prueba sola: ejemplo válido → 0; ejemplos inválidos (archivo que no existe, argumento malo, permiso denegado en un archivo `chmod 000`) → distinto de 0.
- Por qué: scripts, CI y agentes de IA deciden solo con el código. Devolver 0 al fallar es la peor falla de un CLI.
- Herramienta: ejecutor.
- Base: clig.dev (The Basics); todos los repos de referencia.
- Estado: **Hoy**.

**TER-09 · Los códigos de salida están documentados.**
- Prueba sola: la ayuda, el man o el README tienen una sección «exit status/códigos de salida» si el programa usa más de dos códigos (se detectan probando TER-08 y viendo los distintos valores).
- Por qué: si `1` significa «no encontré nada» y `2` «error» (como ripgrep), hay que saberlo para no confundirlos.
- Herramienta: ejecutor + lectura de docs.
- Base: ripgrep (man, EXIT STATUS), `gh help exit-codes`, httpie (`--check-status`).
- Estado: **Hoy**.

**TER-10 · Ctrl-C termina rápido y con código 130.**
- Prueba sola: se lanza una operación larga (con un archivo grande o un servidor de mentira lento) y se manda SIGINT; debe terminar en < 2 s, con código 130 (o el documentado), sin dejar archivos a medias en la carpeta.
- Por qué: un programa que no se deja detener se mata a la fuerza y deja basura.
- Herramienta: ejecutor (envío de señales).
- Base: clig.dev (Signals); fd y httpie (130).
- Estado: **Hoy** (en Windows: **Infra**).

**TER-11 · Si se corta la tubería, termina en silencio.**
- Prueba sola: `prog <algo que produce mucha salida> | head -1`; stderr vacío (sin «Broken pipe», sin traza) y el programa termina.
- Por qué: `… | head` es el uso más común; errores ahí ensucian scripts y logs.
- Herramienta: ejecutor.
- Base: ripgrep (manejo explícito de `BrokenPipe`).
- Estado: **Hoy**.

**TER-12 · Un error inesperado no muestra una traza cruda; muestra qué pasó y cómo reportarlo.**
- Prueba sola: se provocan errores conocidos (archivo binario, codificación rara, disco lleno simulado con un archivo en `/dev/full`); stderr no contiene `Traceback`, `panicked at`, `Exception in thread` salvo con `--debug`/`--verbose`.
- Por qué: una traza asusta y no dice qué hacer.
- Herramienta: ejecutor.
- Base: clig.dev (Errors); 12 Factor CLI #5.
- Estado: **Hoy**.

### C. Salida: stdout, stderr y formatos

**TER-13 · La salida útil va a stdout y los mensajes a stderr.**
- Prueba sola: con `2>/dev/null` el resultado sigue completo; con `>/dev/null` los avisos y errores siguen visibles; los mensajes de progreso no aparecen en stdout.
- Por qué: si los mensajes se mezclan con los datos, `prog > datos.csv` produce un CSV corrupto.
- Herramienta: ejecutor.
- Base: clig.dev; 12 Factor CLI #4.
- Estado: **Hoy**.

**TER-14 · Sin terminal, no hay colores ni animaciones.**
- Prueba sola: con stdout a tubería, la salida no contiene secuencias ANSI (`\x1b[`) ni retornos de carro de spinners (`\r`). Se prueba stdout y stderr por separado.
- Por qué: los colores dentro de un archivo o de un log son basura que rompe otros programas.
- Herramienta: ejecutor.
- Base: clig.dev («check each stream separately»); 12 Factor CLI #6.
- Estado: **Hoy**.

**TER-15 · Respeta `NO_COLOR`.**
- Prueba sola: con terminal falsa y `NO_COLOR=1`, sin ANSI de color; con `NO_COLOR=` (vacío), puede haber color.
- Por qué: hay personas que lo necesitan (lectores de pantalla, daltonismo, terminales simples).
- Herramienta: ejecutor con pty.
- Base: [no-color.org](https://no-color.org/); fd, bat y gh lo implementan.
- Estado: **Hoy**.

**TER-16 · Respeta `TERM=dumb` y `--no-color`.**
- Prueba sola: con pty y `TERM=dumb` → sin ANSI; si la ayuda declara `--no-color`/`--color=never`, también.
- Por qué: algunos entornos (editores, CI) se declaran «dumb».
- Herramienta: ejecutor con pty.
- Base: clig.dev.
- Estado: **Hoy**.

**TER-17 · Ofrece salida para máquinas.**
- Prueba sola: si el programa muestra datos estructurados (tablas, listas de objetos), debe tener `--json` (o `-o json`, `--format json`); su salida debe ser JSON válido y estable entre dos corridas iguales.
- Por qué: los scripts y los agentes de IA no deben depender de columnas pensadas para humanos.
- Herramienta: ejecutor + parser JSON.
- Base: clig.dev (`--json`, `--plain`); `gh --json`, `kubectl -o json`.
- Estado: **Hoy**.

**TER-18 · `-q`/`--quiet` silencia lo no esencial.**
- Prueba sola: si existe `--quiet`, con él stderr no tiene mensajes en un caso exitoso y el código de salida sigue siendo correcto.
- Por qué: los scripts no deberían tener que tirar stderr a la basura.
- Herramienta: ejecutor.
- Base: clig.dev; ripgrep `-q`.
- Estado: **Hoy**.

**TER-19 · El paginador solo aparece con terminal y se puede apagar.**
- Prueba sola: con tubería, nunca se abre `less` (el proceso no queda esperando); con pty, `PAGER=cat` o la variable propia (`BAT_PAGER`, `GH_PAGER`) lo cambia.
- Por qué: un paginador abierto en un script lo deja colgado para siempre.
- Herramienta: ejecutor con pty y tiempo máximo.
- Base: clig.dev («Use a pager only when stdin or stdout is a TTY»); bat, gh.
- Estado: **Hoy**.

**TER-20 · La salida es la misma en cualquier idioma y zona del sistema, salvo lo que debe cambiar.**
- Prueba sola: correr con `LC_ALL=C`, `LC_ALL=es_CL.UTF-8` y `TZ` distintos; la salida `--json` debe ser idéntica (fechas en ISO 8601 con zona).
- Por qué: un script que funciona en un computador y no en otro por el idioma es muy difícil de encontrar.
- Herramienta: ejecutor.
- Base: propuesta de Puzel apoyada en clig.dev (salida estable para scripts).
- Estado: **Hoy**.

### D. Entrada, argumentos y opciones

**TER-21 · Acepta `-` para leer de stdin o escribir a stdout.**
- Prueba sola: si recibe archivos, `cat muestra | prog -` da lo mismo que `prog muestra`.
- Por qué: permite encadenar programas sin archivos temporales.
- Herramienta: ejecutor.
- Base: clig.dev; convención POSIX.
- Estado: **Hoy**.

**TER-22 · `--` termina las opciones.**
- Prueba sola: con un archivo llamado `-raro.txt`, `prog -- -raro.txt` lo trata como archivo.
- Por qué: nombres de archivo que empiezan con `-` son un clásico de fallas y de ataques.
- Herramienta: ejecutor.
- Base: POSIX Utility Syntax Guidelines (guía 10).
- Estado: **Hoy**.

**TER-23 · Toda opción corta tiene su versión larga.**
- Prueba sola: de la ayuda se sacan las opciones; cada `-x` tiene `--algo`.
- Por qué: en scripts, `--force` se entiende; `-f` no.
- Herramienta: ejecutor.
- Base: clig.dev; GNU (opciones largas).
- Estado: **Hoy**.

**TER-24 · Usa los nombres de opciones de siempre.**
- Prueba sola: si existen las funciones, se llaman como es costumbre: `-h/--help`, `--version`, `-q/--quiet`, `-v/--verbose`, `-n/--dry-run`, `-f/--force`, `-o/--output`; `-h` no significa otra cosa.
- Por qué: la gente las escribe de memoria.
- Herramienta: ejecutor.
- Base: clig.dev (lista de nombres estándar).
- Estado: **Hoy**.

**TER-25 · No se reciben secretos por opciones.**
- Prueba sola: la ayuda no tiene opciones tipo `--password VALOR`, `--token VALOR`, `--api-key VALOR` sin alternativa por archivo/stdin (`--password-file`, `--token-stdin`) o almacén de claves.
- Por qué: lo escrito en la línea de comandos queda en el historial y lo ve cualquiera con `ps`.
- Herramienta: ejecutor + lectura de ayuda.
- Base: clig.dev («Don't read secrets directly from flags»). Nota: clig.dev también desaconseja variables de entorno para secretos, aunque `gh` acepta `GH_TOKEN`; Puzel lo marca como aviso, no falta.
- Estado: **Hoy**.

**TER-26 · Valida la entrada antes de cambiar nada.**
- Prueba sola: se corre un comando que cambia archivos con un argumento malo al final (p. ej. dos archivos buenos y uno que no existe); ningún archivo debe haber cambiado (se comparan sumas).
- Por qué: quedar «a medias» es lo peor.
- Herramienta: ejecutor.
- Base: clig.dev (Robustness: «Validate user input… before anything changes»).
- Estado: **Hoy**.

**TER-27 · Funciona con nombres de archivo raros.**
- Prueba sola: archivos con espacios, acentos, ñ, emojis, comillas, saltos de línea y que empiezan con `-`; el programa los procesa o da un error claro.
- Por qué: los scripts que usan `split(' ')` se rompen con «Informe final.pdf».
- Herramienta: ejecutor.
- Base: propuesta de Puzel (práctica de fd/ripgrep, que tienen pruebas con estos casos).
- Estado: **Hoy**.

### E. Interactividad y acciones peligrosas

**TER-28 · Nunca se queda esperando una respuesta si no hay terminal.**
- Prueba sola: se corre cada subcomando con stdin cerrado (`</dev/null`) y tiempo máximo de 10 s; si «se cuelga» esperando entrada, falta. Si necesita un dato, debe fallar diciendo qué opción pasar.
- Por qué: es lo que más rompe a los agentes de IA y a la automatización (un `¿Seguro? [s/N]` invisible).
- Herramienta: ejecutor con tiempo máximo.
- Base: clig.dev («never require a prompt»; `--no-input`); 12 Factor CLI #7; `GH_PROMPT_DISABLED`.
- Estado: **Hoy**.

**TER-29 · Las acciones peligrosas piden confirmación y se pueden confirmar por opción.**
- Prueba sola: comandos que borran o sobrescriben (detectados por nombre: `delete`, `rm`, `drop`, `reset`, `--force`): con pty piden confirmación (y responder «no» no cambia nada); sin terminal fallan sin `--force`/`--yes`/`--confirm`.
- Por qué: un borrado sin confirmación en un script equivocado no tiene vuelta atrás.
- Herramienta: ejecutor con pty.
- Base: clig.dev (Mild/Moderate/Severe); kubectl.
- Estado: **Hoy**.

**TER-30 · Hay modo ensayo para cambios grandes.**
- Prueba sola: si el programa cambia archivos o servicios en lote, `--dry-run`/`-n` muestra qué haría y **no cambia nada** (se comparan sumas de la carpeta y llamadas al servidor de mentira).
- Por qué: ensayar antes de tocar datos reales.
- Herramienta: ejecutor + servidor de mentira.
- Base: clig.dev; `kubectl --dry-run=client|server`.
- Estado: **Hoy** (archivos) / **Infra** (servicios).

**TER-31 · Las contraseñas pedidas no se muestran al escribirlas.**
- Prueba sola: con pty, al pedir contraseña se escribe un texto y se verifica que no aparece en la salida (eco apagado).
- Por qué: alguien mirando la pantalla o una grabación la ve.
- Herramienta: ejecutor con pty.
- Base: clig.dev (Interactivity).
- Estado: **Hoy**.

### F. Configuración y entorno

**TER-32 · Guarda su configuración y caché donde corresponde (XDG).**
- Prueba sola: con `HOME` nuevo y `XDG_CONFIG_HOME`/`XDG_CACHE_HOME` apuntando a carpetas temporales, después de usarlo no hay archivos nuevos sueltos en `HOME` (salvo los permitidos por el SO).
- Por qué: llenar la carpeta personal de archivos ocultos molesta y complica desinstalar.
- Herramienta: ejecutor (compara la carpeta antes/después).
- Base: clig.dev; 12 Factor CLI #12; XDG Base Directory.
- Estado: **Hoy**.

**TER-33 · La configuración sigue el orden de siempre: opción > variable > archivo.**
- Prueba sola: si hay archivo de configuración y variable para lo mismo (p. ej. color o salida), se pone un valor en cada lugar y se verifica que gana la opción, luego la variable, luego el archivo del proyecto, luego el del usuario.
- Por qué: si un archivo olvidado gana sobre lo que se escribió, el programa parece desobedecer.
- Herramienta: ejecutor.
- Base: clig.dev (Configuration, precedencia); `gh` (`GH_TOKEN` > `GITHUB_TOKEN`).
- Estado: **Hoy**.

**TER-34 · No cambia archivos que no son suyos sin permiso.**
- Prueba sola: después de usar el programa (incluido «instalar» o «configurar»), `~/.bashrc`, `~/.zshrc`, `~/.profile`, `~/.gitconfig` siguen iguales, salvo que se haya dado una opción explícita.
- Por qué: tocar la configuración del usuario sin preguntar rompe otras cosas.
- Herramienta: ejecutor (sumas antes/después).
- Base: clig.dev («Ask for consent before modifying configuration that you don't own»).
- Estado: **Hoy**.

**TER-35 · Funciona sin configuración y con un `HOME` vacío.**
- Prueba sola: primer uso con `HOME` nuevo: los comandos básicos funcionan sin pedir configurar nada (o fallan explicando qué falta).
- Por qué: el primer uso no debe ser un error.
- Herramienta: ejecutor.
- Base: clig.dev («Make the default the right thing for most users»).
- Estado: **Hoy**.

**TER-36 · No manda datos de uso sin preguntar.**
- Prueba sola: se corre detrás de la salida controlada de Puzel sin red: no intenta contactar dominios de analítica; si la ficha declara red, los dominios contactados deben estar justificados (p. ej. la API que el programa usa).
- Por qué: privacidad y empresas con redes cerradas.
- Herramienta: proxy de Puzel (`salida-red.ts`).
- Base: clig.dev (Analytics); `GH_NO_UPDATE_NOTIFIER` existe para apagar avisos de actualización.
- Estado: **Infra** (usar el proxy para programas ajenos).

### G. Robustez y velocidad

**TER-37 · Responde rápido.**
- Prueba sola: `hyperfine --warmup 3 'prog --help'` y un ejemplo simple; mediana < 500 ms (aviso sobre 100 ms).
- Por qué: un programa que tarda en arrancar se usa menos y hace lentos los scripts que lo llaman muchas veces.
- Herramienta: hyperfine (Apache-2.0/MIT).
- Base: clig.dev («within 100ms»); 12 Factor CLI #9 (100–500 ms).
- Estado: **Hoy**.

**TER-38 · Avisa antes de esperar a la red y muestra progreso en lo largo.**
- Prueba sola: con un servidor de mentira que tarda 5 s, con pty debe aparecer algo en stderr en < 1 s; sin pty, nada animado (TER-14).
- Por qué: un programa mudo parece colgado y la gente lo mata.
- Herramienta: ejecutor con pty + servidor de mentira (WireMock o el de Puzel).
- Base: clig.dev (Robustness).
- Estado: **Infra** (servidor lento de mentira).

**TER-39 · Los tiempos de espera de red tienen límite y se pueden cambiar.**
- Prueba sola: contra un servidor de mentira que nunca responde, el programa termina solo (< 2 min por defecto) con error claro y código distinto de 0; si hay `--timeout`, se respeta.
- Por qué: sin límite, una red caída deja el proceso colgado para siempre.
- Herramienta: ejecutor + servidor de mentira.
- Base: clig.dev («Make network timeouts configurable»); httpie (`ERROR_TIMEOUT = 2`).
- Estado: **Infra**.

**TER-40 · Repetir el comando después de cortarlo continúa o empieza limpio.**
- Prueba sola: se interrumpe a mitad (TER-10) y se vuelve a correr; debe terminar bien sin pedir limpiar a mano (archivos temporales viejos, bloqueos `.lock` huérfanos).
- Por qué: los cortes de luz y de red pasan.
- Herramienta: ejecutor.
- Base: clig.dev («crash-only», «recoverable»).
- Estado: **Hoy**.

**TER-41 · Dos copias a la vez no se pisan.**
- Prueba sola: se corren 4 instancias en paralelo sobre la misma carpeta/configuración; ninguna falla con archivos corruptos y el resultado final es válido.
- Por qué: los scripts y agentes lanzan varias a la vez.
- Herramienta: ejecutor.
- Base: clig.dev («concurrent instances»).
- Estado: **Hoy**.

**TER-42 · Escribe archivos de forma segura (completo o nada).**
- Prueba sola: se mata el proceso (SIGKILL) mientras escribe un archivo de salida grande; el archivo de destino queda como antes o completo, nunca a medias (señal de que escribe a un temporal y luego renombra).
- Por qué: un archivo de configuración a medias puede dejar inservible el programa.
- Herramienta: ejecutor.
- Base: propuesta de Puzel apoyada en clig.dev (crash-only).
- Estado: **Hoy**.

**TER-43 · Aguanta entradas raras sin caerse.**
- Prueba sola: fuzzing corto (60 s) de la entrada principal (archivo o stdin): bytes al azar, UTF-8 inválido, líneas enormes, archivo vacío; ningún cierre con código de señal (139 = fallo de memoria) ni traza.
- Por qué: los programas reciben archivos de cualquiera.
- Herramienta: fuzzers por lenguaje (`cargo fuzz` Apache-2.0/MIT, Atheris Apache-2.0, `go test -fuzz`); o mutación simple de los archivos de ejemplo.
- Base: ripgrep (`fuzz/`); Scorecard `Fuzzing`; jq (valgrind en CI).
- Estado: **Infra** (en C/C++: con sanitizers).

### H. Distribución y pruebas

**TER-44 · Tiene pruebas que corren el programa de verdad.**
- Prueba sola: entre sus pruebas hay alguna que ejecuta el binario y mira su salida (uso de `assert_cmd`, `subprocess`, `exec.Command`, `bats`, `testscript`, `CliRunner` de Click, `child_process`).
- Por qué: las pruebas de funciones sueltas no detectan errores de opciones, códigos de salida ni stdout/stderr.
- Herramienta: lectura de código.
- Base: gh (`acceptance/`), bat y ripgrep (`tests/`), httpie (prueba del paquete instalado).
- Estado: **Hoy**.

**TER-45 · Se puede instalar como programa y desinstalar limpio.**
- Prueba sola: el método del README (`cargo install --path .`, `pipx install .`/`uv tool install .`, `npm i -g .`, `go install`) deja el comando en el `PATH` temporal y funciona (`--version`); desinstalar lo quita.
- Por qué: si solo funciona «desde la carpeta del código», no es un programa.
- Herramienta: ejecutor + herramientas de cada lenguaje.
- Base: clig.dev (Distribution); httpie prueba sus paquetes de brew y snap.
- Estado: **Infra** (herramientas de cada lenguaje).

**TER-46 · Los scripts de shell del proyecto pasan ShellCheck.**
- Prueba sola: `shellcheck -f json` sobre `*.sh` y scripts con `#!/bin/sh|bash`; sin errores (nivel `error`).
- Por qué: los errores de comillas en shell borran carpetas equivocadas.
- Herramienta: ShellCheck (GPL-3.0, programa aparte).
- Base: frappe_docker (`.shellcheckrc`); práctica común.
- Estado: **Hoy**.

**TER-47 · Funciona en los sistemas que dice soportar.**
- Prueba sola: si el README dice Windows/macOS, se corren TER-01, TER-08 y un ejemplo en ese sistema (o, mínimo, se compila para ese destino).
- Por qué: rutas con `\`, finales de línea `\r\n` y señales distintas rompen programas solo probados en Linux.
- Herramienta: compilación cruzada (`cross`, Apache-2.0/MIT) o CI.
- Base: ripgrep (12+ destinos), jq (Linux, macOS, Windows, BSD).
- Estado: **Infra**.

**Total: 47 reglas** (40 **Hoy** con un ejecutor con pty; 7 **Infra**).

## 4. Qué infraestructura le falta a Puzel

| Pieza | Qué es | Esfuerzo |
|---|---|---|
| **Ejecutor de comandos** | Corre el programa encerrado con `HOME`/`XDG` nuevos, tiempo máximo, stdin cerrado o con texto, con o sin pty, envía señales, captura stdout/stderr/código/tiempo y diferencias de la carpeta. node-pty (MIT) o `script`. Gran parte existe en el escritorio (terminal) y en `comprobar/arnes.ts` (encierro). | 4–5 días |
| **Extractor de ayuda** | Saca subcomandos, opciones y ejemplos del `--help` (clap, cobra, argparse, click, commander tienen formatos parecidos); la IA barata puede ayudar solo a **ordenar** la lista, la regla sigue siendo determinista. | 2–3 días |
| **Archivos de muestra** | Juego fijo: texto, CSV, JSON, binario, vacío, gigante, nombres raros (TER-27). | 1 día |
| **Servidor de red de mentira** | Lento, que no responde, que corta (TER-38/39). El servidor de servicios de mentira de Puzel ya existe; falta el modo «lento/mudo». | 1–2 días |
| **Fuzzing y otros SO** | Envolver fuzzers por lenguaje; CI o compilación cruzada para Windows/macOS. | 1–2 semanas (opcional) |

Total: **~2 semanas** para 40 de 47 reglas; es el perfil más barato de llevar a la práctica.

## 5. Las 10 primeras que implementaría, en orden

1. **TER-08 (código de salida correcto)** — es la base de todo lo que usa el programa desde afuera, incluidos los agentes de IA.
2. **TER-28 (nunca se cuelga esperando respuesta)** — es lo que más rompe la automatización; se prueba con stdin cerrado y un reloj.
3. **TER-13 (stdout vs stderr)** — sin esto, `> archivo` produce archivos corruptos.
4. **TER-01 + TER-06 (ayuda y versión)** — triviales y dan la primera impresión.
5. **TER-14 + TER-15 (sin color fuera de terminal; NO_COLOR)** — muy comunes en programas hechos con IA (imprimen ANSI siempre).
6. **TER-11 (tubería rota)** — `| head` es el uso más común; ripgrep muestra cómo.
7. **TER-07 (opción mal escrita no se ignora)** — evita que un `--dry-run` mal escrito ejecute de verdad.
8. **TER-26 (valida antes de cambiar)** — evita quedar a medias; necesita solo comparar sumas.
9. **TER-17 (salida `--json`)** — es lo que hace al programa útil para agentes e integraciones.
10. **TER-10 (Ctrl-C con 130 y sin basura)** — cierra el ciclo de robustez básica.

## Lo que no encontré o queda por confirmar
- Medium bloquea la lectura automática del artículo «12 Factor CLI Apps»; los 12 puntos se leyeron de un resumen (charlesreid1). El sitio de GNU respondió con error 429; las reglas GNU citadas son las conocidas de la norma.
- No revisé el CI de fzf; está como ejemplo de programa interactivo.
- Los umbrales (500 ms, 2 s, 10 s, 2 min) son propuestas de Puzel tomando como referencia clig.dev y 12 Factor CLI.
