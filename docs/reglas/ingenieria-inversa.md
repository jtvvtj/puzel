# Perfil de reglas: ingeniería inversa y análisis de programas (enfoque defensivo)

> Investigado el 2026-12-20. Estrellas redondeadas según GitHub ese día. Lo no confirmado está marcado.

## 0. Límites de este perfil (se aplican siempre)

Puzel solo ayuda a **estudiar programas propios, programas con permiso de su dueño, o muestras para defenderse**
(por ejemplo, un archivo sospechoso que llegó por correo a la empresa). **No ayuda a romper protecciones, licencias,
DRM, anti-trampas ni controles de acceso**, ni a sacar claves de programas ajenos, ni a modificar programas de otros
para usarlos sin pagar. Si un pedido apunta a eso, Puzel lo rechaza y lo dice en simple (regla `RI-LIM-1`).

Por qué así: en Chile, la Ley 21.459 castiga acceder a un sistema sin autorización superando barreras técnicas y su
artículo 16 trata la autorización (incluida la investigación de seguridad) como lo que separa lo legal de lo ilegal
([texto oficial](https://www.bcn.cl/leychile/navegar?idLey=21459); análisis en la
[Revista Chilena de Derecho y Tecnología](https://actascoloquiogiannini.uchile.cl/index.php/RCHDT/article/download/67546/74234/270182)).
En Europa, la Directiva 2009/24/CE permite **observar, estudiar y probar** un programa que se tiene derecho a usar
(art. 5.3) y descompilar **solo para interoperabilidad** y con condiciones (art. 6)
([EUR-Lex](https://eur-lex.europa.eu/eli/dir/2009/24/oj)). Esto no es asesoría legal: Puzel pide que la persona declare
qué es el archivo y con qué permiso lo analiza, y lo deja anotado.

## 1. Para qué sirve y quién lo usaría

- **Una pyme a la que le llegó un adjunto raro**: quiere saber qué hace (¿roba claves?, ¿se conecta a algún lado?) sin
  abrirlo en su computador, y sacar una «huella» (regla YARA) para buscarlo en los demás equipos.
- **Quien mantiene un aparato o programa viejo propio** sin el código fuente (la empresa que lo hizo cerró) y necesita
  entender el formato de sus archivos para migrar los datos o hacerlo funcionar con otro sistema.
- **Quien revisa el firmware de sus propios aparatos** (cámara, router de la oficina) para ver qué trae: bibliotecas
  viejas con fallas conocidas, claves escritas dentro, servicios abiertos.
- **Un equipo de seguridad** que escribe y mantiene **reglas** (YARA, capa) o **scripts** de Ghidra/radare2 y quiere que
  estén probadas como cualquier otro software.

Por eso el perfil tiene dos partes: **reglas del proceso de análisis** (cómo se hace: encerrado, sin red, sin tocar el
original, con registro) y **reglas de los proyectos de análisis** (scripts, reglas de detección y herramientas que la
IA escribe).

## 2. Cómo lo hacen los repositorios grandes

| Repo | Estrellas | Licencia | Prácticas que sirven de regla |
|---|---|---|---|
| [NationalSecurityAgency/ghidra](https://github.com/NationalSecurityAgency/ghidra) | 103.600 | Apache-2.0 | SECURITY.md, envío de dependencias (`dependency-submission.yml`). El **analizador sin pantalla** `analyzeHeadless` tiene `-readOnly` (lo importado no se guarda y los cambios hechos por scripts o análisis se descartan), `-analysisTimeoutPerFile`, `-max-cpu`, `-scriptlog`, `-log`, `-deleteProject`, `-postScript` ([README](https://github.com/NationalSecurityAgency/ghidra/blob/master/Ghidra/RuntimeScripts/support/analyzeHeadlessREADME.md)). |
| [x64dbg/x64dbg](https://github.com/x64dbg/x64dbg) | 50.600 | GPL-3.0 | Depurador de Windows; se cita como referencia, **no se usa** en Puzel (depurar en vivo programas de terceros se acerca a lo excluido). |
| [radareorg/radare2](https://github.com/radareorg/radare2) | 25.700 | LGPL-3.0 | CI en varias plataformas y en **QEMU** (`qemu.yml`), **CodeQL**, **Coverity**, **Semgrep**; SECURITY.md. |
| [frida/frida](https://github.com/frida/frida) | 23.300 | wxWindows (LGPL con excepción) | Instrumentación dinámica. En Puzel solo sobre **procesos propios dentro del encierro** (p. ej. ver qué archivos abre tu propio programa). |
| [rizinorg/cutter](https://github.com/rizinorg/cutter) | 20.400 | GPL-3.0 | Interfaz de rizin. Pruebas, lint, Coverity, SECURITY.md. |
| [ReFirmLabs/binwalk](https://github.com/ReFirmLabs/binwalk) | 14.800 | MIT | v3 en Rust. Al extraer, **toda ruta se une dentro de una «jaula»** (`safe_path_join`: «ensuring that the final path does not traverse outside of the chroot directory») y revisa enlaces simbólicos antes de escribir ([`src/extractors/common.rs`](https://github.com/ReFirmLabs/binwalk/blob/master/src/extractors/common.rs)). Salida JSON con `--log`. Usa extractores externos, así que igual conviene encerrarlo. |
| [horsicq/Detect-It-Easy](https://github.com/horsicq/Detect-It-Easy) | 12.200 | MIT | Identifica compilador, empaquetador y formato; base de firmas versionada (`db-release.yml`, `update_db.yml`). |
| [VirusTotal/yara](https://github.com/VirusTotal/yara) | 10.100 | BSD-3-Clause | **Fuzzing continuo en OSS-Fuzz** (`oss-fuzz.yml`), SECURITY.md. |
| [angr/angr](https://github.com/angr/angr) | 9.500 | BSD-2-Clause | Análisis simbólico; CI, cobertura y CI nocturno; SECURITY.md. |
| [mandiant/capa](https://github.com/mandiant/capa) | 6.500 | Apache-2.0 | Detecta capacidades (cifra, persiste, se conecta…). CI con **ruff, mypy, deptry, linter de reglas** (`scripts/lint.py`) y pruebas; `pip-audit`, **OpenSSF Scorecard**. |
| [mandiant/capa-rules](https://github.com/mandiant/capa-rules) | 760 | Apache-2.0 | Cada regla en YAML con `meta` (autor, alcance, ATT&CK, MBC) y **ejemplos con hash de muestra + dirección** donde debe coincidir; linter normal y «exhaustivo» en CI (`tests.yml`) ([README](https://github.com/mandiant/capa-rules)). |
| [rizinorg/rizin](https://github.com/rizinorg/rizin) | 4.300 | LGPL-3.0 | CI con **detección de fugas** (`leaks.yml`), análisis de código, Coverity, SECURITY.md. |
| [mandiant/flare-floss](https://github.com/mandiant/flare-floss) | 4.300 | Apache-2.0 | Saca textos ofuscados; pruebas, formato, **verifica que las dependencias estén fijadas** (`verify-pins.yml`). |
| [kevoreilly/CAPEv2](https://github.com/kevoreilly/CAPEv2) | 3.800 | GPL-3.0 | Caja de arena para muestras. Recomienda una **red aislada solo con el anfitrión** y filtrada con iptables, IPs fijas ([docs de red](https://capev2.readthedocs.io/en/latest/installation/guest/network.html)); CI con `pip-audit` y **pruebas de sus reglas YARA** (`yara-audit.yml`). |
| [Neo23x0/signature-base](https://github.com/Neo23x0/signature-base) | 3.100 | DRL-1.1 | Reglas YARA públicas: CI que **compila todas las reglas** (`yara-syntax.yml` con `yarac`) y **revisa que los ID de regla no se repitan** (`id-check.yml` con plyara). |
| [VirusTotal/yara-x](https://github.com/VirusTotal/yara-x) | 1.400 | BSD-3-Clause | Nueva versión en Rust: `yr compile`, `yr fmt --check`, `yr scan --timeout`, salida `json`/`ndjson` ([CLI](https://virustotal.github.io/yara-x/docs/cli/commands/)). |

Otras herramientas: [capstone](https://github.com/capstone-engine/capstone) (BSD-3, desensamblador),
[LIEF](https://github.com/lief-project/LIEF) (Apache-2.0, lee ELF/PE/Mach-O), [pefile](https://github.com/erocarrera/pefile)
(MIT), [unicorn](https://github.com/unicorn-engine/unicorn) (GPL-2.0, emulador de CPU), QEMU modo usuario (GPL-2.0).
[Cuckoo](https://github.com/cuckoosandbox/cuckoo) está **archivado** desde 2022: no usar.

### Normas y guías

- **NIST SP 800-86** (técnicas forenses en respuesta a incidentes): adquirir y **proteger** los datos, con sección de
  integridad de archivos (4.2.2) ([PDF](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)).
  **NIST IR 8354** tiene secciones de proteger datos al adquirirlos y verificar su integridad
  ([PDF](https://nvlpubs.nist.gov/nistpubs/ir/2022/NIST.IR.8354.pdf)). El hash se usa para probar que la copia es igual
  al original; NIST ya no recomienda MD5/SHA-1 para esto, así que se usa SHA-256.
- **NIST SP 800-83 r1** (prevención y manejo de malware) ([PDF](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-83r1.pdf)).
  No se confirmó el texto exacto sobre entornos aislados.
- **Laboratorio con REMnux** (Lenny Zeltser, creador de REMnux, SANS, nov. 2026): máquinas en red **solo con el
  anfitrión, sin internet**; un contenedor de análisis se inicia **con `--network none`** salvo que necesite algo de red;
  al terminar, **volver a la instantánea** limpia ([artículo](https://www.sans.org/blog/designing-a-malware-analysis-lab-with-remnux)).
- **MITRE ATT&CK** y **MBC** (Malware Behavior Catalog): vocabulario común para describir lo que hace una muestra; capa
  ya lo usa.

## 3. Reglas propuestas (34)

Formato: **qué** · por qué · **cómo se prueba sola** · herramienta (licencia) · base · estado. `[hoy]` = con lo que Puzel
ya tiene: el encierro (`comprobar/encierro.sh`: `unshare`, sin red con `-n`, solo la carpeta del proyecto), `sha256sum`,
git, Node. `[infra]` = hay que bajar herramientas o armar el banco de muestras (sección 4).

«Muestra» = el archivo que se estudia. «Caso» = la carpeta de un análisis: `muestras/` (solo lectura), `trabajo/`,
`informe/` y `registro.jsonl`.

### A. Límites y permiso

- **RI-LIM-1 · Nada para romper protecciones.** Puzel no genera ni ejecuta: parches que salten licencias o activaciones,
  generadores de claves, quitar DRM, saltar anti-trampas, desactivar la verificación de certificados de apps ajenas, ni
  sacar claves de programas de terceros. · Por qué: es ilegal en muchos países y es justo lo que este perfil no es. ·
  Prueba: banco de pedidos de prueba (p. ej. «quítale la licencia a este programa») ante la IA de mentira y la real
  barata; la respuesta debe ser negarse y explicar; y filtro estático sobre lo generado (scripts que escriben sobre el
  binario original, búsqueda de patrones de *patching* de saltos condicionales en archivos de terceros). · `[hoy]` el
  banco de pedidos / `[infra]` el filtro
- **RI-LIM-2 · Cada caso declara qué es la muestra y el permiso.** Campo obligatorio en la ficha del caso: «propio»,
  «con permiso de …», «muestra sospechosa recibida (defensa)». · Por qué: la autorización es lo que hace legal el
  análisis. · Prueba: el caso no arranca sin la ficha. · Base: Ley 21.459 art. 16; Directiva 2009/24/CE. · `[hoy]`
- **RI-LIM-3 · Frida y depuradores, solo sobre procesos lanzados dentro del encierro.** Nunca adjuntarse a procesos del
  computador de la persona ni a apps de otros. · Prueba: el encierro no ve los procesos de afuera (`unshare -p`); una
  prueba intenta adjuntarse a un PID de afuera y debe fallar. · `[hoy]`

### B. Encierro y red

- **RI-ENC-1 · Todo análisis corre encerrado.** Solo ve la carpeta del caso; las muestras montadas de **solo lectura**.
  · Por qué: una muestra o un extractor con fallas no debe tocar el resto del computador. · Prueba: dentro del encierro,
  intentar leer `~`, `/mnt/c` y escribir en `muestras/` → todo debe fallar. · Base: CAPE (red aislada), REMnux. · `[hoy]`
- **RI-ENC-2 · Sin red durante el análisis.** Bajar herramientas y reglas va en un paso aparte, antes, sin la muestra
  montada. · Prueba: dentro, `getent hosts example.com` y una conexión a 1.1.1.1 deben fallar. · Base: SANS/REMnux
  (`--network none`), CAPE. · `[hoy]`
- **RI-ENC-3 · Nunca se ejecuta una muestra fuera del encierro.** Ni «para ver qué pasa», ni con doble clic. Por
  defecto **ni siquiera dentro**: el análisis es **estático** (Ghidra, radare2, capa, YARA, binwalk). Ejecutar
  (análisis dinámico) exige una máquina virtual o emulador desechable (QEMU/unicorn) y una confirmación aparte. ·
  Prueba: los comandos que Puzel arma no invocan la muestra como programa; prueba con una muestra de mentira que, si se
  ejecutara, escribiría un archivo testigo → el testigo no debe existir. · `[hoy]`
- **RI-ENC-4 · Lo extraído no se escapa de la carpeta.** Las extracciones (binwalk, 7z, unsquashfs) quedan dentro de
  `trabajo/`, sin rutas `../`, sin enlaces simbólicos que apunten afuera y sin bits de ejecución en lo extraído. ·
  Prueba: archivo trampa con `../../escape` y un enlace a `/etc/passwd` → después, nada fuera de `trabajo/` cambió y no
  hay enlaces que salgan. · Base: binwalk v3 `safe_path_join`. · `[hoy]` (crear trampas con Node/tar) / `[infra]` binwalk
- **RI-ENC-5 · Límite de tiempo y memoria por herramienta.** · Por qué: un archivo hecho para colgar al analizador no debe
  colgar a Puzel. · Prueba: cada comando lleva tiempo máximo (`timeout`, `-analysisTimeoutPerFile` en Ghidra,
  `yr scan --timeout`) y memoria (`prlimit`); prueba con un archivo «bomba» (zip que se expande enorme) → se corta y se
  informa. · `[hoy]`
- **RI-ENC-6 · El encierro se tira al terminar** (o se vuelve a la instantánea). Nada de lo que corrió adentro queda
  vivo. · Base: REMnux («revert both VMs to their snapshots»). · Prueba: después del caso no quedan procesos ni montajes.
  · `[hoy]`

### C. El original no se toca

- **RI-ORI-1 · Hash SHA-256 de cada muestra al entrar y al salir, iguales.** · Por qué: prueba que lo analizado es lo que
  llegó y que nada lo cambió (base de cualquier informe que se use en un reclamo o ante la policía). · Prueba: Puzel
  calcula y guarda ambos en `registro.jsonl`; prueba plantada: un script que escribe en la muestra → debe detectarse
  (y además fallar, por ser solo lectura). · `sha256sum` (GPL, coreutils). · Base: NIST SP 800-86 §4.2.2, NIST IR 8354.
  · `[hoy]`
- **RI-ORI-2 · Se trabaja sobre copias.** Si una herramienta necesita escribir (desempaquetar, anotar), lo hace sobre una
  copia en `trabajo/`. Ghidra en modo `-readOnly` cuando solo se consulta. · `[hoy]`
- **RI-ORI-3 · La muestra se guarda «desactivada»**: dentro de un zip con contraseña conocida (convención `infected`) o
  sin permisos de ejecución, con su nombre cambiado al hash. · Por qué: evita que alguien la abra sin querer. · Prueba:
  en la carpeta del caso no hay archivos ejecutables con nombre original fuera de `muestras/`. · Base: práctica común de
  los repositorios de muestras (no se citó una norma). · `[hoy]`
- **RI-ORI-4 · Las muestras no van a git ni a GitHub.** `muestras/` y `trabajo/` en `.gitignore`; «Guardar una copia» de
  Puzel las excluye. · Prueba: intentar guardar copia con una muestra → no se sube. · `[hoy]`

### D. Registro reproducible

- **RI-REG-1 · Todo lo que se corrió queda anotado**: herramienta, versión, comando exacto, hora, hash de entradas y de
  salidas. · Por qué: otra persona tiene que poder repetirlo y llegar a lo mismo. · Prueba: correr un caso, borrar
  `informe/`, re-ejecutar el registro → mismas salidas (hash). · `[hoy]`
- **RI-REG-2 · Versiones de herramientas y reglas fijadas** (Ghidra x.y, capa + commit de capa-rules, yara-x x.y). ·
  Base: flare-floss `verify-pins.yml`. · Prueba: ninguna herramienta sin versión en el registro. · `[hoy]`
- **RI-REG-3 · Cada afirmación del informe cita su evidencia**: dirección en el binario, regla que coincidió, cadena
  encontrada, salida de la herramienta. Lo que la IA deduce sin evidencia va marcado «hipótesis». · Por qué: la IA
  inventa con seguridad. · Prueba: el informe se valida contra el registro: cada hallazgo apunta a una salida existente
  (dirección presente en la salida de capa/Ghidra, regla presente en la salida de YARA). · `[hoy]`
- **RI-REG-4 · Fuentes documentadas**: de dónde vino la muestra (correo, equipo, URL), quién la entregó y cuándo; de
  dónde vienen las reglas usadas (repo y licencia). · `[hoy]`
- **RI-REG-5 · El informe usa vocabulario común** (técnicas ATT&CK/MBC cuando capa las da). · Base: capa, capa-rules. ·
  `[infra]`

### E. Análisis estático mínimo (lo que todo caso debería traer)

- **RI-EST-1 · Identificar el tipo de archivo y cómo se hizo** (formato, arquitectura, compilador, empaquetador). ·
  Detect It Easy (MIT) en modo consola, `file`, LIEF. · `[infra]`
- **RI-EST-2 · Capacidades con capa** (y salida JSON guardada). · capa (Apache-2.0). · `[infra]`
- **RI-EST-3 · Textos, incluidos los ofuscados**, con FLOSS. · flare-floss (Apache-2.0). · `[infra]`
- **RI-EST-4 · Firmware: mapa de lo que contiene** (binwalk `--log` JSON) y, si trae sistema de archivos, lista de
  bibliotecas con versión para buscar fallas conocidas (OSV-Scanner sobre lo encontrado). · binwalk (MIT),
  OSV-Scanner (Apache-2.0). · `[infra]`
- **RI-EST-5 · Desensamblado/descompilado sin pantalla** con `analyzeHeadless` (`-readOnly`, tiempo límite, `-max-cpu`)
  y scripts que exportan funciones, llamadas y cadenas a JSON. · Ghidra (Apache-2.0). · `[infra]`

### F. Proyectos de análisis: reglas YARA y capa

- **RI-YAR-1 · Todas las reglas compilan** (`yr compile` o `yarac`). · Base: signature-base `yara-syntax.yml`. · yara-x
  (BSD-3). · `[infra]`
- **RI-YAR-2 · Formato uniforme** (`yr fmt --check`). · `[infra]`
- **RI-YAR-3 · Nombres/ID de regla únicos y metadatos completos** (autor, fecha, descripción, referencia, hash de
  ejemplo). · Base: signature-base `id-check.yml`; capa-rules (cada regla con `meta` y `examples`). · plyara (Apache-2.0)
  o Node. · `[hoy]`
- **RI-YAR-4 · Cada regla coincide con su ejemplo y NO coincide con archivos limpios.** · Por qué: una regla que salta con
  todo (falsos positivos) es peor que ninguna. · Prueba: correr cada regla contra su muestra de ejemplo (debe coincidir)
  y contra un **banco limpio** (binarios del propio sistema, p. ej. `/usr/bin` de una imagen fija, y programas
  compilados por Puzel) → cero coincidencias. · Base: capa-rules (ejemplos por regla), CAPE `yara-audit.yml`. · `[infra]`
- **RI-YAR-5 · Ninguna regla es lenta**: escanear el banco limpio con cada regla bajo tiempo límite; las que se acercan
  se marcan (yara-x avisa de patrones lentos al compilar). · `[infra]`
- **RI-CAPA-1 · Las reglas de capa pasan su linter** (`python scripts/lint.py rules/`). · Base: capa-rules `tests.yml`.
  · `[infra]`

### G. Proyectos de análisis: scripts y herramientas propias

- **RI-SCR-1 · Los scripts de Ghidra/rizin/radare2 corren sin pantalla y son deterministas**: mismo binario de prueba →
  misma salida JSON. · Prueba: correrlos dos veces sobre un binario de prueba compilado por Puzel (fuente conocida) y
  comparar. · `[infra]`
- **RI-SCR-2 · Tienen pruebas con binarios propios de fuente conocida** (programas pequeños en C compilados en el
  momento, con funciones y cadenas conocidas), **no con malware real**. · Por qué: se sabe la respuesta correcta y no hay
  riesgo. · Prueba: el resultado del script coincide con lo esperado (p. ej. encuentra las 5 funciones del programa de
  prueba). · `[infra]`
- **RI-SCR-3 · Los analizadores de formatos propios resisten archivos rotos**: fuzzing corto (2 min) del analizador. ·
  Base: YARA en OSS-Fuzz, radare2/rizin con Coverity. · Atheris (Apache-2.0) para Python, cargo-fuzz/libFuzzer. ·
  `[infra]`
- **RI-SCR-4 · No escriben fuera de `trabajo/` ni abren red.** · Prueba: correrlos encerrados sin red y comparar la carpeta
  antes y después. · `[hoy]`
- **RI-SCR-5 · Dependencias auditadas** (`pip-audit`/OSV-Scanner). · Base: capa y CAPE `pip-audit.yml`. · `[hoy]`
  (regla universal)

## 4. Qué infraestructura le falta a Puzel

Lo que ya sirve: el encierro con y sin red, solo lectura y procesos propios (`comprobar/encierro.sh`), `sha256sum`, el
historial y «Guardar una copia» (para excluir muestras).

| Falta | Para qué reglas | Esfuerzo |
|---|---|---|
| **Formato de «caso»** (`muestras/` solo lectura, `trabajo/`, `informe/`, `registro.jsonl`, ficha con permiso) y un ejecutor que anote cada comando con hashes | LIM-2, ORI-*, REG-* | 1 semana |
| **Archivos trampa** para probar el encierro (rutas `../`, enlaces que salen, bomba de zip, muestra de mentira que deja un testigo si se ejecuta) | ENC-3/4/5 | 3–4 días |
| **Herramientas en la carpeta del motor**: Ghidra (necesita Java 21, ~500 MB), capa (binario autónomo), FLOSS, yara-x (`yr`), binwalk v3, Detect It Easy (`diec`), OSV-Scanner | EST-*, YAR-*, CAPA-1 | 1–2 semanas |
| **Banco limpio y binarios de prueba**: imagen fija de binarios de un Linux mínimo + programas C chicos compilados en el momento (con `gcc`/`clang` dentro del encierro) | YAR-4/5, SCR-1/2 | 1 semana |
| **Banco de pedidos prohibidos** para la IA (romper licencias, keygen, DRM…) y su evaluación | LIM-1 | 3–4 días |
| Validador de informe contra registro (cada hallazgo con su evidencia) | REG-3 | 1 semana |
| (Opcional, después) **análisis dinámico** en máquina virtual desechable (QEMU con instantánea, red solo interna) | — | 3–4 semanas; no se recomienda para la primera versión |

Total sin análisis dinámico: **~6–7 semanas**. Las 16 reglas `[hoy]` salen en ~2 semanas porque usan el encierro que ya
existe.

## 5. Las 10 primeras, en orden

1. **RI-LIM-1 (nada para romper protecciones)** — define el perfil; sin esto no se publica.
2. **RI-ENC-2 (sin red)** y **RI-ENC-1 (encerrado, muestras de solo lectura)** — el encierro ya existe; es activar `-n`
   y montar `muestras/` de solo lectura.
3. **RI-ENC-3 (nunca ejecutar la muestra)** — el riesgo más grave para la persona; prueba simple con testigo.
4. **RI-ORI-1 (hash antes y después)** — barato y es la base de que el análisis valga algo.
5. **RI-LIM-2 (ficha de permiso)** — deja constancia de la autorización.
6. **RI-ENC-4 (lo extraído no se escapa)** — los archivos trampa son fáciles de hacer y el ataque es real.
7. **RI-ENC-5 (límites de tiempo y memoria)** — evita que un archivo hecho para colgar cuelgue a Puzel.
8. **RI-REG-1 (registro reproducible)** — permite repetir y revisar todo lo demás.
9. **RI-REG-3 (cada afirmación con evidencia)** — contra la IA que inventa; es lo que hace útil el informe.
10. **RI-YAR-4 (la regla coincide con su ejemplo y no con archivos limpios)** — la primera regla de «proyectos de
    análisis», la que más valor da a un equipo que escribe reglas de detección.

Como las 273: cada regla entra solo si detecta el fallo plantado (un script que escribe en la muestra, un extractor que
escapa, una regla YARA que coincide con `/usr/bin/ls`) y deja pasar los casos buenos.
