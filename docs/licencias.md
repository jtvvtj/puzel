# Licencias

> Guía práctica, no asesoría legal. Ante la duda, manda el texto original de cada `items/<library>/LICENSE`.

## Tipos (`licenseKind`)

| Tipo | Licencias típicas | ¿Se vendoriza? | ¿Export público desde el canvas? |
| --- | --- | --- | --- |
| `permissive` | MIT, ISC, Apache-2.0, BSD | Sí, con su LICENSE | Sí; el proyecto exportado incluye `THIRD_PARTY_NOTICES.md` |
| `attribution` | CC BY 4.0 y similares | Sí, con crédito | Sí, manteniendo el crédito visible |
| `restricted` | MIT + Commons Clause, licencias propias («no redistribuir») | No: el repo lleva solo sus fichas (`distribution: download`) y cada usuario baja el código desde el autor | Uso dentro de la app del usuario, sí; redistribuir su código, no: el canvas advierte y Puzel lo anota en `CREDITS.md` |

Nunca se vendoriza contenido Pro/pago ni repos **sin licencia** (sin licencia = todos los derechos reservados). Esas
fuentes aparecen solo como link en `/resources`, marcadas como excluidas.

## Reglas del repo

- Cada librería tiene `items/<library>/LICENSE` con el texto original (lo exige `validate`).
- Cada `item.json` declara `source.license` y `source.licenseKind`; si difiere de la librería, se lista aparte en
  `THIRD_PARTY_NOTICES.md`.
- El Studio muestra un badge de licencia en cada tarjeta y en la ficha (`LicenseBadge`), y el filtro «Licencia» del libro.
- El código de las librerías `restricted` no va en el repo público, ni en sus archivos ni en su historial: solo sus fichas.

## Librerías descargables (`distribution: download`)

Para las librerías `restricted` (React Bits, Animate UI, Aceternity) la diferencia clave es **usar** contra
**redistribuir**: sus licencias permiten usarlas dentro de una app, un sitio o un producto, pero no republicar su
código como colección. Por eso:

- El repo lleva solo la **ficha** de cada pieza: `item.json` con descripción propia, props, categorías y enlace. Sin
  código. `validate` la acepta como `remote` y el libro la oculta hasta descargarla.
- Cada usuario la descarga en su máquina desde la **fuente oficial del autor**: `pnpm registry:fetch <librería>` o el
  botón «Descargar librería» del Studio (libro y Recursos), que además genera las miniaturas localmente.
- La versión queda fijada: la primera descarga graba el sha256 de cada respuesta en `items/<librería>/fetch-lock.json`
  y las siguientes avisan si el autor la cambió.
- Puzel no las agrega con `add` hasta que estén descargadas, y al agregarlas escribe la cabecera `Origen:` en cada
  archivo y su entrada en `CREDITS.md` del proyecto, con el aviso de que se pueden usar pero no redistribuir.
- Nada Pro ni de pago, nunca.

## Íconos y textos de VS Code (pantalla «Control de código fuente»)

