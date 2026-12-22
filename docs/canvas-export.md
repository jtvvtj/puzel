# Canvas y export (`/canvas`)

El canvas es un editor drag & drop construido con [Puck](https://puckeditor.com) (`@puckeditor/core`).
Página: `apps/studio/src/routes/canvas/CanvasPage.tsx`; configuración en `apps/studio/src/lib/canvas/`;
generación de código en `packages/exporter` (TypeScript puro, corre en el navegador y en Vitest).

## Qué se puede arrastrar

- **Primitivas** (`packages/exporter/src/primitives.ts`): Section, Container, Stack, Grid, Columns, Spacer, Heading,
  Text, Image, Button, Card, Badge, Divider, Input, Icon (Iconify, solo sets permisivos) y **CustomJSX** (JSX propio).
- **Componentes del libro**: todos los items `ok` del manifest, con búsqueda. Sus `props` de `item.json` se vuelven
  campos de Puck; los `slot` aceptan otros componentes dentro. Solo se aceptan las props declaradas (`RegistryNode`).

Clases de Tailwind escritas a mano (bloques **CustomJSX** o props `className`) se generan en vivo dentro del iframe
del lienzo con `@tailwindcss/browser`, que solo se carga si el proyecto las usa. El export no lo necesita: el proyecto
Vite compila sus clases con su propio Tailwind. E2E: `apps/studio/e2e/canvas-tailwind.spec.ts`.

Viewports móvil / tablet / escritorio, autoguardado en `localStorage` (`puzel:canvas:v1`) e import/export del JSON de Puck.
Los proyectos importados se sanean (`sanitizeData`) antes de cargarse.

## Export a proyecto web (Vite)

`exportProject` (`packages/exporter/src/project.ts`):

1. Genera `src/page.tsx` desde el árbol de Puck (`generatePageSource`) y lo formatea con Prettier.
2. Copia cada componente usado y sus `registryDependencies` transitivas a `src/components/<lib>/<name>/`, reescribiendo
   `@reg/*` → `@/components/...` y copiando `lib/utils.ts`.
3. Arma `package.json` con las versiones exactas de `packages/registry/package.json` (solo las dependencias usadas),
   Vite + React + TS + Tailwind v4, `src/index.css` con el tema shadcn y los `theme.css`/`styles.css` de los items.
4. Escribe `README.md`, `THIRD_PARTY_NOTICES.md` (licencias de cada librería usada) y la lista de comandos `shadcn add`.
5. Entrega un **ZIP** (`zipFiles`) listo para `pnpm i && pnpm dev`, o «solo código» (`codeOnlyFiles`).

Si el diseño incluye componentes `restricted`, el modal de export lo advierte y el README del proyecto los marca como
«solo uso privado».

## Export a app móvil (Expo)

`exportExpoProject` (`packages/exporter/src/expo/`): genera `App.tsx` con los componentes `runtime: "react-native"`
(los solo-web se omiten con un comentario), copia sus fuentes reescribiendo `react-native-web` → `react-native`, y arma
`package.json` (Expo SDK fijado), `app.json`, `babel.config.js`, `tsconfig.json`, README y avisos de licencia.
Botón: `ExportExpoButton.tsx`.

## Pruebas

- `pnpm --filter @puzel/exporter test` — casos y snapshots del generador web, primitivas/extras del canvas y export Expo.
- Pendiente (fase B): e2e con Playwright — abrir el libro, agregar 3 componentes al canvas, cambiar a móvil, exportar ZIP,
  descomprimir y `pnpm i && pnpm build` sin errores.
