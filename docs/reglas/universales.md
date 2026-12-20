# Reglas universales: para cualquier programa, en cualquier lenguaje

> Perfil **universal** de Puzel. Investigado el 2026-12-20. Las estrellas son las de ese día según la API de GitHub.
> Estas reglas se aplican **siempre**, antes que las de cada tipo de software (web, terminal, bibliotecas, etc.).

## 1. Para qué sirve en la vida real

Antes de preguntarse si una app de facturas cuadra bien sus cuentas, hay preguntas que valen para **cualquier** programa:
¿tiene contraseñas escritas en el código?, ¿usa paquetes con fallas conocidas?, ¿se puede usar legalmente?, ¿arranca?,
¿tiene pruebas y pasan?, ¿alguien explica cómo echarlo a andar?

Quién lo usaría:
- **Alguien que elige una base** en «Apps ya hechas»: antes de construir encima de un ERP, un bot o un firmware, quiere
  saber si esa base está sana. Es lo mismo que hacen las empresas antes de adoptar código abierto (la guía de la OpenSSF
  para evaluar software abierto pide justamente esto: que se mantenga, que tenga licencia, que no tenga fallas conocidas
  y que se pueda revisar) ([OpenSSF, Concise Guide for Evaluating OSS](https://best.openssf.org/Concise-Guide-for-Evaluating-Open-Source-Software)).
- **Alguien que ya hizo su programa con IA** y quiere entregarlo a un cliente o subirlo a GitHub sin vergüenza ni riesgo.
- **Una pyme** que recibe un programa hecho por un tercero y quiere una revisión objetiva sin pagar una auditoría.

Ninguna de estas reglas necesita IA: son gratis y deterministas. Por eso van primero.

## 2. Cómo lo hacen los repositorios grandes y qué dicen las normas

### Normas y guías reconocidas

| Norma / guía | Qué aporta | Enlace |
|---|---|---|
| **OpenSSF Scorecard** (Apache-2.0, 5,9k★) | 20 chequeos automáticos de salud y seguridad de un repo, cada uno con nivel de riesgo: Binary-Artifacts, Branch-Protection, CI-Tests, CII-Best-Practices, Code-Review, Contributors, Dangerous-Workflow (crítico), Dependency-Update-Tool, Fuzzing, License, Maintained, Packaging, Pinned-Dependencies, SAST, SBOM, Security-Policy, Signed-Releases, Token-Permissions, Vulnerabilities, Webhooks (crítico). | [docs/checks.md](https://github.com/ossf/scorecard/blob/main/docs/checks.md) |
| **OpenSSF Best Practices Badge** (nivel «passing») | Criterios MUST/SHOULD: `license_location`, `documentation_basics`, `build`, `test`, `test_policy`, `warnings`, `version_unique`, `release_notes`, `release_notes_vulns`, `vulnerability_report_process`, `no_leaked_credentials`, `static_analysis`, `vulnerabilities_fixed_60_days`, `crypto_password_storage`, `crypto_random`, `delivery_mitm`, entre otros. | [bestpractices.dev/criteria/0](https://www.bestpractices.dev/en/criteria/0) |
| **NTIA, elementos mínimos de un SBOM** (2021) | Una lista de componentes debe traer, por cada uno: proveedor, nombre, versión, otros identificadores únicos (p. ej. purl), relación de dependencia, autor del SBOM y fecha. (Lista tomada del informe; la página web solo enlaza el PDF.) | [NTIA](https://www.ntia.gov/report/2021/minimum-elements-software-bill-materials-sbom) |
| **SPDX License List** | Nombres oficiales de licencias (MIT, Apache-2.0, GPL-3.0-only…) para comparar sin ambigüedad. | [spdx.org/licenses](https://spdx.org/licenses/) |
| **Semantic Versioning 2.0** | Versión MAYOR.MENOR.PARCHE y qué significa subir cada una. | [semver.org](https://semver.org/) |
| **Keep a Changelog** | Formato de registro de cambios legible por personas. | [keepachangelog.com](https://keepachangelog.com/) |
| **OSV (Open Source Vulnerabilities)** | Base de datos abierta de fallas por paquete y versión, de todos los ecosistemas. | [osv.dev](https://osv.dev/) |

### Repositorios de referencia (qué hacen de verdad)

| Repo | ★ aprox. | Prácticas concretas verificadas |
|---|---|---|
| [kubernetes/kubernetes](https://github.com/kubernetes/kubernetes) | 128k | `SECURITY_CONTACTS` por subproyecto, revisión obligatoria por `OWNERS`, insignia Best Practices. |
| [golang/go](https://github.com/golang/go) | 138k | Herramienta propia `govulncheck`; política de versiones y compatibilidad publicada. |
| [nodejs/node](https://github.com/nodejs/node) | 123k | Proceso de seguridad con avisos y versiones de parche; lanzamientos firmados (claves listadas en el README). |
| [cli/cli](https://github.com/cli/cli) (GitHub CLI) | 48k | Workflows `codeql.yml` (análisis estático), `govulncheck.yml` (dependencias con fallas), `lint.yml`, `go.yml` (pruebas), `acceptance.yml`; `.goreleaser.yml` para publicar. |
| [psf/requests](https://github.com/psf/requests) | 55k | `codeql-analysis.yml`, `zizmor.yml` (revisa los propios workflows), `typecheck.yml` (pyright), `run-tests.yml` en 3 sistemas × 8 versiones de Python; publica con `id-token: write` y `attestations: true` (procedencia firmada). |
| [axios/axios](https://github.com/axios/axios) | 110k | `verify-build-reproducibility.yml`: construye dos veces desde cero y compara; `lockfile-lint.yml`; `zizmor.yml`; publica con `npm … --provenance`; `THREATMODEL.md` y `SECURITY.md`. |
| [lodash/lodash](https://github.com/lodash/lodash) | 61k | `scorecards.yml` (corre Scorecard y publica el resultado), `codeql.yml`, `renovate.json`, `threat-model.md`, `incident_response_plan.md`. |
| [frappe/erpnext](https://github.com/frappe/erpnext) | 42k | `dependency-audit.yml`: `pip-audit` todos los días a las 02:00 UTC en cada rama mantenida y abre un aviso; carpeta `semgrep/` con reglas propias; `.pre-commit-config.yaml`. |
| [inventree/InvenTree](https://github.com/inventree/InvenTree) | 8k | `scorecard.yaml`, `qc_checks.yaml`, pruebas de migraciones en SQLite, MySQL y PostgreSQL. |
| [tokio-rs/tokio](https://github.com/tokio-rs/tokio) | 34k | `audit.yml` con `cargo-deny` (fallas, licencias y orígenes de paquetes) y `deny.toml` versionado. |

Lo que se repite en todos: **las revisiones corren solas en CI**, en cada cambio o cada día, y casi ninguna necesita un humano.
Eso es lo que Puzel puede imitar.

### Herramientas abiertas que sirven (todas se pueden bajar a la carpeta de herramientas de Puzel)

| Herramienta | ★ | Licencia | Para qué |
|---|---|---|---|
| [OSV-Scanner](https://github.com/google/osv-scanner) | 11,8k | Apache-2.0 | Fallas conocidas en dependencias de casi todos los ecosistemas; `--licenses` resume licencias (los datos de licencias vienen de la API de deps.dev, o sea necesita red); salida `json`, `sarif`, `cyclonedx-1`, `spdx-2-3`; códigos de salida: 0 sin hallazgos, 1 con hallazgos, 127 error, 128 no encontró paquetes ([docs](https://google.github.io/osv-scanner/output/)). Tiene modo sin conexión con la base bajada. |
| [gitleaks](https://github.com/gitleaks/gitleaks) | 32k | MIT | Claves en archivos y en el historial de git. |
| [TruffleHog](https://github.com/trufflesecurity/trufflehog) | 30k | **AGPL-3.0** | Igual que gitleaks y además verifica si la clave está viva (eso llama a servicios reales: **no** usar esa opción). Usar solo como programa aparte. |
| [Syft](https://github.com/anchore/syft) | 10k | Apache-2.0 | Genera SBOM (CycloneDX/SPDX) de carpetas e imágenes. |
| [Grype](https://github.com/anchore/grype) | 13,5k | Apache-2.0 | Fallas conocidas a partir de un SBOM o imagen. |
| [Scorecard](https://github.com/ossf/scorecard) | 6k | Apache-2.0 | Los 20 chequeos de arriba, contra un repo de GitHub (necesita un token de solo lectura). |
| [zizmor](https://github.com/zizmorcore/zizmor) | 7,4k | MIT | Workflows de GitHub Actions peligrosos (inyección, permisos, acciones sin fijar). |
| [actionlint](https://github.com/rhysd/actionlint) | 4,5k | MIT | Errores en workflows de GitHub Actions. |
| [hadolint](https://github.com/hadolint/hadolint) | 12,6k | **GPL-3.0** | Buenas prácticas en Dockerfile (se usa como programa aparte; no se mezcla con Puzel). |
| [Semgrep CE](https://github.com/semgrep/semgrep) | 18k | LGPL-2.1 (motor) | Análisis estático multi-lenguaje. Ojo: las reglas del registro de Semgrep tienen su propia licencia; usar reglas abiertas (p. ej. las de la carpeta `semgrep/` de ERPNext, que es GPL-3.0, o escritas por Puzel). |
| [licensee](https://github.com/licensee/licensee) | 0,9k | MIT | Reconoce qué licencia es un archivo LICENSE. |
| [ScanCode Toolkit](https://github.com/aboutcode-org/scancode-toolkit) | 2,7k | (la API dice NOASSERTION; revisar) | Encuentra licencias y avisos de copyright dentro de todos los archivos. |
| [lychee](https://github.com/lycheeverse/lychee) | 4,2k | Apache-2.0 | Enlaces rotos en README y documentación. |
| [pip-audit](https://github.com/pypa/pip-audit) | 1,4k | Apache-2.0 | Fallas en paquetes de Python (lo usa ERPNext). |
| [cargo-deny](https://github.com/EmbarkStudios/cargo-deny) | 2,5k | Apache-2.0 | Fallas, licencias y orígenes en Rust (lo usa Tokio). |
| [Stryker](https://github.com/stryker-mutator/stryker-js) / [mutmut](https://github.com/boxed/mutmut) / [cargo-mutants](https://github.com/sourcefrog/cargo-mutants) / [PIT](https://github.com/hcoles/pitest) / [Infection](https://github.com/infection/infection) | 3,5k / 1,7k / 1,4k / 1,9k / 2,3k | Apache-2.0 / BSD-3 / MIT / Apache-2.0 / BSD-3 | Pruebas de mutación (¿las pruebas detectan un cambio a propósito?) en JS, Python, Rust, Java y PHP. |

## 3. Las reglas

**Cómo leer cada regla.** `Estado`: **Hoy** = se puede medir ya con lo que Puzel tiene (leer archivos, bajar una
herramienta a `~/.cache/puzel/herramientas`, como ya hace con Ruff/ESLint/jscpd/Lizard). **Infra** = necesita algo
nuevo (la «ficha de arranque», las herramientas de cada lenguaje o un arnés). Todas las pruebas corren **sin humanos,
sin claves reales y sin gastar**. Resultado igual que las 273: *cumple*, *falta* (con el motivo) o *no se pudo* (algo
previo falló, p. ej. no arranca).

### A. Secretos

**UNI-01 · No hay claves escritas en el código.**
- Por qué: una clave de pago o de base de datos subida a GitHub se roba en minutos; el dueño paga la cuenta.
- Prueba sola: `gitleaks dir <carpeta> --report-format json`; falta si encuentra algo fuera de carpetas de pruebas con valores de ejemplo conocidos.
- Herramienta: gitleaks (MIT).
- Base: Best Practices `no_leaked_credentials` (MUST).
- Estado: **Hoy**.

**UNI-02 · Tampoco hay claves en el historial.**
- Por qué: borrar la clave del archivo no basta; sigue en commits viejos y cualquiera la saca.
- Prueba sola: `gitleaks git <carpeta>` sobre todo el historial. Si encuentra, el aviso dice además «cámbiala ya, borrarla no sirve».
- Herramienta: gitleaks (MIT).
- Base: Best Practices `no_leaked_credentials`.
- Estado: **Hoy**.

**UNI-03 · El archivo de claves real no está en el repo, y hay uno de ejemplo.**
- Por qué: sin `.env.example` (o equivalente) nadie sabe qué configurar; con `.env` versionado se filtran claves.
- Prueba sola: `git ls-files` no contiene `.env`, `*.pem`, `id_rsa`, `credentials.json`, `secrets.*`; si el código lee variables de entorno (`process.env.X`, `os.environ`, `getenv`, `env::var`, `$_ENV`, `ENV[...]`), existe un archivo de ejemplo que las nombra sin valores reales.
- Herramienta: propia (lectura de archivos y búsqueda por lenguaje).
- Base: práctica de Akaunting, Invoice Ninja y Metabase (`.env.example` en la raíz); [12factor, III. Config](https://12factor.net/config).
- Estado: **Hoy**.

**UNI-04 · Arranca solo con valores de mentira.**
- Por qué: si exige una clave real para siquiera encender, no se puede probar ni revisar, y quien la pruebe gasta.
- Prueba sola: con la ficha de arranque, se enciende con variables de mentira (los servicios de prueba de Puzel: pagos, correo, IA) y sin red a internet; cumple si queda vivo y responde.
- Herramienta: arnés de Puzel + ficha de arranque.
- Base: [12factor, III y IV](https://12factor.net/backing-services); los compose de Twenty y Frappe usan solo variables.
- Estado: **Infra** (ficha de arranque y servicios de prueba para cualquier lenguaje, plan §8 pasos 1 y 2).

**UNI-05 · Las claves no aparecen en lo que el programa imprime.**
- Por qué: los registros se comparten para pedir ayuda; una clave en ellos queda expuesta.
- Prueba sola: se arranca con una clave «trampa» única en cada variable (p. ej. `PUZEL_TRAMPA_8f3a…`), se usa un poco y se busca la trampa en la salida estándar, de error y en archivos de log nuevos.
- Herramienta: arnés de Puzel.
- Base: OWASP ASVS 5.0 V16.2.5 (no registrar datos sensibles) ([V16](https://github.com/OWASP/ASVS/blob/master/5.0/en/0x25-V16-Security-Logging-and-Error-Handling.md)).
- Estado: **Infra**.

### B. Dependencias (los paquetes que usa)

**UNI-06 · Tiene archivo de versiones exactas (lockfile) y está en el repo.**
- Por qué: sin él, cada instalación baja versiones distintas: «en mi computador funcionaba».
- Prueba sola: según el manifiesto, debe existir su lockfile versionado: `package.json`→`package-lock.json`/`pnpm-lock.yaml`/`yarn.lock`/`bun.lock`; `pyproject.toml`→`uv.lock`/`poetry.lock`/`requirements*.txt` con `==`; `Cargo.toml`→`Cargo.lock` (en apps); `composer.json`→`composer.lock`; `go.mod`→`go.sum`; `Gemfile`→`Gemfile.lock`. Para **bibliotecas** no se exige (ver bibliotecas.md).
- Herramienta: propia.
- Base: ripgrep, fd y bat versionan `Cargo.lock`; EspoCRM, Akaunting e Invoice Ninja versionan `composer.lock`.
- Estado: **Hoy**.

**UNI-07 · El lockfile está al día con el manifiesto.**
- Por qué: si no coinciden, la instalación «congelada» falla o instala otra cosa.
- Prueba sola (sin red cuando se puede): `npm ci --dry-run`/`pnpm install --frozen-lockfile --offline`, `uv lock --check`, `cargo metadata --locked`, `composer validate --strict`, `go mod verify`, `bundle check`.
- Herramienta: la de cada lenguaje.
- Base: zod corre `install --frozen-lockfile` en CI; axios corre `npm ci` y `lockfile-lint`.
- Estado: **Hoy** para JS y Python; **Infra** para el resto (bajar Go/Rust/PHP/Ruby a la carpeta de herramientas).

**UNI-08 · Ningún paquete tiene fallas conocidas graves.**
- Por qué: la mayoría de los ataques usan fallas ya publicadas en paquetes viejos.
- Prueba sola: `osv-scanner scan source -r <carpeta> --format json`; falta si hay alguna con severidad alta o crítica (CVSS ≥ 7) o sin severidad pero con aviso de GitHub «high». Con base sin conexión si no hay red.
- Herramienta: OSV-Scanner (Apache-2.0).
- Base: Scorecard `Vulnerabilities` (riesgo alto); Best Practices `vulnerabilities_fixed_60_days`; ERPNext (`pip-audit` diario), cli/cli (`govulncheck`), Tokio (`cargo-deny`).
- Estado: **Hoy**.

**UNI-09 · Para cada falla se dice a qué versión subir.**
- Por qué: «tienes 14 fallas» asusta; «sube X de 1.2 a 1.4» se arregla.
- Prueba sola: del JSON de OSV-Scanner se toma la versión arreglada (`affected[].ranges[].events.fixed`); la regla cumple si todas las fallas graves tienen arreglo aplicado o no existe arreglo (y en ese caso se informa).
- Herramienta: OSV-Scanner (y su «guided remediation», experimental, para npm y Maven).
- Base: Best Practices `vulnerabilities_fixed_60_days`.
- Estado: **Hoy**.

**UNI-10 · No depende de paquetes abandonados o retirados.**
- Por qué: un paquete archivado no recibe arreglos de seguridad nunca más.
- Prueba sola: para cada dependencia directa, consulta deps.dev (repo de origen) y la API de GitHub: `archived=true` o sin commits en 2 años → aviso; paquetes marcados `deprecated` en npm o `yanked` en PyPI/crates.io → falta.
- Herramienta: API de deps.dev y de los registros (gratis, solo lectura).
- Base: Scorecard `Maintained`; guía OpenSSF para evaluar software.
- Estado: **Hoy** (necesita red de solo lectura).

**UNI-11 · Los paquetes vienen de registros oficiales y con versión fija.**
- Por qué: un paquete bajado de una URL o de una rama de git puede cambiar sin aviso (o ser reemplazado por uno malicioso).
- Prueba sola: lee manifiestos y busca `git+`, `http://`, `github:usuario/repo` sin commit, `branch =` en Cargo, `dev-master` en Composer, `replace` a carpetas fuera del repo en Go.
- Herramienta: propia; `cargo-deny check sources` en Rust.
- Base: Scorecard `Pinned-Dependencies`; `deny.toml` de Tokio.
- Estado: **Hoy**.

**UNI-12 · Hay un robot que propone actualizaciones.**
- Por qué: sin él, las fallas nuevas no se arreglan hasta que alguien se acuerda.
- Prueba sola: existe `.github/dependabot.yml`, `renovate.json`/`.renovaterc` o equivalente.
- Herramienta: propia.
- Base: Scorecard `Dependency-Update-Tool`; lodash (`renovate.json`), cli/cli (workflows de Dependabot).
- Estado: **Hoy**.

### C. Licencias (¿se puede usar?)

**UNI-13 · Tiene licencia, en un archivo en la raíz, y es una licencia conocida.**
- Por qué: sin licencia, legalmente **nadie** puede usar ni copiar el código, aunque esté público.
- Prueba sola: existe `LICENSE`/`COPYING`/`LICENSE-*` en la raíz; `licensee detect` la reconoce como identificador SPDX. «NOASSERTION» en GitHub = no reconocida → aviso (no se borra la base, se marca, como acordamos).
- Herramienta: licensee (MIT).
- Base: Best Practices `floss_license`, `license_location` (MUST); Scorecard `License`.
- Estado: **Hoy**.

**UNI-14 · La licencia del manifiesto coincide con el archivo.**
- Por qué: si `package.json` dice MIT y el archivo dice GPL, no se sabe cuál vale.
- Prueba sola: compara el campo `license` de `package.json`/`pyproject.toml`/`Cargo.toml`/`composer.json` (expresión SPDX) con lo que detectó licensee.
- Herramienta: licensee (MIT).
- Base: SPDX License List.
- Estado: **Hoy**.

**UNI-15 · Se conocen las licencias de todos los paquetes y se marcan las que obligan algo.**
- Por qué: un paquete AGPL dentro de una app vendida puede obligar a publicar el código entero.
- Prueba sola: `osv-scanner --licenses <carpeta>` (o `cargo deny check licenses`); se clasifican en permisivas, copyleft (GPL/AGPL/LGPL/MPL) y desconocidas. **Se marcan, no se borran** (decisión del usuario: se decide al final).
- Herramienta: OSV-Scanner (Apache-2.0; datos de deps.dev, necesita red); cargo-deny (Apache-2.0).
- Base: `deny.toml` de Tokio; Best Practices `floss_license`.
- Estado: **Hoy**.

**UNI-16 · El código copiado de otros conserva su aviso.**
- Por qué: copiar sin el aviso de licencia viola casi todas las licencias, hasta la MIT.
- Prueba sola: carpetas `vendor/`, `third_party/`, `external/`, `deps/` traen su LICENSE; ScanCode busca encabezados de copyright distintos del dueño del repo y verifica que estén nombrados en un `NOTICE`/`COPYRIGHT`/`attributions.md`.
- Herramienta: ScanCode Toolkit.
- Base: ERPNext (`attributions.md`), bat (`NOTICE`), Odoo (`COPYRIGHT`).
- Estado: **Hoy** (ScanCode es pesado: correrlo solo cuando se pide).

### D. Instala, compila y arranca

**UNI-17 · Se instala desde cero con un comando conocido.**
- Por qué: si instalar requiere pasos secretos, nadie más puede usarlo.
- Prueba sola: en una carpeta copia y encerrada (red solo a los registros de paquetes), corre el comando de instalación de la ficha (`pnpm install`, `uv sync`, `composer install`, `bundle install`, `cargo fetch`, `go mod download`, `mvn -q dependency:resolve`…). Cumple si termina con código 0.
- Herramienta: herramientas de cada lenguaje.
- Base: Best Practices `build` (MUST); 12factor II. Dependencies.
- Estado: **Infra** (ficha de arranque + herramientas por lenguaje).

**UNI-18 · Compila sin errores.**
- Por qué: si no compila, nada más importa.
- Prueba sola: comando de construcción de la ficha (`npm run build`, `cargo build`, `go build ./...`, `mvn -q package -DskipTests`, `cmake --build`, `python -m compileall`, `php -l` sobre todos los archivos).
- Herramienta: la de cada lenguaje.
- Base: Best Practices `build`.
- Estado: **Infra**.

**UNI-19 · Arranca y responde.**
- Por qué: compilar no es funcionar.
- Prueba sola: según el tipo: web → el puerto responde 2xx/3xx en menos de 60 s; terminal → `--help` sale con 0 y `--version` imprime algo; biblioteca → se importa (`python -c "import x"`, `node -e "require('x')"`); firmware → arranca en el simulador. Se registra el tiempo.
- Herramienta: arnés de Puzel.
- Base: plan §8 paso 1.
- Estado: **Infra**.

**UNI-20 · No sale a internet sin decirlo.**
- Por qué: un programa que llama a servidores no declarados puede filtrar datos o depender de algo que desaparece.
- Prueba sola: se arranca detrás de la salida controlada de Puzel (`salida-red.ts`, que ya existe para el asistente) y se listan los dominios pedidos; falta si contacta dominios que no están en la ficha ni en el README.
- Herramienta: proxy de Puzel.
- Base: clig.dev «Make actions that cross the program's boundary explicit»; Best Practices `delivery_mitm`.
- Estado: **Hoy parcial** (el proxy existe para el asistente; falta usarlo para la app ajena).

**UNI-21 · Si se construye dos veces, sale lo mismo.**
- Por qué: si cada construcción es distinta, no se puede comprobar que el paquete publicado sale de ese código.
- Prueba sola: dos construcciones limpias con `SOURCE_DATE_EPOCH` fijo; se comparan las sumas sha256 de lo construido; si difieren, `diffoscope` dice dónde.
- Herramienta: diffoscope (GPL-3.0+, programa aparte).
- Base: axios (`verify-build-reproducibility.yml`: «Two-pass build and diff»); Flask fija `SOURCE_DATE_EPOCH` al publicar; [reproducible-builds.org](https://reproducible-builds.org/).
- Estado: **Infra**.

### E. Pruebas

**UNI-22 · Tiene pruebas propias.**
- Por qué: sin pruebas, cada cambio (de una persona o de la IA) puede romper algo sin que nadie lo note.
- Prueba sola: detecta archivos de prueba por lenguaje (`test_*.py`, `*_test.go`, `*.test.ts`, `tests/` de Cargo, `*Test.php`, `*_spec.rb`, `src/test/java`, `ctest`/`add_test` en CMake) y cuenta casos.
- Herramienta: propia.
- Base: Best Practices `test` (MUST).
- Estado: **Hoy**.

**UNI-23 · Las pruebas pasan, encerradas.**
- Por qué: pruebas que fallan son peores que no tenerlas: la gente aprende a ignorarlas.
- Prueba sola: corre el comando de la ficha (`pytest`, `go test ./...`, `cargo test`, `phpunit`, `bundle exec rspec`, `mvn test`, `ctest`, `npm test`) encerrado y sin red; cuenta pasadas/falladas.
- Herramienta: las de cada lenguaje.
- Base: Best Practices `test`, `test_invocation`; Scorecard `CI-Tests`.
- Estado: **Infra**.

**UNI-24 · Las pruebas no necesitan internet ni claves reales.**
- Por qué: si dependen de un servicio real, fallan solas cuando ese servicio cae, o gastan dinero.
- Prueba sola: se corren dos veces, con y sin red; si pasan con red y fallan sin ella, se listan las que dependen de la red.
- Herramienta: arnés de Puzel.
- Base: práctica de requests y httpie (servidor HTTP local de prueba).
- Estado: **Infra**.

**UNI-25 · Las pruebas detectan errores de verdad.**
- Por qué: pruebas que pasan aunque el código esté mal dan falsa tranquilidad (la IA a veces escribe pruebas que no comprueban nada).
- Prueba sola: prueba de mutación acotada: se cambian 20 lugares al azar (un `<` por `<=`, un `+` por `-`, un `return true`) y se corre la suite; cumple si al menos el 60 % de los cambios hacen fallar alguna prueba. Con tiempo máximo.
- Herramienta: Stryker (JS, Apache-2.0), mutmut (Python, BSD-3), cargo-mutants (Rust, MIT), PIT (Java, Apache-2.0), Infection (PHP, BSD-3).
- Base: Best Practices `test_most` (sugerido). El umbral del 60 % es propuesta de Puzel, no de una norma.
- Estado: **Infra**.

**UNI-26 · Las pruebas dan el mismo resultado cada vez.**
- Por qué: pruebas que a veces fallan y a veces no («inestables») esconden fallas reales.
- Prueba sola: se corre la suite 3 veces; se listan las que cambian de resultado.
- Herramienta: arnés de Puzel.
- Base: Metabase tiene workflows dedicados a esto (`e2e-stress-test-flake-fix.yml`, `frontend-unit-test-stress-test-flake-fix.yml`).
- Estado: **Infra**.

### F. Documentación

**UNI-27 · El README dice qué es, cómo instalarlo, cómo arrancarlo y cómo probarlo.**
- Por qué: es lo primero que lee cualquiera; si no está, se abandona.
- Prueba sola: el README existe y tiene secciones (en cualquier idioma, por palabras clave y bloques de código) de descripción, instalación, uso y pruebas.
- Herramienta: propia.
- Base: Best Practices `description_good`, `documentation_basics`, `interact` (MUST).
- Estado: **Hoy**.

**UNI-28 · Los comandos del README funcionan.**
- Por qué: un README desactualizado engaña más que uno vacío.
- Prueba sola: se extraen los bloques `sh`/`bash`/`console` de instalación y arranque, se corren en la copia encerrada (sin `sudo`, sin `curl | sh`, con tiempo máximo) y se comparan con la ficha.
- Herramienta: arnés de Puzel.
- Base: httpie tiene `docs-check-markdown.yml`; Twenty tiene `ci-app-docs-drift.yaml`.
- Estado: **Infra**.

**UNI-29 · Los enlaces de la documentación no están rotos.**
- Prueba sola: `lychee --offline` para enlaces internos (sin red) y `lychee` normal para externos.
- Por qué: enlaces rotos a la guía o la licencia dejan a la persona sin salida.
- Herramienta: lychee (Apache-2.0).
- Base: Metabase (`.lychee`, `docs-links.yml`).
- Estado: **Hoy**.

**UNI-30 · Dice cómo reportar una falla de seguridad.**
- Por qué: si no hay canal privado, las fallas se publican en un issue abierto antes de arreglarse.
- Prueba sola: existe `SECURITY.md` (raíz, `.github/` o `docs/`) con un correo o enlace a «Report a vulnerability».
- Herramienta: propia.
- Base: Scorecard `Security-Policy`; Best Practices `vulnerability_report_process` (MUST). Lo tienen fd, bat, httpie, jq, lodash, zod, axios, Tokio, Odoo, ERPNext, Dolibarr, Akaunting, InvenTree, Invoice Ninja y Metabase.
- Estado: **Hoy**.

### G. CI y cadena de suministro

**UNI-31 · Hay CI que corre las pruebas en cada cambio.**
- Prueba sola: hay workflows (`.github/workflows`, `.gitlab-ci.yml`, `.circleci`, `.travis.yml`) y al menos uno corre el comando de pruebas en `push`/`pull_request`.
- Por qué: si las pruebas solo corren a mano, no corren.
- Herramienta: propia (lee YAML).
- Base: Scorecard `CI-Tests`; Best Practices `test_continuous_integration`.
- Estado: **Hoy**.

**UNI-32 · Los workflows no tienen patrones peligrosos.**
- Por qué: un workflow mal hecho deja que un desconocido, con un pull request, robe los secretos del repo.
- Prueba sola: `zizmor --format json .github/workflows` y `actionlint`; falta con hallazgos de severidad alta (p. ej. `pull_request_target` + checkout del código ajeno, `${{ github.event.* }}` dentro de `run:`).
- Herramienta: zizmor (MIT), actionlint (MIT).
- Base: Scorecard `Dangerous-Workflow` (crítico); requests, axios y Flask corren zizmor.
- Estado: **Hoy**.

**UNI-33 · Los workflows piden solo los permisos que necesitan.**
- Prueba sola: cada workflow declara `permissions:` en la raíz con lectura, y la escritura solo por trabajo.
- Por qué: si un paso es engañado, un token con todos los permisos puede reescribir el repo.
- Herramienta: zizmor (MIT).
- Base: Scorecard `Token-Permissions`; `dependency-audit.yml` de ERPNext declara `contents: read`.
- Estado: **Hoy**.

**UNI-34 · Acciones e imágenes fijadas por hash.**
- Prueba sola: en workflows, `uses:` con SHA de 40 caracteres; en Dockerfile, `FROM imagen@sha256:` o al menos con etiqueta de versión (no `latest`).
- Por qué: una etiqueta se puede mover a código malicioso; un hash no.
- Herramienta: zizmor, hadolint.
- Base: Scorecard `Pinned-Dependencies`; lodash y requests fijan acciones por SHA.
- Estado: **Hoy**.

**UNI-35 · No hay programas ya compilados guardados en el repo.**
- Prueba sola: busca `.exe`, `.dll`, `.so`, `.dylib`, `.jar`, `.class`, `.pyc`, binarios ELF/PE/Mach-O por su firma de bytes, excepto en carpetas de datos de prueba declaradas.
- Por qué: un binario no se puede revisar; puede traer cualquier cosa.
- Herramienta: propia (`file`/firma mágica).
- Base: Scorecard `Binary-Artifacts` (riesgo alto).
- Estado: **Hoy**.

**UNI-36 · El Dockerfile sigue buenas prácticas.**
- Prueba sola: `hadolint Dockerfile`; además: no corre como root (`USER` distinto de 0), sin `ADD http…`, sin claves en `ENV`/`ARG`.
- Por qué: un contenedor como root multiplica el daño de cualquier falla.
- Herramienta: hadolint (GPL-3.0, programa aparte).
- Base: frappe_docker tiene `.hadolint.yaml`.
- Estado: **Hoy**.

**UNI-37 · El análisis estático de seguridad no encuentra problemas graves.**
- Prueba sola: Semgrep CE con reglas abiertas por lenguaje (inyección SQL, `eval`, deserialización insegura, comandos del sistema con texto del usuario); además `bandit` (Python, Apache-2.0) y `gosec` (Go, Apache-2.0).
- Por qué: estos errores se encuentran solos, sin ejecutar nada.
- Herramienta: Semgrep CE (LGPL-2.1), bandit, gosec.
- Base: Best Practices `static_analysis` (MUST); Scorecard `SAST`; ERPNext (`semgrep/`), cli/cli y requests (CodeQL).
- Estado: **Hoy**.

**UNI-38 · Las advertencias del compilador y del revisor de estilo están prendidas y en cero.**
- Prueba sola: corre el revisor del lenguaje (Ruff, ESLint, `cargo clippy`, `go vet`, `phpstan`, `rubocop`) y cuenta advertencias; cumple si son 0 o no aumentan respecto de la versión anterior.
- Por qué: las advertencias son errores que aún no explotaron.
- Herramienta: las de cada lenguaje (Ruff y ESLint ya están en Puzel).
- Base: Best Practices `warnings`, `warnings_fixed` (MUST); Dolibarr corre `phpstan.yml` y `phan.yml`.
- Estado: **Hoy** para JS/Python; **Infra** para el resto.

### H. Versiones, publicaciones y lista de componentes

**UNI-39 · Tiene una versión única y es la misma en todas partes.**
- Prueba sola: la versión del manifiesto = última etiqueta de git (si hay) = lo que imprime `--version` (programas) o `__version__` (bibliotecas). Formato semver o calver.
- Por qué: si no se sabe qué versión se tiene, no se sabe si tiene la falla publicada.
- Herramienta: propia.
- Base: Best Practices `version_unique` (MUST), `version_semver`, `version_tags`.
- Estado: **Hoy** (la parte de `--version` necesita UNI-19).

**UNI-40 · Cada versión explica qué cambió, incluidas las fallas arregladas.**
- Prueba sola: existe `CHANGELOG.md`/`HISTORY.md`/`NEWS.md`/`ChangeLog` o Releases de GitHub con texto (no solo lista de commits); la última versión aparece ahí.
- Por qué: quien actualiza necesita saber si algo se rompe o si la actualización es urgente.
- Herramienta: propia + API de GitHub.
- Base: Best Practices `release_notes`, `release_notes_vulns` (MUST); bat exige tocar el CHANGELOG en cada PR (`require-changelog-for-PRs.yml`).
- Estado: **Hoy**.

**UNI-41 · Se puede sacar su lista de componentes (SBOM) completa.**
- Prueba sola: `syft dir:<carpeta> -o cyclonedx-json`; se verifica que cada componente tenga nombre, versión y `purl` (elementos mínimos NTIA) y que la cantidad de componentes coincida con el lockfile.
- Por qué: cuando se publica una falla nueva, el SBOM dice en un segundo si te afecta.
- Herramienta: Syft (Apache-2.0).
- Base: NTIA elementos mínimos; Scorecard `SBOM`.
- Estado: **Hoy**.

**UNI-42 · Las publicaciones vienen firmadas o con procedencia.**
- Prueba sola: (solo si publica) en las 5 últimas Releases hay `.sig`, `.asc`, `*.intoto.jsonl` o atestaciones; para npm/PyPI se consulta si el paquete tiene procedencia (attestations).
- Por qué: sin firma, alguien que robe la cuenta del autor puede publicar una versión maliciosa.
- Herramienta: API de GitHub, `npm audit signatures`, cosign (Apache-2.0).
- Base: Scorecard `Signed-Releases`; requests (`attestations: true`), axios (`--provenance`).
- Estado: **Hoy**.

### I. Salud del proyecto (sobre todo para elegir bases)

**UNI-43 · Está mantenido.**
- Prueba sola: no archivado y con commits en los últimos 90 días (lo que ya revisa el catálogo); se agregan issues respondidos.
- Por qué: un proyecto muerto no arregla sus fallas.
- Herramienta: API de GitHub.
- Base: Scorecard `Maintained`; Best Practices `maintained`.
- Estado: **Hoy** (ya existe en la revisión del catálogo).

**UNI-44 · Su puntaje Scorecard es razonable.**
- Prueba sola: se lee `https://api.securityscorecards.dev/projects/github.com/<dueño>/<repo>` (gratis, sin token); si no existe, se corre `scorecard --repo` local con un token de solo lectura. Se muestra el puntaje y los chequeos en 0.
- Por qué: resume en un número 20 señales que una persona no revisaría.
- Herramienta: Scorecard (Apache-2.0).
- Base: OpenSSF Scorecard; lodash e InvenTree lo publican.
- Estado: **Hoy**.

**UNI-45 · Tiene (o podría tener) la insignia OpenSSF Best Practices.**
- Prueba sola: se consulta la API de bestpractices.dev por la URL del repo; si no la tiene, Puzel calcula cuántos criterios MUST automáticos cumple (los de esta lista los cubren casi todos).
- Por qué: es la lista de mínimos más aceptada para proyectos abiertos.
- Herramienta: API de bestpractices.dev.
- Base: Best Practices Badge; Scorecard `CII-Best-Practices`.
- Estado: **Hoy**.

### J. Código limpio

Ya existe en Puzel (`packages/puzel/src/limpio/`, `data/limpio/reglas.json`, con Lizard, Ruff, jscpd y ESLint). Para
otros lenguajes, Lizard ya mide complejidad en C/C++/Java/C#/Go/Rust/PHP/Ruby/Swift/Kotlin y más, y jscpd detecta
duplicados en más de 150 formatos; falta sumar el revisor de estilo de cada lenguaje (UNI-38). No se repiten aquí.

**Total: 45 reglas** (26 **Hoy** o **Hoy parcial**, 19 **Infra**).

## 4. Qué infraestructura le falta a Puzel

| Pieza | Qué es | Esfuerzo aprox. |
|---|---|---|
| **Ficha de arranque** (plan §8.1) | Deducir instalar/construir/arrancar/probar/puerto desde `docker-compose.yml`, `package.json`, `pyproject.toml`, `manage.py`, `artisan`, `Cargo.toml`, `go.mod`, `pom.xml`/`build.gradle`, `CMakeLists.txt`, `platformio.ini`, `Makefile`, `Procfile`, `justfile`, `Taskfile.yml`; la persona confirma. | 4–6 días |
| **Herramientas por lenguaje** (plan §8.6) | uv/Python, PHP+Composer, Go, Rust, JDK+Maven, Ruby+Bundler bajados con versión fija a `~/.cache/puzel/herramientas` (la mecánica ya existe en `limpio/herramientas.ts`). Probablemente vía [mise](https://github.com/jdx/mise) (MIT, 37k★), que instala todos sin permisos de administrador. | 3–4 días |
| **Herramientas de revisión** | Bajar binarios de OSV-Scanner, gitleaks, syft, zizmor, actionlint, lychee, licensee (Ruby) o un sustituto en JS, hadolint, Semgrep CE. Con sha256 fijados. | 2 días |
| **Encierro para cualquier lenguaje** | Hoy el encierro de la app ve «su carpeta y Node». Hay que permitir el runtime elegido (Python, PHP…) y, para web, Docker o Podman sin red (las apps con compose). | 4–6 días (Docker es lo más delicado: no tocar recursos de otros proyectos) |
| **Mutación y estabilidad** | Envolver Stryker/mutmut/cargo-mutants/PIT/Infection con un tope de tiempo y de mutantes. | 3 días |
| **Informe** | Cada regla con resultado cumple/falta/no se pudo, como las 273. | 1–2 días |

Total aproximado: **3 a 4 semanas** de trabajo para tener todo el perfil.

## 5. Las 10 primeras que implementaría, en orden

1. **UNI-01 y UNI-02 (claves en código e historial)** — el daño es inmediato y en dinero; gitleaks es un binario solo, sin ficha.
2. **UNI-08 (fallas conocidas, OSV-Scanner)** — un binario, todos los lenguajes, salida JSON lista, no necesita arrancar nada.
3. **UNI-13 + UNI-15 (licencias propia y de paquetes)** — cierra la decisión pendiente del catálogo (copyleft/NOASSERTION se marcan, no se borran).
4. **UNI-06 (lockfile presente)** — trivial y explica muchas fallas de «no arranca».
5. **UNI-27 + UNI-30 (README y SECURITY.md)** — solo leer archivos; da puntos rápidos y visibles a la persona.
6. **UNI-32/33/34 (workflows seguros, con zizmor)** — un binario, cubre tres chequeos críticos/altos de Scorecard.
7. **UNI-44 (Scorecard por API)** — una llamada HTTP gratuita resume 20 chequeos para cualquier base de GitHub.
8. **UNI-22 (tiene pruebas)** — solo leer archivos; prepara UNI-23.
9. **UNI-17/18/19 (instala, compila, arranca)** — es la primera que necesita la ficha de arranque; hay que hacerla igual para todo lo demás.
10. **UNI-23 (las pruebas pasan)** — con la ficha y las herramientas por lenguaje ya está al alcance, y es la señal más fuerte de que la base sirve.

Las primeras 8 no necesitan arrancar la app: se pueden correr en todo el catálogo de «Apps ya hechas» de una vez.

## Lo que no encontré o queda por confirmar
- El texto exacto de los elementos mínimos de la NTIA está en el PDF del informe; la página web solo lo enlaza.
- La licencia de ScanCode aparece como NOASSERTION en la API de GitHub; hay que leer su archivo antes de distribuirla.
- El umbral de 60 % de mutantes detectados (UNI-25) es una propuesta, no sale de una norma.