- Íconos: **@vscode/codicons** 0.0.36 (© Microsoft Corporation), licencia **CC BY 4.0**
  (<https://github.com/microsoft/vscode-codicons>). Crédito: «Codicons de Microsoft, CC BY 4.0».
- Medidas, colores y comportamiento copiados de **Code - OSS** (<https://github.com/microsoft/vscode>, MIT) y textos de
  sus paquetes de idioma (**vscode-loc**, <https://github.com/microsoft/vscode-loc>, MIT).

## Guía de AWS (botón «Revisar con las reglas de AWS»)

- Skill **aws-well-architected-review** de [aws/agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws)
  (© Amazon.com, Inc. o sus filiales), licencia **Apache-2.0**. Copia fija en
  [`packages/puzel/skills/aws-well-architected-review`](../packages/puzel/skills/aws-well-architected-review), con su
  `LICENSE` y su `NOTICE`. Su `ORIGEN.md` dice la versión y qué se cambió.
- Las páginas de la guía no se copian: se leen en docs.aws.amazon.com al revisar. Puzel no es de AWS.

## Avisos de terceros

`THIRD_PARTY_NOTICES.md` (raíz) se genera con un script reproducible y determinista:

```bash
pnpm --filter @puzel/registry notices            # escribe THIRD_PARTY_NOTICES.md y la tabla de abajo
pnpm --filter @puzel/registry notices -- --check # falla si no están al día (lo corre CI)
```

Fuente: `packages/registry/scripts/notices.ts`, que lee `items/*/library.json`, `items/*/LICENSE`, el `source` de cada
`item.json` y las dependencias npm del registry.

Los lectores de documentos de «Archivos» (pdf.js, mammoth, marked y DOMPurify) viajan dentro del programa. Sus licencias
completas están en [`apps/studio/public/licencias/documentos.txt`](../apps/studio/public/licencias/documentos.txt).

## Correo de la persona («Tus cuentas»)

Para leer y enviar se usan dos librerías, con versión exacta y su licencia dentro de cada paquete:

| Librería | Licencia | Para qué | Por qué esta |
| --- | --- | --- | --- |
| [imapflow](https://github.com/postalsys/imapflow) 2.12.2 (20-nov-2026) | MIT | Leer (IMAP) | Se mantiene, sin fallas conocidas en OSV al 23-dic-2026, pide solo la parte del correo que hace falta y nunca lo marca como leído |
| [nodemailer](https://github.com/nodemailer/nodemailer) 10.6.5 (8-dic-2026) | MIT-0 | Armar y enviar (SMTP) | Es la más usada, no trae dependencias. Ha tenido varias fallas al interpretar direcciones, todas corregidas antes de esta versión; Puzel además le entrega solo direcciones simples, ya revisadas |

Con las dependencias de imapflow (pino, libmime, iconv-lite, socks y otras; todas MIT o ISC) son unos 9 MB. No se
agregó otra librería para abrir el correo: imapflow ya entrega cada parte, y el texto de los correos con formato lo saca
Puzel sin armar la página.

## Tabla por librería

La tabla siguiente la regenera el script; no la edites a mano.

<!-- tabla-licencias:inicio (generado por packages/registry/scripts/notices.ts) -->

68 librerías · 9.792 componentes.

| Librería | Carpeta | Componentes | Licencia | Tipo | ¿Export público? | Fuente |
| --- | --- | ---: | --- | --- | --- | --- |
| 8bitcn | `8bitcn` | 100 | MIT | Permisiva | Sí | <https://github.com/TheOrcDev/8bitcn-ui> |
| Aceternity UI | `aceternity` | 117 | Aceternity UI License | Restringida (uso privado, no redistribuir) | No (uso privado) | <https://ui.aceternity.com> |
| Animata | `animata` | 201 | MIT | Permisiva | Sí | <https://github.com/codse/animata> |
| Animate UI | `animate-ui` | 132 | MIT + Commons Clause | Restringida (uso privado, no redistribuir) | No (uso privado) | <https://github.com/imskyleen/animate-ui> |
| Agentero | `app-agentero` | 11 | MIT | Permisiva | Sí | <https://github.com/poco-ai/Agentero> |
| atlas | `app-atlas` | 26 | Apache-2.0 | Permisiva | Sí | <https://github.com/tryatlas/atlas> |
| cc-switch | `app-cc-switch` | 1 | MIT | Permisiva | Sí | <https://github.com/farion1231/cc-switch> |
| Clypra | `app-clypra` | 15 | MIT | Permisiva | Sí | <https://github.com/AIEraDev/Clypra> |
| create-better-t-stack | `app-create-better-t-stack` | 9 | MIT | Permisiva | Sí | <https://github.com/AmanVarshney01/create-better-t-stack> |
| DeskcommCRM | `app-deskcomm-crm` | 1 | MIT | Permisiva | Sí | <https://github.com/melgarafael/DeskcommCRM> |
| eigent | `app-eigent` | 19 | Apache-2.0 | Permisiva | Sí | <https://github.com/eigent-ai/eigent> |
| full-stack-fastapi-template | `app-full-stack-fastapi-template` | 4 | MIT | Permisiva | Sí | <https://github.com/fastapi/full-stack-fastapi-template> |
| invoify | `app-invoify` | 3 | MIT | Permisiva | Sí | <https://github.com/al1abb/invoify> |
| langchain-nextjs-template | `app-langchain-nextjs-template` | 1 | MIT | Permisiva | Sí | <https://github.com/langchain-ai/langchain-nextjs-template> |
| Mirrai | `app-mirrai` | 2 | MIT | Permisiva | Sí | <https://github.com/Ch1rpys/Mirrai> |
| next-ai-draw-io | `app-next-ai-draw-io` | 9 | Apache-2.0 | Permisiva | Sí | <https://github.com/DayuanJiang/next-ai-draw-io> |
| openclaw-nerve | `app-openclaw-nerve` | 9 | MIT | Permisiva | Sí | <https://github.com/daggerhashimoto/openclaw-nerve> |
| openscreen | `app-openscreen` | 2 | MIT | Permisiva | Sí | <https://github.com/getopenscreen/openscreen> |
| PicGo | `app-pic-go` | 9 | MIT | Permisiva | Sí | <https://github.com/Molunerfinn/PicGo> |
| portabase | `app-portabase` | 34 | Apache-2.0 | Permisiva | Sí | <https://github.com/Portabase/portabase> |
| Termix | `app-termix` | 17 | Apache-2.0 | Permisiva | Sí | <https://github.com/Termix-SSH/Termix> |
| wacrm | `app-wacrm` | 5 | MIT | Permisiva | Sí | <https://github.com/ArnasDon/wacrm> |
| workout-cool | `app-workout-cool` | 17 | MIT | Permisiva | Sí | <https://github.com/Snouzy/workout-cool> |
| yournextstore | `app-yournextstore` | 6 | MIT | Permisiva | Sí | <https://github.com/yournextstore/yournextstore> |
| Blocks.so | `blocks-so` | 79 | MIT | Permisiva | Sí | <https://github.com/ephraimduncan/blocks> |
| BoldKit | `boldkit` | 90 | MIT | Permisiva | Sí | <https://github.com/ANIBIT14/boldkit> |
| Cnippet UI | `cnippet` | 163 | MIT | Permisiva | Sí | <https://github.com/cnippet-dev/ui-cnippet> |
| coss ui | `coss` | 586 | MIT | Permisiva | Sí | <https://github.com/cosscom/ui> |
| Cult UI | `cult-ui` | 114 | MIT | Permisiva | Sí | <https://github.com/nolly-studio/cult-ui> |
| daisyUI | `daisyui` | 353 | MIT | Permisiva | Sí | <https://github.com/saadeghi/daisyui> |
| Dashboard Blocks | `dashboardblocks` | 343 | MIT | Permisiva | Sí | <https://github.com/LGLabGreg/dashboardblocks> |
| Dice UI | `diceui` | 147 | MIT | Permisiva | Sí | <https://github.com/sadmann7/diceui> |
| Eldora UI | `eldora-ui` | 51 | MIT | Permisiva | Sí | <https://github.com/karthikmudunuri/eldoraui> |
| EvilCharts | `evilcharts` | 302 | MIT | Permisiva | Sí | <https://github.com/legions-developer/evilcharts> |
| Fancy Components | `fancy` | 81 | MIT | Permisiva | Sí | <https://github.com/danielpetho/fancy> |
| Flowbite | `flowbite` | 554 | MIT | Permisiva | Sí | <https://github.com/themesberg/flowbite> |
| gluestack-ui | `gluestack` | 44 | MIT | Permisiva | Sí | <https://github.com/gluestack/gluestack-ui> |
| HextaUI | `hextaui` | 253 | MIT | Permisiva | Sí | <https://github.com/preetsuthar17/hextaui> |
| HyperUI | `hyperui` | 289 | MIT | Permisiva | Sí | <https://github.com/markmead/hyperui> |
| Kibo UI | `kibo-ui` | 90 | MIT | Permisiva | Sí | <https://github.com/shadcnblocks/kibo> |
| Kokonut UI | `kokonut-ui` | 116 | MIT | Permisiva | Sí | <https://github.com/kokonut-labs/kokonutui> |
| Lucide Animated | `lucide-animated` | 469 | MIT | Permisiva | Sí | <https://github.com/pqoqubbw/icons> |
| Magic UI | `magicui` | 169 | MIT | Permisiva | Sí | <https://github.com/magicuidesign/magicui> |
| Mamba UI | `mamba` | 141 | MIT | Permisiva | Sí | <https://github.com/Microwawe/mamba-ui> |
| Motion Primitives | `motion-primitives` | 33 | MIT | Permisiva | Sí | <https://github.com/ibelick/motion-primitives> |
| Puzel Lottie | `puzel-lottie` | 8 | MIT | Permisiva | Sí | <https://github.com/jtvvtj/puzel> |
| Puzel Mobile | `puzel-mobile` | 35 | MIT | Permisiva | Sí | <https://github.com/jtvvtj/puzel> |
| React Bits | `reactbits` | 216 | MIT+Commons-Clause | Restringida (uso privado, no redistribuir) | No (uso privado) | <https://github.com/DavidHDev/react-bits> |
| RetroUI | `retroui` | 53 | MIT | Permisiva | Sí | <https://github.com/Logging-Studio/RetroUI> |
| ReUI | `reui` | 27 | MIT | Permisiva | Sí | <https://github.com/keenthemes/reui> |
| React Native Paper | `rn-paper` | 21 | MIT | Permisiva | Sí | <https://github.com/callstack/react-native-paper> |
| React Native Reusables | `rn-reusables` | 31 | MIT | Permisiva | Sí | <https://github.com/founded-labs/react-native-reusables> |
| shadcn/ui | `shadcn` | 194 | MIT | Permisiva | Sí | <https://github.com/shadcn-ui/ui> |
| SmoothUI | `smoothui` | 261 | MIT | Permisiva | Sí | <https://github.com/educlopez/smoothui> |
| Spectrum UI | `spectrumui` | 269 | Apache-2.0 | Permisiva | Sí | <https://github.com/arihantcodes/spectrum-ui> |
| Systaliko UI | `systaliko-ui` | 101 | MIT | Permisiva | Sí | <https://github.com/YoucefBnm/Systaliko-UI> |
| Tailark | `tailark` | 189 | MIT | Permisiva | Sí | <https://github.com/tailark/blocks> |
| Tailblocks | `tailblocks` | 126 | MIT | Permisiva | Sí | <https://github.com/mertJF/tailblocks> |
| TailGrids | `tailgrids` | 102 | MIT | Permisiva | Sí | <https://github.com/TailGrids/tailgrids> |
| Tamagui | `tamagui` | 17 | MIT | Permisiva | Sí | <https://github.com/tamagui/tamagui> |
| Tremor | `tremor` | 37 | Apache-2.0 | Permisiva | Sí | <https://github.com/tremorlabs/tremor> |
| UI Layouts | `ui-layouts` | 267 | MIT | Permisiva | Sí | <https://github.com/ui-layouts/uilayouts> |
| Uiable | `uiable` | 122 | MIT | Permisiva | Sí | <https://github.com/codedthemes/uiable> |
| UI TripleD | `uitripled` | 153 | MIT | Permisiva | Sí | <https://github.com/moumen-soliman/uitripled> |
| Uiverse | `uiverse` | 1310 | MIT | Permisiva | Sí | <https://github.com/uiverse-io/galaxy> |
| Vanta.js | `vanta` | 13 | MIT | Permisiva | Sí | <https://github.com/tengbao/vanta> |
| Watermelon UI | `watermelon` | 937 | MIT | Permisiva | Sí | <https://github.com/WatermelonCorp/watermelon-platform> |
| Wigggle UI | `wigggle-ui` | 86 | MIT | Permisiva | Sí | <https://github.com/wigggle-ui/ui> |

<!-- tabla-licencias:fin -->

## Recursos externos (`/resources`)

Los íconos, ilustraciones, fuentes y kits de `/resources` son **solo enlaces**. Para la Actividad 3: los archivos
gratuitos de Figma Community son CC BY 4.0 (crédito obligatorio), y en Iconify cada set tiene su propia licencia
(los CC BY exigen atribución; los GPL pueden obligar a liberar tu proyecto). El export del canvas solo usa sets de
íconos permisivos.

## Logos de servicios (`data/infra/logos`)

Los logos de Supabase, Render, Stripe y otros son marcas de sus dueños y **no** están cubiertos por la licencia MIT de
Puzel. Se usan solo para nombrar cada servicio, sin cambios. De dónde salió cada uno y su regla está en
`data/infra/logos/logos.yml`. Los que piden permiso no tienen aquí su logo: en «Conectar» y en la Tienda se muestra el
ícono público de su sitio (ver `docs/permisos-logos.md`). Puzel no está asociado con ellos.

## Banderas de países (`apps/studio/src/assets/banderas`)

Las banderas de los filtros de la Tienda de conexiones vienen de [flag-icons](https://github.com/lipis/flag-icons)
v7.9.0 (Panayiotis Lipiridis), licencia **MIT** (permisiva). El texto de la licencia va junto a los archivos
(`LICENSE`) y los cambios hechos (números redondeados; 12 banderas con escudo pasadas a PNG chico) están en `LEEME.md`.
