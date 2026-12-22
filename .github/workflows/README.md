# Flujos de GitHub Actions

Aquí están las revisiones automáticas de Puzel. Todas corren en Linux salvo las del programa de escritorio. El repo
es privado y el plan gratis trae 2.000 minutos al mes: un minuto de Windows cuenta como 2 y uno de Mac como 10.
GitHub cobra cada trabajo por separado y redondea hacia arriba: un trabajo de 10 segundos cuenta como 1 minuto.

Todas las acciones van fijadas por su huella (SHA) y Dependabot las pone al día cada lunes. Las dos herramientas que
se bajan sueltas (actionlint y OSV-Scanner) tienen la versión y la huella escritas en el flujo. Dependabot no las
actualiza: para subir de versión, cambia el número y la huella (la que publica cada versión en su página de GitHub).

## CI (`ci.yml`): el principal

**Cuándo corre:** en cada PR, en cada subida a `main` y a mano (botón «Run workflow»). Si subes algo nuevo a un PR,
la ejecución anterior de ese PR se cancela. En `main` no se cancela nada.

**Qué hace:** primero mira qué archivos cambiaron y prueba solo esas partes.

| Trabajo | Corre si cambió | Qué revisa | Minutos aprox. |
|---|---|---|---|
| Qué cambió (`detectar`) | siempre | compara con `main` (en un PR) o con lo que había antes (en una subida) | 1 |
| Guardias | siempre | ver abajo | 1 |
| Motor | `packages/puzel`, el registro, el exportador, `data/` | tipos y pruebas del motor (con navegador y encierro de verdad) | 9 a 12 |
| Pantalla e idiomas | `apps/studio`, el registro, `data/` | tipos, pruebas y armado de la pantalla | 5 a 6 |
| ... solo idiomas | solo `data/idiomas` | que español, inglés y chino tengan las mismas claves y variables | 2 |
| Escritorio, catálogo, exportador y registro | `apps/escritorio`, `packages/catalog`, `data/apps`, `packages/exporter`, `packages/registry` | tipos y pruebas de cada uno; el registro además se valida y revisa sus avisos de licencia | 2 a 3 |
| `todo-paso` | siempre | junta los resultados | 1 |

Si cambian `package.json`, `pnpm-lock.yaml`, `turbo.json`, `tsconfig*.json`, el propio `ci.yml` o los scripts de
`.github/scripts/`, se prueba todo. A mano también se prueba todo. Lo que decide qué parte corre está en
`.github/scripts/detectar.sh` (una lista de rutas fácil de leer y de cambiar).

**Gasto:** un PR que solo cambia documentación gasta unos 3 minutos. Uno que toca el motor, unos 12. Uno que toca
todo, unos 20.

**El único resultado que importa es `todo-paso`.** Pasa si todo lo que corrió pasó. Un trabajo que no corrió porque
su parte no cambió cuenta como bien. Uno que falló o se canceló cuenta como mal. «Qué cambió» y las guardias tienen
que pasar siempre. Por eso, en las reglas de la rama `main`, basta con exigir `todo-paso` y no hay que tocar las
reglas cada vez que se agrega o se cambia el nombre de un trabajo.

### Las guardias (dentro de CI)

Son baratas: no instalan nada y tardan segundos (`.github/scripts/guardias.sh`).

- **Tamaño:** un archivo nuevo de más de 500 KiB, o un binario (imagen, video, comprimido) de más de 500 KiB que se
  cambie, hace fallar la revisión. Todo lo que entra al repo se queda para siempre en la historia y todos lo bajan
  al clonar. Si un archivo de verdad tiene que ir, su ruta va en `.github/tamano-permitido.txt`. Un texto grande que
  ya existía (como `data/apps/index.json`) se puede cambiar sin anotarlo.
- **Claves a la vista:** busca en todo el repo cosas con forma de clave (GitHub, Anthropic, OpenAI, AWS, Google,
  Mercado Pago, Stripe, Slack, npm, Hugging Face, Resend, llaves privadas). Los patrones están en
  `.github/claves.txt`, un patrón por línea, sin comentarios ni líneas vacías (una línea vacía encontraría todo).
  Son los mismos que se revisan antes de cada actualización del repo.
- **Fechas y números fijos en español:** la pantalla (`apps/studio/src`) y el escritorio no pueden escribir
  `'es'` o `'es-CL'` a mano en `Intl`, `toLocaleString` o `localeCompare`: tienen que seguir el idioma elegido.
