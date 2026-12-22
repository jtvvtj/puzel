# Cómo agregar una librería al libro

Antes de escribir una línea: **verifica la licencia leyendo el archivo LICENSE real del repo** (no el badge ni el
README). Revisa [licencias.md](licencias.md) para decidir el `licenseKind`. Nunca se vendoriza contenido Pro, de pago
o sin licencia: esas fuentes van solo como link en `/resources`.

## 1. Crear la carpeta de la librería

```
packages/registry/items/<library>/
  library.json
  LICENSE          ← texto original, íntegro (obligatorio)
```

`library.json`:

```json
{
  "library": "mi-lib",
  "title": "Mi Lib",
  "url": "https://mi-lib.dev",
  "repo": "https://github.com/autor/mi-lib",
  "license": "MIT",
  "licenseKind": "permissive",
  "notes": "Excluir la versión Pro (pago)."
}
```

`licenseKind`: `permissive` (MIT/ISC/Apache/BSD), `attribution` (exige crédito visible, p. ej. CC BY),
`restricted` (Commons Clause, «no redistribuir», licencias propias de uso).

## 2. Agregar items

Cada componente es `items/<library>/<name>/` (`name` en kebab-case) con `item.json` + archivos. Reglas
(ver también `CLAUDE.md`):

- Imports: `@reg/lib/utils` para `cn`, `@reg/<library>/<name>/<archivo-sin-ext>` para otros items. Nunca `@/...`.
- Solo paquetes npm ya presentes en `packages/registry/package.json`. Si falta uno, el componente se omite.
- `exportName` = export nombrado del componente principal (`files[0]`). `demo.tsx` exporta `default` y debe verse bien
  solo, con contenido realista (en español cuando el texto es propio).
- `props` con campos reales (`text`, `textarea`, `number`, `boolean`, `color`, `select`, `slot`) y `default` sensatos;
  `children` → `slot`.
- `preview.layout`: `fill` para fondos, heros y efectos de pantalla completa; `centered` para el resto.
- `source`: `url`, `repo`, `license`, `licenseKind` (y `author`/`attribution` si aplica).
- Next.js: `next/image` → `<img>`, `next/link` → `<a>`, hooks de `next/navigation` → props o estado local.
- Items nuevos quedan con `"status": "untested"` hasta que corra el smoke.

Ejemplo mínimo de `item.json`:

```json
{
  "name": "shiny-button",
  "title": "Shiny Button",
  "description": "Botón con brillo animado.",
  "library": "mi-lib",
  "categories": ["button"],
  "tags": ["animación"],
  "exportName": "ShinyButton",
  "files": ["shiny-button.tsx"],
  "demo": "demo.tsx",
  "dependencies": ["motion"],
  "props": { "children": { "type": "slot" }, "label": { "type": "text", "default": "Comenzar" } },
  "preview": { "height": 240, "layout": "centered", "theme": "both" },
  "source": { "url": "https://mi-lib.dev/docs/shiny-button", "repo": "https://github.com/autor/mi-lib", "license": "MIT", "licenseKind": "permissive" },
  "status": "untested"
}
```

## 3. Importers (automatizar)

Los importers viven en `packages/registry/scripts/importers/` y se corren con `tsx` desde `packages/registry`.
Todos respetan items existentes (no pisan un `item.json` salvo con `--force`).

| Si la fuente… | Usa | Ejemplos |
| --- | --- | --- |
| publica un registry formato shadcn (`registry.json` + `r/<item>.json`) | `shadcn-registry.ts` → `importRegistryItem({ url, library, demoUrl, … })` | `magicui.ts`, `cult-ui.ts`, `kokonut-ui.ts` |
| está en el directorio oficial de registries de shadcn | `shadcn-directory.ts --lib <id>` (o `--all`) | fancy, diceui, kibo-ui, reui, 8bitcn… |
| publica HTML + CSS (o HTML + clases Tailwind) | `@puzel/html2jsx`: `buildHtmlItem()` + `writeRegistryItem()` (`@puzel/html2jsx/node`) | Uiverse, HyperUI, Flowbite, TailGrids |
| es React Native | `rn-common.ts` | `rn-reusables.ts`, `gluestack.ts` |
| necesita ajustes por item (props, preview, títulos) | un archivo `<lib>.overrides.ts` junto al importer | `magicui.overrides.ts`, `ui-layouts.overrides.ts` |

Un importer típico:

1. Descarga el índice (JSON) de la fuente — archivos individuales, sin clonar repos.
2. Por item: escribe archivos, reescribe imports a `@reg/*` (`rewriteImports`), detecta `exportName` y `props`
   (`detectExportName`, `detectProps`), arma `demo.tsx` desde el ejemplo `<name>-demo`.
3. Descarta items con paquetes npm no instalados y los lista al final.
4. Aplica overrides.

## 4. Validar y probar

```bash
pnpm --filter @puzel/registry validate              # 0 errores
pnpm --filter @puzel/studio smoke -- --lib mi-lib   # marca ok/broken y genera thumbnails
pnpm --filter @puzel/registry notices               # regenera THIRD_PARTY_NOTICES.md y la tabla de docs/licencias.md
```

Los `broken` que no se puedan arreglar se quedan así (se ocultan del libro). Si la fuente tiene una página útil más
allá del código, agrégala también en `apps/studio/src/routes/resources/data.ts`.
