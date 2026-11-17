# tgh · UI Book

Libro de componentes UI/UX (web y móvil) con previews en vivo, un **canvas drag & drop que exporta código funcional**
y un **catálogo de miles de apps y plantillas open source** con puntaje de calidad y seguridad. Todo corre en local.

> **Repo privado.** Incluye librerías con licencias que **prohíben redistribuir** los componentes (React Bits,
> Animate UI, Aceternity UI): están marcadas como «Uso privado». No publiques este repo. Ver [docs/licencias.md](docs/licencias.md).

## Inicio rápido

Requisitos: Node ≥ 22 y pnpm 10 (`corepack enable`).

```bash
pnpm i
pnpm dev          # Studio en http://localhost:5173 (regenera el manifest antes)
```

## Qué hay

| Sección | Qué es |
| --- | --- |
| `/book` | Galería de más de 9.600 componentes de 48 librerías (web y React Native: Paper, Tamagui, RN Reusables…): búsqueda, filtros (categoría, librería, licencia, plataforma, estado), colecciones, preview en vivo (desktop/tablet/móvil, claro/oscuro), props editables, código e instalación |
| `/canvas` | Lienzo con [Puck](https://puckeditor.com): arrastra primitivas y componentes del libro, edita props, cambia de viewport y exporta un proyecto Vite (`pnpm i && pnpm dev`) o una app Expo en ZIP |
| `/apps` | Catálogo de 7.380 repos indexados (2.372 en tier T1) con score 0–100, tier de verificación y filtros por stack |
| `/resources` | Más de 100 recursos curados: íconos, ilustraciones, animaciones, fuentes, UI kits de Figma, plantillas y galerías, meta-listas y beneficios para estudiantes, con licencia y tags |

## Estructura

```
apps/studio          App Vite 8 + React 19 + Tailwind v4 + TanStack Router (+ iframe de preview aislado)
packages/registry    Componentes (items/<lib>/<name>), schema, validador y build del manifest, importers
packages/exporter    Data de Puck → page.tsx + proyecto Vite o Expo descargable
packages/html2jsx    HTML/CSS → JSX (para librerías que publican HTML)
packages/catalog     Pipeline del catálogo: discover → enrich → score → build (+ pin, clone, verify)
data/apps            YAML por repo (T1+), top.yml curado, index.json y stats.json
docs/                Documentación
```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Studio en :5173 |
| `pnpm registry:validate` | Valida todo el registry (schema, archivos, imports `@reg/*`, paquetes npm, LICENSE) |
| `pnpm registry:build` | Genera `packages/registry/dist/manifest.json` y `registry.css` |
| `pnpm --filter @tgh/registry notices` | Regenera `THIRD_PARTY_NOTICES.md` y la tabla de `docs/licencias.md` (`-- --check` en CI) |
| `pnpm --filter @tgh/studio smoke -- --lib <lib>` | Smoke test con Playwright: monta cada componente, captura thumbnails y marca `ok`/`broken` |
| `pnpm catalog:refresh` | Actualiza el catálogo de apps (requiere `gh auth login`) |
| `pnpm apps:verify <id>` | Verificación T2 de un repo del catálogo (sandbox) |
| `pnpm typecheck` · `pnpm test` · `pnpm build` | Calidad (Turborepo) |

CI (`.github/workflows/ci.yml`): install → validate → notices `--check` → typecheck → test → build en cada push a
`main` y en PRs. El smoke y los e2e se lanzan a mano desde «Run workflow».

## Documentación

- [docs/arquitectura.md](docs/arquitectura.md) — cómo encaja todo (manifest, iframe de preview, carga perezosa)
- [docs/agregar-libreria.md](docs/agregar-libreria.md) — sumar una librería: a mano, importer shadcn o html2jsx
- [docs/licencias.md](docs/licencias.md) — tipos de licencia y tabla por librería
- [docs/catalog.md](docs/catalog.md) — catálogo, fórmula del score y tiers T0–T3
- [docs/canvas-export.md](docs/canvas-export.md) — canvas y export a Vite/Expo
- [CLAUDE.md](CLAUDE.md) — convenciones obligatorias del registry
- [CHECKPOINT.md](CHECKPOINT.md) — estado actual y pendientes

## Licencias

El código de terceros conserva su licencia original: ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (generado
desde los `library.json` y `LICENSE` de cada librería).
