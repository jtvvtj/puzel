# Cómo contribuir

¡Gracias por querer mejorar tgh y Puzel! Todo corre en tu máquina: no hay servidor ni página web que mantener. Lo
que agregas al repo lo usa cada persona en su propio equipo.

## Preparar el entorno

Requisitos: Node ≥ 22 y pnpm 10 (`corepack enable`).

```bash
pnpm i
pnpm dev                      # Studio en http://localhost:5173 (libro, canvas, catálogo y recursos)
pnpm typecheck && pnpm test   # antes de abrir un PR
```

## Qué puedes aportar

| Aporte | Dónde | Guía |
|---|---|---|
| Una librería de componentes nueva | `packages/registry/items/<librería>/` | [docs/agregar-libreria.md](docs/agregar-libreria.md) |
| Arreglar un componente roto o su demo | `packages/registry/items/<librería>/<nombre>/` | este archivo, «Componentes» |
| Mejoras a Puzel (búsqueda, plan, encaje) | `packages/puzel/` | [packages/puzel/README.md](packages/puzel/README.md) |
| Tareas del benchmark de tokens | `packages/bench/src/tasks.ts` | [packages/bench/README.md](packages/bench/README.md) |
| Apps al catálogo | `data/apps/*.yml` | [docs/catalog.md](docs/catalog.md) |
| Recursos (íconos, fuentes…) | `apps/studio/src/routes/resources/data.ts` | licencia y enlace obligatorios |

## Licencias: la regla número uno

Antes de agregar código de terceros, **lee el archivo LICENSE real del repo de origen** (no el badge ni el README) y
clasifícalo según [docs/licencias.md](docs/licencias.md):

- `permissive` (MIT, ISC, Apache, BSD) y `attribution` (exige crédito): el código puede vivir en el repo, con su
  `LICENSE` original íntegro en `items/<librería>/LICENSE`.
- `restricted` (Commons Clause, «no redistribuir», licencias propias): el repo lleva **solo las fichas**
  (`item.json` con descripción propia, props y categorías) y la librería se marca con `"distribution": "download"`.
  Cada usuario baja el código desde la fuente del autor con `pnpm registry:fetch <librería>` o con el botón
  «Descargar librería» del Studio. **Nunca subas su código.**
- Nada Pro, de pago o sin licencia. Esas fuentes van, como mucho, como enlace en `/resources`.

Puzel agrega los créditos solo (cabecera `Origen:` en cada archivo y `CREDITS.md` en el proyecto del usuario), a
partir de `source` en cada `item.json`: complétalo bien (url, repo, autor, licencia).

## Componentes

- Imports dentro de los items: `@reg/lib/utils` (cn) y `@reg/<librería>/<nombre>/<archivo-sin-ext>`. Nunca `@/...`.
- Solo paquetes npm que ya estén en `packages/registry/package.json`. Si hace falta uno nuevo, propónlo en el PR
  explicando por qué (evita conflictos del lockfile).
- `demo.tsx` exporta `default`, se ve bien sola y usa textos de ejemplo realistas (en español cuando son nuestros).
- `props`: campos editables reales con `default` sensatos; `children` → `slot`.
- `preview.layout`: `fill` para fondos, heros y efectos de pantalla completa; `centered` para el resto.

Antes del PR:

```bash
pnpm registry:validate                                # 0 errores
pnpm --filter @tgh/studio smoke -- --lib <librería>   # monta cada componente, captura miniatura, marca ok/broken
```

Los que quedan `broken` y no puedas arreglar se quedan así: el libro los oculta.

## Pruebas

- `pnpm test`: unitarias de todos los paquetes (Vitest).
- `pnpm --filter @tgh/studio e2e`: Playwright sobre el Studio (canvas, exportación, accesibilidad, descargas).
- Benchmark de Puzel: gasta tokens reales; corre una tanda chica y adjunta el reporte si tu cambio afecta a Puzel.

## Commits y PRs

- Commits en español, pequeños y descriptivos («Canvas: …», «Puzel: …», «Registry: …»).
- Un PR por tema. Explica qué cambia, cómo lo probaste y, si agregas código de terceros, su licencia.
- La CI corre `validate`, `typecheck`, `test` y `build` en cada PR.

## Conducta

Sé amable y concreto. Las críticas van a las ideas y al código, nunca a las personas.
