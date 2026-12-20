# Perfil «bibliotecas y paquetes»

> Perfil de Puzel para código que **otros programas usan** (un paquete de npm, PyPI, crates.io, Packagist, Go, Maven):
> un validador de RUT, un cliente para la API de una empresa, una librería de cálculo de impuestos. Investigado el
> 2026-12-20; estrellas según la API de GitHub ese día. Se suma a las [reglas universales](universales.md).

## 1. Para qué sirve en la vida real

- **Una empresa que reparte su lógica en paquetes**: el cálculo de impuestos o de comisiones en una biblioteca que
  usan la web, el ERP y los agentes de IA. Si una versión nueva cambia algo sin avisar, se rompen los tres a la vez.
- **Alguien que publica su primera biblioteca**: lo difícil no es el código, es **la promesa**: qué se puede usar, qué
  significa cada número de versión, qué cambió y cómo actualizar.
- **Quien elige una dependencia** (o una base): este perfil dice si la biblioteca cuida a quienes la usan.

La regla de oro de una biblioteca: **una versión «menor» o «parche» nunca rompe a nadie**. Hoy hay herramientas que lo
comprueban solas, comparando la versión nueva con la anterior.

## 2. Cómo lo hacen los repositorios grandes y qué dicen las normas

### Normas

| Norma | Qué dice | Enlace |
|---|---|---|
| **Semantic Versioning 2.0** | MAYOR.MENOR.PARCHE: cambio incompatible → mayor; función nueva compatible → menor; arreglo → parche. Exige declarar una **API pública**. En 0.y.z todo puede cambiar. | [semver.org](https://semver.org/) |
| **Cargo SemVer Compatibility** | Lista detallada de qué es incompatible en Rust (quitar un elemento público, agregar un campo público a un struct sin `#[non_exhaustive]`, subir la versión mínima de Rust…). | [doc.rust-lang.org](https://doc.rust-lang.org/cargo/reference/semver.html) |
| **Rust API Guidelines** | Lista de verificación de diseño de APIs (nombres, documentación con ejemplos, tipos que implementan rasgos comunes, compatibilidad futura). | [rust-lang.github.io/api-guidelines](https://rust-lang.github.io/api-guidelines/) |
| **Go: versiones de módulos y compatibilidad** | v2+ cambia la ruta de importación (`/v2`); guía de cómo agregar sin romper. | [go.dev/doc/modules/version-numbers](https://go.dev/doc/modules/version-numbers), [go.dev/blog/module-compatibility](https://go.dev/blog/module-compatibility) |
| **PEP 440 / Version specifiers** | Formato de versiones de Python. | [packaging.python.org](https://packaging.python.org/en/latest/specifications/version-specifiers/) |
| **PEP 561 / Typing spec «Distributing type information»** | Una biblioteca Python con tipos debe incluir `py.typed`. | [typing.python.org](https://typing.python.org/en/latest/spec/distributing.html) |
| **Keep a Changelog** | Registro por versión con «Added / Changed / Deprecated / Removed / Fixed / Security». | [keepachangelog.com](https://keepachangelog.com/) |
| **Reproducible Builds** | Construir dos veces da los mismos bytes; `SOURCE_DATE_EPOCH`. | [reproducible-builds.org](https://reproducible-builds.org/) |
| **SLSA** y procedencia en registros | Procedencia firmada de cómo se construyó: npm `--provenance`, PyPI «Trusted Publishers» y atestaciones. | [slsa.dev](https://slsa.dev/), [npm](https://docs.npmjs.com/generating-provenance-statements), [PyPI](https://docs.pypi.org/trusted-publishers/) |

### Repositorios de referencia

| Repo | ★ | Licencia | Lenguaje | Prácticas concretas verificadas |
|---|---|---|---|---|
| [psf/requests](https://github.com/psf/requests) | 55k | Apache-2.0 | Python | Pruebas en **8 versiones de Python × 3 sistemas** (incluye 3.14t sin GIL, 3.15-dev y PyPy); `typecheck.yml` con **pyright** sobre `src/requests/`; construye con `python -m build` fijado (`build==1.4.0`) y publica con `pypa/gh-action-pypi-publish` fijado por SHA, `id-token: write` y `attestations: true`; `HISTORY.md`; `requires-python = ">=3.10"` declarado. |
| [axios/axios](https://github.com/axios/axios) | 110k | MIT | JS/TS | `verify-build-reproducibility.yml` (dos construcciones desde cero y `diff`); `npm … publish --provenance`; `lockfile-lint.yml`; `bundle-size.yml`; tipos propios (`index.d.ts`, `index.d.cts`) y `exports` con condición `types`; `sideEffects: false`; `MIGRATION_GUIDE.md`, `CHANGELOG.md`, `THREATMODEL.md`. |
| [lodash/lodash](https://github.com/lodash/lodash) | 61k | MIT (GitHub dice NOASSERTION) | JS | `threat-model.md` («Lodash treats all input data as untrusted… prototype pollution… would indicate a security vulnerability»); `scorecards.yml` publicando resultados; `codeql.yml`; pruebas en Node, Bun y navegador (`ci-node.yml`, `ci-bun.yml`, `browser-testing.yml`); `ci-dist-sync.yml` (lo publicado coincide con el código). |
| [serde-rs/serde](https://github.com/serde-rs/serde) | 11k | Apache-2.0/MIT | Rust | CI con **versión mínima de Rust** (`msrv`, `rust-version = "1.71"` en `Cargo.toml`), **versiones mínimas de dependencias** (`cargo generate-lockfile -Z minimal-versions`), **Miri** (detecta comportamiento indefinido), `clippy`, construcción de la documentación como en docs.rs (`cargo docs-rs`), revisión de dependencias desactualizadas (`outdated`). |
| [colinhacks/zod](https://github.com/colinhacks/zod) | 45k | MIT | TS | Pruebas de **tipos** además de las normales (`typecheck` en vitest y `test:compile`); `check:semver`, `check:circular` (madge), `check:lockstep` diario (que `zod` y `@zod/mini` publicados en npm vayan a la par); `install --frozen-lockfile`; carpeta `rfcs/` para cambios grandes; `iso-4217.yml`. |
| [tokio-rs/tokio](https://github.com/tokio-rs/tokio) | 34k | MIT | Rust | `cargo-deny` (`audit.yml`, `deny.toml`); **cargo-hack** para probar cada combinación de *features*; `minrust`; **Miri** y **valgrind**; **loom** (`loom.yml`) para probar concurrencia en todos los órdenes posibles; `stress-test.yml`; `docs` en CI. |
| [date-fns/date-fns](https://github.com/date-fns/date-fns) | 37k | MIT | TS | Pruebas en Node y **navegador** (`node_tests.yaml`, `browser_tests.yaml`), **pruebas con zonas horarias** (`tz_tests.yaml`), `smoke_tests.yaml` (prueba del paquete construido), `coverage.yaml`; carpeta **`codemods/`** para ayudar a migrar entre versiones mayores. |
| [pallets/flask](https://github.com/pallets/flask) | 74k | BSD-3 | Python | Publica con `SOURCE_DATE_EPOCH` fijado al último commit (construcción reproducible) e `id-token: write`; `zizmor.yaml`; `pre-commit.yaml`. |

**Lo que se repite**: probar **en todas las versiones** del lenguaje que dicen soportar (y la mínima); **tipos
comprobados** en CI; **publicación automática desde CI con procedencia**; registro de cambios; herramientas para
**detectar cambios incompatibles** y para **ayudar a migrar** (codemods, guías).

### Herramientas que detectan cambios incompatibles y paquetes mal armados

| Herramienta | ★ | Licencia | Lenguaje | Qué hace |
|---|---|---|---|---|
| [cargo-semver-checks](https://github.com/obi1kenobi/cargo-semver-checks) | 1,7k | Apache-2.0 (y MIT) | Rust | «Scan your Rust crate for semver violations»: compara con la versión publicada. |
| [API Extractor](https://api-extractor.com/) (en [microsoft/rushstack](https://github.com/microsoft/rushstack), 6,5k★) | — | MIT (GitHub dice NOASSERTION) | TS | Genera un informe `.api.md` de la API pública; si cambia, el CI lo muestra. |
| [griffe](https://github.com/mkdocstrings/griffe) | 0,7k | ISC | Python | `griffe check` compara la API de dos versiones ([guía](https://mkdocstrings.github.io/griffe/guide/users/checking/)). |
| [gorelease / apidiff](https://pkg.go.dev/golang.org/x/exp/cmd/gorelease) | — | BSD-3 | Go | Sugiere la próxima versión según los cambios de API. |
| [japicmp](https://github.com/siom79/japicmp) | 0,8k | Apache-2.0 | Java | Compara dos `.jar` (binario y fuente). |
| [publint](https://github.com/publint/publint) | 1,3k | MIT | npm | Errores de empaquetado (`exports`, `main`, archivos que faltan). |
| [Are The Types Wrong?](https://github.com/arethetypeswrong/arethetypeswrong.github.io) | 1,6k | MIT | npm/TS | Tipos que no corresponden al módulo (ESM/CJS, `node16`, `bundler`). |
| [twine](https://github.com/pypa/twine) `check` | 1,8k | Apache-2.0 | Python | Valida los metadatos del paquete antes de publicar. |
| [cargo-hack](https://github.com/taiki-e/cargo-hack) | 0,9k | Apache-2.0/MIT | Rust | Prueba combinaciones de *features* (lo usa Tokio). |
| [oasdiff](https://github.com/oasdiff/oasdiff) | 1,5k | Apache-2.0 | OpenAPI | Para clientes de API generados desde OpenAPI. |
| [changesets](https://github.com/changesets/changesets) / [release-please](https://github.com/googleapis/release-please) / [git-cliff](https://github.com/orhun/git-cliff) | 12,6k / 7,9k / 12,5k | MIT / Apache-2.0 / Apache-2.0 | — | Versiones y CHANGELOG a partir de los cambios. |

## 3. Las reglas

**Cómo se prueban:** casi todo se mide **sin encender nada**: leyendo el código, construyendo el paquete en una carpeta
encerrada y comparándolo con la **versión anterior publicada** (que se baja del registro, gratis). Para «usarla como lo
haría otro», Puzel crea un **proyecto consumidor** temporal que instala el paquete construido (no la carpeta del
código) y lo importa.
`Estado`: **Hoy** = leer archivos o herramientas JS/Python que Puzel ya sabe bajar. **Infra** = herramientas de otros
lenguajes, el proyecto consumidor o varias versiones del lenguaje.

### A. API pública y documentación

**BIB-01 · Está claro qué es público y qué es interno.**
- Por qué: si todo es público, cualquier cambio rompe a alguien; semver exige declarar la API pública.
- Prueba sola: JS/TS: hay campo `exports` en `package.json` (no se puede importar cualquier archivo interno). Python: `__all__` o nombres internos con `_`. Rust: `pub` solo en lo necesario (`cargo-semver-checks` lista lo público). Go: paquetes `internal/`. Java: módulos o paquetes `internal`/`impl`.
- Herramienta: propia; publint (MIT).
- Base: semver.org (regla 1); axios (`exports`); Go `internal/`.
- Estado: **Hoy** (JS/Python) / **Infra** (resto).

**BIB-02 · Cada función, clase o tipo público tiene documentación.**
- Prueba sola: se cuenta la fracción de elementos públicos con comentario de documentación (JSDoc/TSDoc, docstring, `///` en Rust, comentario Go antes de la declaración, Javadoc); cumple con ≥ 90 %.
- Por qué: una función sin explicar se usa mal.
- Herramienta: API Extractor (TS), griffe (Python), `#![warn(missing_docs)]`/`cargo doc` (Rust), `go vet`/revive (Go).
- Base: Best Practices `documentation_interface` (MUST); Rust API Guidelines (C-CRATE-DOC, C-EXAMPLE).
- Estado: **Hoy** (TS/Python) / **Infra** (resto).

**BIB-03 · Los ejemplos de la documentación se ejecutan y funcionan.**
- Prueba sola: Rust `cargo test --doc`; Python `python -m doctest` o `pytest --doctest-modules`; JS: se extraen los bloques de código del README y se ejecutan en el proyecto consumidor.
- Por qué: un ejemplo que no compila es la primera frustración.
- Herramienta: las del lenguaje.
- Base: serde y Tokio corren las pruebas de documentación (`miri-doc` en Tokio); lodash tiene `.markdown-doctest-setup.js`.
- Estado: **Hoy** (Python/JS) / **Infra** (Rust/Go).

**BIB-04 · El README muestra cómo instalarla y un ejemplo mínimo.**
- Prueba sola: el README tiene el comando de instalación del registro correcto (`npm i x`, `pip install x`, `cargo add x`, `go get`, `composer require`) con el **nombre real** publicado, y un bloque de uso que la importa.
- Por qué: si el nombre del README no es el del registro, la gente instala otro paquete (o uno malicioso con nombre parecido).
- Herramienta: propia.
- Base: Best Practices `documentation_basics`.
- Estado: **Hoy**.

**BIB-05 · La documentación de referencia se genera sin errores.**
- Prueba sola: `cargo doc` / `cargo docs-rs`, `typedoc`, `sphinx -W`, `mkdocs build --strict`, `go doc`; sin advertencias de enlaces rotos.
- Por qué: documentación que no se genera queda vieja.
- Herramienta: las del lenguaje.
- Base: serde (`cargo docs-rs` en CI), Tokio (`docs`).
- Estado: **Infra**.

### B. Tipos

**BIB-06 · Trae tipos (TypeScript o Python).**
- Prueba sola: npm: el paquete construido incluye `.d.ts` y `types`/`exports.types` apuntan a ellos (o hay `@types/x` mantenido). Python: incluye `py.typed` (PEP 561) si tiene anotaciones.
- Por qué: sin tipos, el editor y la IA adivinan cómo se usa.
- Herramienta: publint (MIT); propia.
- Base: PEP 561; axios (`index.d.ts`, `index.d.cts`).
- Estado: **Hoy**.

**BIB-07 · Los tipos corresponden al módulo de verdad.**
- Prueba sola: `attw --pack .` (Are The Types Wrong?) sin problemas en `node16` (CJS y ESM) y `bundler`.
- Por qué: tipos de ESM servidos para CJS hacen que compile pero falle al ejecutar.
- Herramienta: arethetypeswrong (MIT).
- Base: práctica de axios (tipos `.d.ts` y `.d.cts` separados).
- Estado: **Hoy**.

**BIB-08 · Los tipos pasan el revisor de tipos en modo estricto.**
- Prueba sola: `tsc --noEmit --strict`; Python: `pyright` o `mypy --strict` sobre el paquete (no sobre las pruebas).
- Por qué: tipos que «mienten» trasladan los errores a quien la usa.
- Herramienta: TypeScript (Apache-2.0), pyright (MIT), mypy (MIT).
- Base: requests (`typecheck.yml` con pyright).
- Estado: **Hoy**.

**BIB-09 · Hay pruebas de los tipos.**
- Prueba sola: (TS/Python con tipos) existen pruebas de tipos: `expectTypeOf`/`vitest typecheck`, `tsd`, `// @ts-expect-error` en pruebas, `assert_type` en Python.
- Por qué: un cambio en un tipo genérico puede romper a todos sin que ninguna prueba normal falle.
- Herramienta: lectura de código.
- Base: zod (`typecheck` en vitest y `test:compile`).
- Estado: **Hoy**.

### C. Versiones y cambios incompatibles

**BIB-10 · Usa versiones semánticas.**
- Prueba sola: la versión del manifiesto y las etiquetas siguen `MAYOR.MENOR.PARCHE` (o PEP 440 en Python); las etiquetas están en orden creciente.
- Por qué: los gestores de paquetes deciden qué actualizar automáticamente según este número (`^1.2.0`).
- Herramienta: propia.
- Base: semver.org; Best Practices `version_semver`.
- Estado: **Hoy**.

**BIB-11 · Ningún cambio incompatible en una versión menor o parche.**
- Prueba sola: se baja la última versión publicada y se compara la API con la nueva: Rust `cargo semver-checks`; TS: informe de API Extractor de ambas versiones; Python `griffe check`; Go `gorelease`/`apidiff`; Java `japicmp`. Si hay cambios incompatibles y la versión no sube la MAYOR (o no está en 0.x), falta.
- Por qué: es **la** regla de las bibliotecas: un `npm update` no puede romper un programa.
- Herramienta: cargo-semver-checks (Apache-2.0/MIT), API Extractor (MIT), griffe (ISC), gorelease (BSD-3), japicmp (Apache-2.0).
- Base: semver.org; Cargo SemVer Compatibility; Go module compatibility; zod `check:semver`.
- Estado: **Hoy** (TS con API Extractor, Python con griffe) / **Infra** (Rust, Go, Java).

**BIB-12 · Antes de quitar algo, se avisa con una versión de «obsoleto».**
- Prueba sola: si BIB-11 detecta algo quitado en una versión mayor, en la versión anterior ese elemento estaba marcado (`@deprecated`, `#[deprecated]`, `warnings.warn(DeprecationWarning)`, `// Deprecated:` en Go, `@Deprecated` en Java).
- Por qué: da tiempo a quien la usa para adaptarse.
- Herramienta: la de BIB-11 + lectura de código.
- Base: semver.org (FAQ «How should I handle deprecating functionality?»); Keep a Changelog («Deprecated»).
- Estado: **Hoy** (TS/Python) / **Infra** (resto).

**BIB-13 · Las versiones mayores traen guía de migración.**
- Prueba sola: si la última versión es mayor, existe un `MIGRATION*.md`, `UPGRADING.md`, sección «Breaking changes» en el CHANGELOG o codemods.
- Por qué: sin guía, la gente se queda en la versión vieja (y con sus fallas).
- Herramienta: propia.
- Base: axios (`MIGRATION_GUIDE.md`), date-fns (`codemods/`).
- Estado: **Hoy**.

**BIB-14 · Cambiar la versión mínima del lenguaje se trata como cambio importante.**
- Prueba sola: si `rust-version`, `requires-python`, `engines.node`, `go` en `go.mod` o `php` en `composer.json` sube respecto de la versión anterior, la versión del paquete sube al menos la MENOR y el CHANGELOG lo dice.
- Por qué: quien está en Python 3.9 recibe de pronto un paquete que no funciona.
- Herramienta: propia (compara manifiestos).
- Base: Cargo SemVer Compatibility (subir MSRV); serde (`rust-version` declarado).
- Estado: **Hoy**.

**BIB-15 · Declara la versión mínima del lenguaje y funciona en ella.**
- Prueba sola: existe `rust-version`/`requires-python`/`engines`/`go`/`php`; se corren las pruebas con **esa** versión y con la última.
- Por qué: declarar 3.8 y usar algo de 3.12 rompe a los de 3.8.
- Herramienta: uv (Apache-2.0) / mise (MIT) para tener varias versiones.
- Base: serde y fd (`msrv`), Tokio (`minrust`), requests (8 versiones).
- Estado: **Infra**.

**BIB-16 · Funciona con las versiones mínimas de sus dependencias.**
- Prueba sola: Rust `cargo generate-lockfile -Z minimal-versions` + pruebas; Python `uv pip install --resolution lowest-direct`; npm: instalar el mínimo de cada rango.
- Por qué: si dice `>=2.0` pero usa algo de 2.5, quien tenga 2.1 se rompe.
- Herramienta: cargo (nightly), uv.
- Base: serde (`minimal`).
- Estado: **Infra**.

### D. Registro de cambios

**BIB-17 · Hay CHANGELOG y nombra cada versión publicada.**
- Prueba sola: existe `CHANGELOG.md`/`HISTORY.md`/`NEWS.md` (o Releases con texto); cada versión publicada en el registro aparece (se compara con la lista de versiones de npm/PyPI/crates.io).
- Por qué: quien actualiza necesita saber qué cambió.
- Herramienta: propia + API del registro.
- Base: Best Practices `release_notes` (MUST); requests (`HISTORY.md`), axios, bat (CHANGELOG obligatorio en cada PR).
- Estado: **Hoy**.

**BIB-18 · El CHANGELOG marca lo incompatible y lo de seguridad.**
- Prueba sola: en versiones mayores aparece una sección o palabra de cambio incompatible («Breaking», «Removed», «BREAKING CHANGE»); si OSV tiene un aviso arreglado en una versión, el CHANGELOG de esa versión lo menciona («Security», el CVE/GHSA).
- Por qué: los arreglos de seguridad tienen que ser fáciles de ver para actualizar rápido.
- Herramienta: propia + OSV (API gratuita).
- Base: Best Practices `release_notes_vulns` (MUST); Keep a Changelog.
- Estado: **Hoy**.

### E. Pruebas

**BIB-19 · Las pruebas cubren la API pública.**
- Prueba sola: con la lista de elementos públicos (BIB-01) se busca cuáles se usan en las pruebas; cumple si ≥ 80 % aparece; además cobertura de líneas si la herramienta existe (`coverage.py`, `c8`, `cargo llvm-cov`, `go test -cover`).
- Por qué: lo público es lo que otros usan; si no está probado, se rompe sin saberlo.
- Herramienta: las de cobertura de cada lenguaje.
- Base: Best Practices `test_most`; date-fns y httpie con `coverage` en CI.
- Estado: **Hoy** (JS/Python) / **Infra** (resto).

**BIB-20 · Se prueba el paquete construido, no solo la carpeta del código.**
- Prueba sola: Puzel construye el paquete (`npm pack`, `python -m build`, `cargo package`), lo instala en un proyecto consumidor vacío y lo importa y usa con un ejemplo del README.
- Por qué: es común publicar un paquete al que le faltan archivos (funciona en la carpeta, no en el registro).
- Herramienta: herramientas del lenguaje; publint.
- Base: date-fns (`smoke_tests.yaml`), lodash (`ci-dist-sync.yml`), httpie (prueba de paquetes instalados).
- Estado: **Infra** (proyecto consumidor).

**BIB-21 · Funciona en todos los entornos que promete.**
- Prueba sola: según lo declarado: Node y navegador (o Bun/Deno), Linux/Windows/macOS, CJS y ESM; se corre el ejemplo en cada uno disponible.
- Por qué: «funciona en Node» no implica «funciona en el navegador».
- Herramienta: Playwright para navegador; Node/Bun.
- Base: lodash (Node, Bun, navegador), date-fns (Node y navegador), requests (3 sistemas).
- Estado: **Infra**.

**BIB-22 · Cada combinación de opciones (features) compila y pasa.**
- Prueba sola: Rust `cargo hack check --each-feature`; Python *extras* (`pip install x[extra]`); npm *subpath exports* opcionales.
- Por qué: una opción rara que no compila sale publicada y rompe a quien la activa.
- Herramienta: cargo-hack (Apache-2.0/MIT).
- Base: Tokio (`test-integration-tests-per-feature` con cargo-hack).
- Estado: **Infra**.

**BIB-23 · Las pruebas detectan errores (mutación).**
- Prueba sola: como UNI-25, solo sobre el código público.
- Por qué: en una biblioteca, una prueba que no comprueba nada se paga en todos los programas que la usan.
- Herramienta: Stryker, mutmut, cargo-mutants, PIT, Infection.
- Base: Best Practices `test_most`.
- Estado: **Infra**.

**BIB-24 · El código con memoria manual o concurrencia se prueba con herramientas especiales.**
- Prueba sola: Rust con `unsafe` → `cargo miri test`; C/C++ → sanitizers (ASan/UBSan) o valgrind; código concurrente en Rust → `loom` si se usa; Go → `go test -race`.
- Por qué: estos errores no aparecen en pruebas normales y explotan en producción.
- Herramienta: Miri (Apache-2.0/MIT), valgrind (GPL-2.0, programa aparte), sanitizers de clang/gcc.
- Base: serde y Tokio (Miri), Tokio (valgrind, loom), jq (valgrind); Best Practices `dynamic_analysis_unsafe`.
- Estado: **Infra**.

**BIB-25 · Trata toda entrada como no confiable (sin contaminación de prototipos ni inyección).**
- Prueba sola: JS: se llaman las funciones públicas que mezclan o asignan objetos con `{"__proto__":{"x":1}}` y `constructor.prototype`; después `({}).x` debe seguir `undefined`. Python/otros: fuzzing corto de las funciones que reciben texto.
- Por qué: la contaminación de prototipos fue de las fallas más repetidas en bibliotecas de JS (lodash tuvo varias).
- Herramienta: arnés propio; fuzzers por lenguaje (Atheris, `cargo fuzz`, `go test -fuzz`, jazzer.js).
- Base: `threat-model.md` de lodash (nombra «prototype pollution» como vulnerabilidad); Scorecard `Fuzzing`.
- Estado: **Hoy** (JS, prototipos) / **Infra** (fuzzing).

### F. Empaquetado y publicación

**BIB-26 · El paquete trae solo lo necesario.**
- Prueba sola: se lista el contenido de lo construido (`npm pack --dry-run --json`, el `.whl`/`.tar.gz`, `cargo package --list`): no trae pruebas pesadas, `.env`, claves, carpetas `node_modules`, `.git`, archivos de más de 5 MB no justificados; **sí** trae LICENSE.
- Por qué: paquetes con claves dentro son una filtración pública; sin LICENSE, nadie puede usarlo legalmente.
- Herramienta: herramientas del lenguaje + gitleaks sobre el contenido.
- Base: UNI-01/UNI-13 aplicados al paquete; `MANIFEST.in` de requests y Flask.
- Estado: **Hoy** (npm/Python) / **Infra** (resto).

**BIB-27 · Los metadatos están completos y son válidos.**
- Prueba sola: npm: `publint`; Python: `twine check dist/*`; Rust: `cargo package` sin advertencias de `description`/`license`/`repository`; Composer: `composer validate --strict`. Deben estar: nombre, versión, licencia SPDX, repositorio, descripción.
- Por qué: sin repositorio declarado no se puede verificar la procedencia ni reportar fallas.
- Herramienta: publint (MIT), twine (Apache-2.0).
- Base: requests y axios (metadatos completos); UNI-14.
- Estado: **Hoy**.

**BIB-28 · Los `exports`, `main` y `bin` apuntan a archivos que existen.**
- Prueba sola: publint; además, en el proyecto consumidor se hace `require()` e `import` de cada entrada declarada.
- Por qué: un `exports` mal escrito hace que el paquete «no exista» para algunos.
- Herramienta: publint (MIT).
- Base: práctica de axios y zod (`exports` con condiciones).
- Estado: **Hoy**.

**BIB-29 · Declara si tiene efectos al importarse.**
- Prueba sola: npm: campo `sideEffects` presente; y si dice `false`, importar el módulo no escribe en globales (se compara `globalThis` antes y después). Python: importar no hace llamadas de red ni escribe archivos (se corre con red cortada y carpeta de solo lectura).
- Por qué: una biblioteca que al importarse toca la red o el disco sorprende y es un riesgo.
- Herramienta: arnés propio.
- Base: axios y zod (`sideEffects`).
- Estado: **Hoy**.

**BIB-30 · Las dependencias van en rangos, sin fijar exacto ni abiertas al infinito.**
- Prueba sola: en el manifiesto de una **biblioteca**, las dependencias de ejecución usan rangos compatibles (`^1.2`, `>=1.2,<2`, `1.2` en Cargo) y no `*`, `latest` ni `==1.2.3` exacto; las de desarrollo pueden fijarse. (Distinto de las apps, que fijan todo con lockfile: UNI-06.)
- Por qué: fijar exacto obliga a duplicar paquetes en quien la usa; sin límite, una versión mayor futura la rompe.
- Herramienta: propia.
- Base: Cargo SemVer (rangos por defecto); requests (`charset_normalizer>=2,<4`, `urllib3>=1.26,<3` en su `pyproject.toml`).
- Estado: **Hoy**.

**BIB-31 · Pocas dependencias, y ninguna innecesaria.**
- Prueba sola: se listan las dependencias de ejecución; se marcan las no usadas en el código (`knip`, `depcheck`, `cargo machete`, `deptry`) y las que duplican la biblioteca estándar (p. ej. `left-pad`).
- Por qué: cada dependencia es una puerta más para un ataque de cadena de suministro.
- Herramienta: knip (ISC), deptry (MIT), cargo-machete (MIT).
- Base: Twenty corre `ci-knip.yaml`; Scorecard `Vulnerabilities`.
- Estado: **Hoy** (JS/Python) / **Infra** (resto).

**BIB-32 · El tamaño no crece sin aviso.**
- Prueba sola: se compara el tamaño del paquete (y del módulo empaquetado minificado en JS) con la versión anterior; aviso si crece > 20 %.
- Por qué: un tamaño que se duplica suele ser un archivo de más o una dependencia pesada nueva.
- Herramienta: propia (`npm pack --json` da `size`).
- Base: axios (`bundle-size.yml`).
- Estado: **Hoy**.

**BIB-33 · Construir dos veces da el mismo paquete.**
- Prueba sola: dos construcciones limpias con `SOURCE_DATE_EPOCH` fijado; mismos sha256 (como UNI-21).
- Por qué: permite verificar que lo publicado viene de ese código.
- Herramienta: diffoscope (GPL-3.0+, programa aparte).
- Base: axios (`verify-build-reproducibility.yml`), Flask (`SOURCE_DATE_EPOCH`).
- Estado: **Infra**.

**BIB-34 · Se publica desde CI, con procedencia.**
- Prueba sola: hay un workflow de publicación con `id-token: write` y `npm publish --provenance` / `pypa/gh-action-pypi-publish` (Trusted Publishing) / `cargo publish` desde CI; las versiones publicadas tienen atestación (se consulta el registro).
- Por qué: si se publica desde el computador del autor, robarle la cuenta basta para publicar malware.
- Herramienta: API de npm/PyPI; `npm audit signatures`.
- Base: requests (`attestations: true`), axios (`--provenance`), Flask (`id-token: write`); Scorecard `Signed-Releases`, `Packaging`.
- Estado: **Hoy**.

**BIB-35 · Lo publicado coincide con el código etiquetado.**
- Prueba sola: se baja la versión publicada y se compara con lo construido desde la etiqueta de git de esa versión (ignorando archivos generados conocidos); falta si hay archivos de código distintos o adicionales.
- Por qué: es como se detectaron ataques en que el paquete publicado tenía código que no estaba en GitHub.
- Herramienta: propia + diffoscope.
- Base: lodash (`ci-dist-sync.yml`); SLSA.
- Estado: **Hoy** (npm/PyPI, comparación de archivos) / **Infra** (comparación exacta de bytes).

**BIB-36 · No ejecuta código al instalarse.**
- Prueba sola: npm: no hay `preinstall`/`install`/`postinstall` en `package.json` (o se justifican, p. ej. binarios nativos); Python: el paquete es wheel o usa `pyproject.toml` declarativo sin lógica de red en `setup.py`.
- Por qué: los scripts de instalación son el camino preferido de los paquetes maliciosos.
- Herramienta: propia.
- Base: axios instala con `npm ci --ignore-scripts` en su verificación; práctica recomendada por npm.
- Estado: **Hoy**.

**BIB-37 · Dice qué versiones mantiene y cómo reportar fallas.**
- Prueba sola: `SECURITY.md` con versiones soportadas (tabla «Supported Versions») y contacto privado.
- Por qué: quien usa la 2.x necesita saber si va a recibir arreglos.
- Herramienta: propia.
- Base: Scorecard `Security-Policy`; zod, axios, lodash, Tokio, date-fns tienen `SECURITY.md`.
- Estado: **Hoy**.

**Total: 37 reglas** (≈25 **Hoy** al menos para JS/Python; el resto **Infra**).

## 4. Qué infraestructura le falta a Puzel

| Pieza | Qué es | Esfuerzo |
|---|---|---|
| **Bajar la versión anterior del registro** | Para npm, PyPI, crates.io, Go proxy, Maven Central, Packagist (todas APIs públicas y gratis), a una carpeta de caché. | 2 días |
| **Proyecto consumidor** | Carpeta temporal que instala el paquete construido (no el código) y corre ejemplos en CJS/ESM o en un venv limpio. | 2–3 días |
| **Comparadores de API** | API Extractor y griffe primero (JS/Python, ya están en el alcance de Puzel); después cargo-semver-checks, gorelease, japicmp con las herramientas por lenguaje. | 3–5 días |
| **Varias versiones del lenguaje** | uv (Python) y mise (Node/Go/Rust…) para la mínima declarada y la última. | 2–3 días |
| **Herramientas de memoria y concurrencia** | Miri, sanitizers, `-race`; solo cuando el código los necesita. | 1 semana (opcional) |

Total: **~2,5 semanas** para JS y Python; **+1,5 semanas** para Rust, Go y Java.

## 5. Las 10 primeras que implementaría, en orden

1. **BIB-11 (sin cambios incompatibles en versiones menores)** — es la regla central de las bibliotecas y hay herramientas maduras; empezar por TS (API Extractor) y Python (griffe).
2. **BIB-36 (no ejecuta código al instalarse)** — estática, trivial y de alto impacto en seguridad.
3. **BIB-26 (el paquete trae solo lo necesario, con LICENSE y sin claves)** — `npm pack --dry-run` y listar el wheel; detecta filtraciones reales.
4. **BIB-28 + BIB-27 (entradas y metadatos válidos, con publint/twine)** — dos herramientas, cero configuración.
5. **BIB-07 (tipos correctos, attw)** — muy común que falle en paquetes hechos con IA (ESM/CJS mezclado).
6. **BIB-20 (prueba del paquete construido)** — detecta el «funciona en mi carpeta»; base para BIB-21.
7. **BIB-17 + BIB-18 (CHANGELOG con todas las versiones y lo de seguridad)** — leer archivos y la API del registro.
8. **BIB-14 (subir la versión mínima del lenguaje = cambio importante)** — compara dos manifiestos; error frecuente.
9. **BIB-34 (publicar desde CI con procedencia)** — lectura de workflows y de la API del registro.
10. **BIB-25 (contaminación de prototipos en JS)** — prueba concreta, barata, y es la familia de fallas más repetida en bibliotecas JS.

## Lo que no encontré o queda por confirmar
- La licencia de rushstack (API Extractor) y de lodash aparecen como NOASSERTION en la API de GitHub; son MIT según sus archivos conocidos, **por confirmar**.
- No verifiqué el porcentaje de cobertura de ninguna de las bibliotecas de referencia; los umbrales (90 % documentación, 80 % API probada, 20 % de crecimiento) son propuestas de Puzel.
