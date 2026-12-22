# Puzel — instrucciones para asistentes de código

Convenciones del repo para quien programe en él (personas o asistentes como Claude Code u OpenCode). En el código verás el nombre **tgh**: es la biblioteca de piezas y el Studio, de donde nació Puzel.

Monorepo pnpm + Turborepo, TypeScript estricto. Idioma de la UI y docs: **español**.

## Estructura
- `apps/studio` — App (Vite 8 + React 19 + Tailwind v4 + TanStack Router). Rutas: `/book`, `/book/$lib/$name`, `/canvas`, `/apps`, `/resources`.
  - `preview.html` + `src/preview/main.tsx` — runtime que renderiza UN componente por iframe (aislamiento CSS). Protocolo en `src/preview/protocol.ts`.
  - `src/lib/registry-index.ts` (índice liviano del libro) · `registry-detail.ts` (`getItem/useItem`, `loadComponent/loadDemo/loadSource` por librería) · `registry-full.ts` (manifest completo, solo canvas/export).
  - `scripts/smoke.ts` — Playwright: monta cada componente, captura `public/thumbs/<lib>/<name>.webp`, marca `status`.
- `packages/registry` — los componentes.
  - `items/<library>/library.json` + `items/<library>/LICENSE` (texto de licencia original, obligatorio).
  - `items/<library>/<name>/item.json` (schema: `src/schema.ts`) + archivos del componente + `demo.tsx` opcional + `theme.css` (Tailwind v4: @theme/@keyframes) opcional + `styles.css` (CSS crudo aislado, campo `css`) opcional.
  - `scripts/build-manifest.ts` — valida TODO (schema, archivos, imports `@reg/*`, paquetes npm instalados) y genera `dist/manifest.json`, `dist/manifest-index.json`, `dist/manifest/<lib>.json`, `dist/loaders/<lib>.ts` y `dist/registry.css`.
  - `scripts/importers/shadcn-registry.ts` — importer genérico para registries formato shadcn (`importRegistryItem`).
- `packages/exporter` — JSON de Puck → TSX + proyecto descargable.
- `packages/html2jsx` — HTML/CSS → JSX.
- `packages/catalog` + `data/apps/*.yml` — catálogo de repos de apps.

## Convenciones del registry (OBLIGATORIAS)
- Imports dentro de items: `@reg/lib/utils` (cn), `@reg/<library>/<name>/<archivo-sin-ext>` para otros items. Nunca `@/...`.
- Solo usar paquetes npm ya instalados en `packages/registry/package.json`. Si falta uno, no lo agregues en el mismo cambio que el componente: propónlo aparte en el pull request.
- `exportName` = export nombrado del componente principal (`files[0]`). `demo.tsx` exporta `default`.
- `demo.tsx` debe verse bien solo (contenido de ejemplo realista, en español cuando sea texto propio).
- `props`: campos editables reales (text/textarea/number/boolean/color/select/slot) con `default` sensatos; `children` → `slot`.
- `preview.layout`: `fill` para backgrounds/heros/efectos de pantalla completa, `centered` para el resto.
- `source.licenseKind`: `permissive` (MIT/ISC/Apache/BSD), `attribution` (requiere crédito), `restricted` (Commons Clause / "no redistribuir"). Nunca vendorizar contenido Pro/pago ni sin licencia.
- Componentes Next.js: quitar `"use client"` no es necesario, pero reemplazar `next/image`→`<img>`, `next/link`→`<a>`, `next/navigation` hooks → props/estado local.
- Antes de terminar: `pnpm --filter @tgh/registry validate` (0 errores) y `pnpm --filter @tgh/studio smoke -- --lib <librería>` (marca ok/broken). Los `broken` que no puedas arreglar se quedan `broken` (se ocultan del libro).

## Comandos
- `pnpm dev` — Studio en :5173 (regenera el manifest antes).
- `pnpm registry:validate` · `pnpm registry:build` · `pnpm --filter @tgh/studio smoke -- --lib x`
- `pnpm typecheck` · `pnpm test` · `pnpm build`

## Git
Repo: `github.com/jtvvtj/puzel`. Commits en español, pequeños y descriptivos. Más detalles en [CONTRIBUTING.md](CONTRIBUTING.md).
