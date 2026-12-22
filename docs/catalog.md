# Catálogo de apps (`/apps`)

El catálogo indexa repos open source de **apps completas, plantillas, boilerplates y ejemplos** y les asigna un
**score 0–100** y un **tier** de confianza. Código en `packages/catalog`, datos en `data/apps/`.

Estado actual (`data/apps/stats.json`): 9.212 candidatos descubiertos → **7.380 indexados**
(5.008 T0 · 2.372 T1 · 0 T2 · 0 T3), 2.383 YAML en `data/apps/` (T1+ y top). Por tipo: 4.663 apps, 2.054 templates,
493 boilerplates, 170 ejemplos. Excluidos: 1.136 sin licencia, 421 inactivos, 184 con pocas estrellas, 47 archivados, 13 forks.

## Pipeline

```bash
pnpm catalog:refresh [--limit N] [--no-scorecard] [--skip discover,enrich]
```

`refresh` encadena (cada paso también se corre solo con `pnpm --filter @puzel/catalog <paso>`):

1. **discover** — junta candidatos `owner/repo` desde awesome-selfhosted-data, búsquedas en GitHub, listas
   awesome (Next.js, SvelteKit, Vue, Electron, Tauri, Flutter, React Native, SaaS boilerplates, iOS), RealWorld,
   TodoMVC, ejemplos oficiales y la semilla curada `top-seed.ts`. → `.cache/discovered.json`
2. **enrich** — GitHub GraphQL por lotes (estrellas, forks, push, archivado, licencia SPDX, release, estado del CI,
   política de seguridad, Dependabot/Renovate) + OpenSSF Scorecard. Usa el token de `gh`. → `.cache/enriched.json`
3. **score** — exclusiones, score y tier de cada repo. → `.cache/scored.json`
4. **build** — escribe un YAML por repo T1+ (`data/apps/<owner>__<repo>.yml`), `index.json` (lo carga `/apps` por URL,
   incluye los T0) y `stats.json`.

Pasos aparte, explícitos y más costosos:

- `pnpm --filter @puzel/catalog pin` — fija el SHA de cada repo de `data/apps/top.yml`.
- `pnpm apps:clone <id>` — clona un repo del catálogo en `vendor-apps/` en su SHA fijado.
- `pnpm apps:verify <id> | --rotate N` — verificación T2 (ver abajo).

## Exclusiones duras

Un repo no entra al catálogo si está archivado, deshabilitado, es fork, **no tiene licencia**, lleva más de
~18 meses sin push (548 días), tiene menos de 50 estrellas o vulnerabilidades críticas sin parche.

## Score (0–100)

Definido en `packages/catalog/src/score.ts` (`computeScore`):

| Componente | Máx. | Cálculo |
| --- | ---: | --- |
| Estrellas | 25 | escala logarítmica 50 → 50.000 |
| Recencia del último push | 20 | ≤30 d: 20 · ≤90: 16 · ≤180: 12 · ≤365: 7 · ≤548: 3 |
| OpenSSF Scorecard | 15 | puntaje/10 × 15 (5 si no hay dato) |
| CI | 10 | verde 10 · pendiente 6 · rojo 2 · sin CI 0 |
| Licencia | 10 | permisiva OSI 10 · copyleft 8 · no reconocida 3 |
| Forks | 5 | escala logarítmica 5 → 5.000 |
| Releases | 5 | release en el último año 5 · alguna release 2 |
| Política de seguridad | 5 | `SECURITY.md` presente |
| Bot de dependencias | 5 | Dependabot o Renovate |
| Vulnerabilidades | −10 | según el check «Vulnerabilities» de Scorecard |

## Tiers

| Tier | Significado | Se muestra como |
| --- | --- | --- |
| **T0** | Indexado (pasa las exclusiones) | — |
| **T1** | Score ≥ 60 | «Buen candidato» |
| **T2** | Compila en sandbox en su SHA fijado y los escáneres (osv-scanner, gitleaks, semgrep) no hallaron problemas | «Verificado» |
| **T3** | T2 + revisión manual registrada en `top.yml` (`reviewed: true`) | «Verificado y revisado» |

Solo T2/T3 cuentan como «verificado». `verify` clona en el SHA fijado, instala y compila **sin secretos**; con
`--scanners-docker` usa imágenes fijadas de los escáneres. Es costoso: corre en local o por tandas rotativas
(`--rotate N`), nunca sobre todo el catálogo a la vez.

Las tandas no acumulan disco: cada clon (con `node_modules` y build) se borra al terminar su app (`--keep` lo
conserva), el espacio libre se mide **antes de cada app** (`--min-free-gb N`, por defecto 2) y la tanda se detiene
limpia si no alcanza; `--max-size-mb N` salta repos más grandes que N según GitHub (monorepos tipo supabase).
Ejemplo: `pnpm apps:verify --rotate 10 --scanners-docker --max-size-mb 300 --min-free-gb 6`.

## Formato

Los esquemas (Zod) están en `packages/catalog/src/schema.ts` e `index-format.ts`. `top.yml` es curado a mano (salvo el
SHA, que escribe `pin`). Los YAML por repo los regenera `build`: no los edites a mano.
