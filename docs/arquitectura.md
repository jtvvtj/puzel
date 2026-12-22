# Arquitectura

Puzel es un monorepo **pnpm + Turborepo** en TypeScript estricto (Node ≥ 24, pnpm 10). Todo corre en local: no hay backend propio.

```
apps/studio            App Vite 8 + React 19 + Tailwind v4 + TanStack Router
packages/registry      Los componentes (items/), su schema y el build del manifest
packages/exporter      Data de Puck → page.tsx + proyecto Vite o Expo (ZIP)
packages/html2jsx      HTML/CSS → JSX (para librerías que publican HTML: Uiverse, HyperUI, Flowbite…)
apps/escritorio        Programa para Windows (Electron): ventana, terminales y motor en WSL. Usa las páginas de apps/studio (src/escritorio)
packages/catalog       Pipeline del catálogo de apps (data/apps/*.yml + index.json)
data/apps              YAML por repo (T1+), top.yml curado, index.json/stats.json generados
docs/                  Esta documentación
```

## Rutas del Studio

| Ruta | Archivo | Qué hace |
| --- | --- | --- |
| `/book` | `src/routes/book/BookPage.tsx` | Galería virtualizada (`VirtualGrid`) con búsqueda y filtros por librería, categoría, licencia, plataforma y estado |
| `/book/$lib/$name` | `src/routes/book/ItemPage.tsx` | Preview en vivo (desktop/tablet/móvil, claro/oscuro), props editables, código, instalación y licencia |
| `/canvas` | `src/routes/canvas/CanvasPage.tsx` | Editor drag & drop con Puck; ver [canvas-export.md](canvas-export.md) |
| `/apps` | `src/routes/apps/AppsPage.tsx` | Catálogo de repos con score y tier; ver [catalog.md](catalog.md) |
| `/resources` | `src/routes/resources/ResourcesPage.tsx` + `data.ts` | Links curados (íconos, ilustraciones, fuentes, Figma, plantillas, meta-listas) con licencia y tags |

Las rutas se declaran en `src/router.tsx` y se cargan con `lazyRouteComponent` (cada página es su propio chunk).

## Registry y manifest

Cada componente vive en `packages/registry/items/<library>/<name>/` con:

- `item.json` — contrato validado con Zod (`packages/registry/src/schema.ts`): nombre, categorías, `runtime`
  (`react` · `html-css` · `react-native`), `exportName`, `files`, `props`, `preview`, `source` (licencia) y `status`.
- los archivos del componente (`files[0]` es el principal), `demo.tsx` opcional (export default),
  `theme.css` opcional (directivas Tailwind v4 que se compilan globalmente) y `styles.css` opcional (CSS crudo aislado).

Cada librería tiene `items/<library>/library.json` (título, url, repo, licencia, `licenseKind`) y `items/<library>/LICENSE`
con el texto original (obligatorio).

`packages/registry/scripts/build-manifest.ts` valida todo (schema, archivos existentes, imports `@reg/*` resolubles,
paquetes npm instalados en `packages/registry/package.json`) y genera:

- `dist/manifest.json` — manifest completo (lo usan el smoke, `notices` y el exporter).
- `dist/manifest-index.json` — índice liviano para el libro (título, descripción corta, etiquetas, categorías,
  estado, plataformas, licencia, `hasDemo`/`hasProps`).
- `dist/manifest/<library>.json` — entradas completas de cada librería (props, archivos, preview, dependencias).
- `dist/loaders/<library>.ts` — `import.meta.glob` de los módulos y fuentes `?raw` de esa librería.
- `dist/registry.css` — concatena los `theme.css` para que Tailwind los compile.

`pnpm --filter @puzel/registry validate` corre el mismo script en modo `--check` (no escribe; falla con errores).

Los imports entre items usan el alias `@reg/*` (`@reg/lib/utils` para `cn`, `@reg/<lib>/<name>/<archivo>` para otro
item). El Studio y el exporter resuelven ese alias; en el proyecto exportado se reescribe a `@/components/...`.

## Carga perezosa en el Studio

El acceso al registry está dividido según su costo (`apps/studio/src/lib/`):

| Módulo | Qué carga | Quién lo usa |
|---|---|---|
| `registry-index.ts` | solo `manifest-index.json` (~370 KB gzip) | grilla, búsqueda, ⌘K, colecciones, `/resources` |
| `registry-detail.ts` | `getItem(id)` / `useItem(id)`: el JSON de **una** librería; `loadComponent`, `loadDemo` y `loadSource` vía `dist/loaders/<lib>.ts` | ficha, preview (iframe), playground |
| `registry-full.ts` | todas las librerías (top-level await) | canvas y exportadores |

Así el libro no descarga props ni archivos de miles de componentes, y cada iframe de preview solo carga la librería
de su item. Ningún componente se descarga hasta que se muestra.

## Preview aislado (iframe)

Cada preview es un `<iframe src="preview.html?id=…&mode=demo|component|playground&theme=…">`
(`apps/studio/preview.html` + `src/preview/main.tsx`). Así el CSS global de una librería no contamina a otra.
El padre y el iframe hablan por `postMessage` con el protocolo de `src/preview/protocol.ts`:

- padre → iframe: `puzel:props`, `puzel:theme`, `puzel:remount`, `puzel:code` (playground con código transpilado);
- iframe → padre: `puzel:ready`, `puzel:rendered`, `puzel:error`, `puzel:size`.

Los componentes `react-native` se renderizan con `react-native-web`.

## Smoke test y thumbnails

`apps/studio/scripts/smoke.ts` (Playwright + Chromium) monta cada componente en el iframe, captura
`public/thumbs/<lib>/<name>.png` y escribe `status: ok | broken` en su `item.json`. Los `broken` se ocultan del libro.
Los items nuevos entran como `untested`. Es lento, por eso en CI solo corre a mano (ver `.github/workflows/ci.yml`).

## Calidad

- `pnpm typecheck` (tsc por paquete vía Turborepo), `pnpm test` (Vitest por paquete), `pnpm build`.
- CI en `.github/workflows/ci.yml`: install → validate → notices `--check` → manifest → typecheck → test → build.
  Smoke y e2e son opcionales (`workflow_dispatch`).