- **Instalador:** `install.sh` no puede tener errores de sintaxis.
- **Flujos (actionlint):** revisa que estos archivos `.yml` estén bien escritos y que sus órdenes de bash no tengan
  errores comunes (con shellcheck, que ya viene en la máquina de GitHub).

## OSV-Scanner (`osv.yml`): dependencias con fallas conocidas

**Cuándo corre:** los lunes, en cada PR que cambie `pnpm-lock.yaml` y a mano.

**Qué hace:** compara cada versión fijada en `pnpm-lock.yaml` con la base de fallas de seguridad conocidas de OSV.dev.
Una dependencia que estaba bien puede tener una falla publicada después: por eso corre cada semana aunque no cambie
nada. Si encuentra algo, la ejecución falla (GitHub te manda un correo) y la lista queda en el resumen de la
ejecución. No cambia nada solo.

Los resultados no van a la pestaña «Seguridad»: en un repo privado eso pide GitHub Advanced Security, que es de pago.

Para aceptar a sabiendas una falla que no te afecta, crea `osv-scanner.toml` en la raíz:

```toml
[[IgnoredVulns]]
id = "GHSA-xxxx-xxxx-xxxx"
ignoreUntil = 2027-03-01
reason = "Solo afecta al servidor de desarrollo, que Puzel no expone"
```

**Gasto:** 1 minuto por ejecución, unos 5 al mes.

## CodeQL (`codeql.yml`): errores de seguridad en el código propio

**Cuándo corre:** solo a mano.

**Qué hace:** el análisis de código de GitHub busca errores de seguridad en el JavaScript y TypeScript propio:
inyecciones, rutas sin validar, datos que se filtran. No revisa los componentes copiados de otros
(`packages/registry/items`).

**Por qué solo a mano y por qué hoy no hace nada:** en un repo privado CodeQL necesita GitHub Advanced Security
(hoy se llama GitHub Code Security), que se paga aparte y solo existe para cuentas de equipo o empresa, no para
el plan gratis. Usarlo en código privado sin esa licencia no está permitido. Mientras el repo sea privado,
el flujo termina en segundos y lo explica en el resumen. Si el repo pasa a ser público, CodeQL es gratis: basta
con agregar un horario en `on:` (por ejemplo `schedule: [{ cron: '0 10 * * 1' }]`) y los hallazgos aparecen en la
pestaña «Seguridad».

**Gasto:** hoy 1 minuto. Con el repo público, unos 10 a 15 minutos (gratis en repos públicos).

## Instalar desde cero (`instalar.yml`)

**Cuándo corre:** solo a mano. **Qué hace:** instala Puzel como lo haría una persona, en Linux y en Mac, crea un
proyecto y lo compila. **Gasto:** unos 5 minutos de Linux y unos 10 de Mac (que cuentan como 100).

## Escritorio (`escritorio.yml`)

**Cuándo corre:** a mano, o al subir una etiqueta de versión (`v*`). **Qué hace:** arma y prueba el programa de
escritorio en Linux, Windows y Mac, y con una etiqueta deja un borrador de versión con los instaladores firmados.
**Gasto:** el más caro, sobre todo por Mac. Ver los comentarios al comienzo del archivo.

## Revisión semanal del catálogo (`catalogo-semanal.yml`)

**Cuándo corre:** los lunes a las 06:23 UTC y a mano. **Qué hace:** pregunta a GitHub si cada app del catálogo sigue
viva (borrada o privada, archivada, licencia cambiada, dueño o nombre cambiado). **No borra nada:** deja las marcas en un
archivo descargable `revision-semanal` (30 días) y un resumen. Si cambian más del 3 % de golpe, no propone nada y queda
en rojo: eso es una falla de GitHub, no borrados reales. El archivo se lleva al repo privado de origen
(`gh run download -R jtvvtj/puzel -n revision-semanal`) y entra con la siguiente actualización. **Gasto:** unos 10 minutos.

## Prueba de actualización (`actualizacion.yml`)

**Cuándo corre:** sola cuando «Escritorio» termina bien con una etiqueta `v*`, y a mano. **Qué hace:** instala la versión
anterior publicada, deja datos de prueba (idioma, tema, una app con una nota), pone la nueva encima y revisa que todo
siga ahí, en Linux, Windows y Mac. Si todavía no hay una versión anterior publicada, se omite con un aviso. Mira que haya
pasado antes de publicar el borrador de la versión. **Gasto:** unos 125 minutos de la cuota por versión.
