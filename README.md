# tgh · UI Book

Libro de componentes UI/UX (web y móvil) con previews en vivo, un **canvas drag & drop que exporta código funcional**
y un **catálogo de miles de apps y plantillas open source** con puntaje de calidad y seguridad. Todo corre en local.

Es un proyecto para usar **en tu máquina**, al estilo de OpenCode: no hay página web ni servidor que desplegar. Lo
descargas, lo corres en local y, si quieres, colaboras para mejorarlo ([CONTRIBUTING.md](CONTRIBUTING.md)).

> **Este repo es privado y no se publica tal cual:** su historial de git tiene código de librerías que prohíben
> redistribuirse (React Bits, Animate UI, Aceternity UI). La versión de código abierto está en
> [jtvvtj/puzel](https://github.com/jtvvtj/puzel) (privado por ahora; se arma con `pnpm export:public <carpeta>`),
> donde esas librerías vienen solo como fichas y cada usuario las descarga desde su autor. Ver [docs/licencias.md](docs/licencias.md).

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

## Puzel: arma apps con piezas ya hechas

[Puzel](packages/puzel/README.md) ve tu app como un rompecabezas: busca en la biblioteca las piezas que ya existen
(navbar, hero, precios, tablas, gráficos, auth…) y las copia a tu proyecto sin pasar su código por el modelo, para
gastar menos tokens. No trae modelo propio: usa el agente que ya tienes.

```bash
pnpm --filter @tgh/puzel cli            # detecta Claude Code, OpenCode o Codex y lo abre ya conectado a Puzel
pnpm --filter @tgh/puzel cli fit        # deja compilando las piezas: reglas fijas → modelo barato → modelo fuerte
pnpm --filter @tgh/puzel cli studio     # abre este Studio
```

Cada pieza lleva sus créditos: una cabecera `Origen:` en cada archivo y un `CREDITS.md` en tu proyecto con autor,
licencia y enlace. El benchmark (`packages/bench`) mide cuántos tokens ahorra frente a un agente solo.

## Librerías para descargar

Algunas librerías permiten usar sus componentes en tus apps pero no redistribuir su código. tgh trae solo sus fichas y
el Studio te invita a descargarlas: en «Más librerías para descargar» (libro y Recursos) ves una vista previa en vivo
desde el sitio de cada autor y, con un clic, se bajan desde la fuente oficial a tu máquina, con la versión fijada y las
miniaturas generadas en local. Desde la terminal: `pnpm registry:fetch <librería>`.

## Estructura

```
apps/studio          App Vite 8 + React 19 + Tailwind v4 + TanStack Router (+ iframe de preview aislado)
packages/registry    Componentes (items/<lib>/<name>), schema, validador y build del manifest, importers
packages/exporter    Data de Puck → page.tsx + proyecto Vite o Expo descargable
packages/html2jsx    HTML/CSS → JSX (para librerías que publican HTML)
packages/catalog     Pipeline del catálogo: discover → enrich → score → build (+ pin, clone, verify)
packages/puzel       Puzel: servidor MCP + CLI (scan, plan, find, show, add, fit, credits, open, studio)
packages/bench       Benchmark de tokens: agente solo contra agente + Puzel
packages/layout-infer Inferencia de layout para el canvas libre («Ordenar», «Convertir en página»)
data/apps            YAML por repo (T1+), top.yml curado, index.json y stats.json
docs/                Documentación
```

## Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Studio en :5173 |
| `pnpm registry:validate` | Valida todo el registry (schema, archivos, imports `@reg/*`, paquetes npm, LICENSE) |
| `pnpm registry:build` | Genera `packages/registry/dist/manifest.json` y `registry.css` |
| `pnpm registry:fetch <lib>` | Descarga una librería «download» desde su autor (versión fijada en `fetch-lock.json`) |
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
- [packages/puzel/README.md](packages/puzel/README.md) — Puzel: herramientas, agentes, encaje y créditos
- [packages/bench/README.md](packages/bench/README.md) — benchmark de tokens
- [CONTRIBUTING.md](CONTRIBUTING.md) — cómo contribuir
- [CLAUDE.md](CLAUDE.md) — convenciones obligatorias del registry
- [CHECKPOINT.md](CHECKPOINT.md) — estado actual y pendientes

## Licencias

El código de terceros conserva su licencia original: ver [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (generado
desde los `library.json` y `LICENSE` de cada librería).
