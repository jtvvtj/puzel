/**
 * Auditoría de los arquetipos de infra → `data/infra/AUDITORIA.md`: qué reglas descartaron qué (con ejemplos), cuántas
 * apps se agrupan, cuáles cambiaron de arquetipo respecto de una versión anterior y una muestra fija al azar de apps
 * con su evidencia, para revisar a mano. Sin red.
 *
 *   tsx src/infra-audit.ts [--antes ruta/arquetipos-anterior.json]
 */
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { appInfra, cluster, isDeployOnly, keyOf } from './infra-cluster'
import { extractFeatures } from './infra-features'
import { INFRA_FILES } from './infra-fetch'
import { CACHE_DIR, DATA_DIR, ROOT, readJson } from './paths'

type Row = { id: string; r: string; st: number; l: string | null; s?: string[]; p?: string[]; d?: string; lang?: string | null; k?: string }

const RULE_LABEL: Record<string, string> = {
  docker: 'docker-compose que no publica la app (solo dependencias de desarrollo o matriz de pruebas)',
  heroku: 'Procfile de desarrollo (foreman/overmind), no Heroku',
  netlify: 'netlify.toml que publica la documentación o el sitio',
  vercel: 'vercel.json que publica la documentación o el sitio',
  env: 'variables de .env.example en un bloque «opcional»',
  'varias-bases': 'app que admite varias bases: se cuenta solo la que nombra su URL de conexión (o la del compose)',
}

/** Generador pseudoaleatorio con semilla (la muestra es la misma en cada corrida). */
function seeded(seed: number) {
  let x = seed
  return () => ((x = (x * 1103515245 + 12345) % 2 ** 31), x / 2 ** 31)
}

async function main() {
  const argv = process.argv.slice(2)
  const antesPath = argv.includes('--antes') ? argv[argv.indexOf('--antes') + 1]! : null
  const rows = readJson<{ rows: Row[] }>(join(DATA_DIR, 'index.json'), { rows: [] }).rows
  const enriched = readJson<{ repos: Record<string, { rootFiles?: string[] | null; deps?: string[] | null }> }>(join(CACHE_DIR, 'enriched.json'), { repos: {} })
  const byLower = new Map(Object.entries(enriched.repos).map(([k, v]) => [k.toLowerCase(), v]))
  const texts = readJson<Record<string, Record<string, string>>>(INFRA_FILES, {})

  const rules = new Map<string, { n: number; ej: string[] }>()
  const apps = []
  const evidenceOf = new Map<string, Record<string, string>>()
  let noWeb = 0
  let deployOnly = 0
  for (const r of rows) {
    const e = byLower.get(r.r.toLowerCase())
    const x = extractFeatures({ rootFiles: e?.rootFiles, deps: e?.deps, stack: r.s, language: r.lang, files: texts[r.id] }, { skipOptionalEnv: true })
    const seenRules = new Set<string>()
    for (const k of Object.keys(x.descartes)) {
      const rule = k.startsWith('env:') ? 'env' : k.startsWith('varias-bases:') ? 'varias-bases' : k
      if (seenRules.has(rule)) continue
      seenRules.add(rule)
      const cur = rules.get(rule) ?? { n: 0, ej: [] }
      cur.n++
      if (cur.ej.length < 5) cur.ej.push(`${r.r} (${x.descartes[k]})`)
      rules.set(rule, cur)
    }
    const hasHost = x.features.some((f) => f.startsWith('host:'))
    const a = appInfra(r, x.features)
    if (hasHost && !a) {
      if (isDeployOnly(r.r.split('/')[1] ?? '', x.features, r.d)) deployOnly++
      else noWeb++
    }
    if (a) {
      apps.push(a)
      evidenceOf.set(a.id, x.evidence)
    }
  }
  const groups = cluster(apps)
  const appOf = new Map<string, string>()
  for (const [k, members] of groups) for (const m of members) appOf.set(m.id, k)
  const fused = [...groups.entries()].reduce((n, [k, ms]) => n + ms.filter((m) => keyOf(m) !== k).length, 0)

  const lines: string[] = [
    '# Auditoría de los arquetipos de infraestructura',
    '',
    `Generada el ${new Date().toISOString().slice(0, 10)} con \`pnpm --filter @puzel/catalog exec tsx src/infra-audit.ts\`. Sin red: usa la configuración ya leída de cada repo.`,
    '',
    '## Resumen',
    '',
    `- Apps del catálogo: ${rows.length}. Con hosting detectado y web/servidor: **${apps.length}**, en **${groups.size} arquetipos**.`,
    `- Fundidas con un grupo parecido (mismo hosting y familia): ${fused}. Sin arquetipo: ${groups.sueltas?.length ?? 0} (toda app con infra real entra en alguno; un hosting sin grupos grandes forma el suyo).`,
    `- Con hosting pero que no son web ni servidor (CLI, escritorio, móvil), fuera de los arquetipos: ${noWeb}. Siguen en el catálogo.`,
    `- Repos solo de infraestructura (charts de Helm, providers de Terraform, GitOps, recetas de compose), fuera de los arquetipos: ${deployOnly}.`,
    '- Ninguna app se borra del catálogo: las reglas solo deciden qué cuenta como infraestructura de la app.',
    '',
    '## Reglas de ruido (cuántas apps tocó cada una)',
    '',
    '| Regla | Apps | Ejemplos |',
    '|---|---|---|',
    ...[...rules.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `| ${RULE_LABEL[k] ?? k} | ${v.n} | ${v.ej.slice(0, 3).join('; ')} |`),
  ]

  if (antesPath && existsSync(antesPath)) {
    const antes = readJson<{ appArquetipo: Record<string, string>; arquetipos: unknown[] }>(antesPath, { appArquetipo: {}, arquetipos: [] })
    const slug = (k: string) => k.replace(/[|+:]/g, '-').replace(/-+/g, '-').replace(/-$/, '')
    const before = new Map(Object.entries(antes.appArquetipo))
    let changed = 0
    let gone = 0
    for (const [id, a] of before) {
      const now = appOf.get(id)
      if (!now) gone++
      else if (slug(now) !== a) changed++
    }
    lines.push('', '## Antes y después', '', `- Arquetipos: ${antes.arquetipos.length} → ${groups.size}.`, `- Apps agrupadas: ${before.size} → ${apps.length - (groups.sueltas?.length ?? 0)} (${gone} salieron de los arquetipos; ${changed} cambiaron de arquetipo).`)
  }

  const watch = ['zed-industries/zed', 'blakeblackshear/frigate', 'beekeeper-studio/beekeeper-studio', 'slidevjs/slidev', 'SkBlaz/py3plex', 'awesome-shadcn-ui', 'outline/outline', 'coollabsio/coolify', 'bagisto/bagisto']
  lines.push('', '## Casos revisados a mano', '', '| Repo | Arquetipo ahora |', '|---|---|')
  for (const w of watch) {
    const r = rows.find((x) => x.r.toLowerCase().endsWith(w.toLowerCase()))
    if (r) lines.push(`| ${r.r} | ${appOf.get(r.id) ?? '— (sin arquetipo)'} |`)
  }

  lines.push(
    '',
    '## Límites conocidos (revisión a mano del 15-dic-2026)',
    '',
    '- Librerías y herramientas que publican su **demo o documentación** con el mismo archivo que usaría una app (p. ej. Lighthouse, Plate y Payload en Vercel/Cloudflare): sin leer su código no se distinguen de una app publicada. Pesan poco: el arquetipo se compara como grupo.',
    '- Plantillas que usan Docker solo para verse en local pero construyen una imagen (p. ej. al-folio): cuentan como «en un VPS».',
    '- Una app que lee una variable opcional en su código (p. ej. el Redis de Upstash de un backend que nunca lo activó) cuenta como que usa ese servicio.',
    '- Los `.env.example` sin comentarios no permiten saber qué es opcional: todo lo declarado cuenta (solo en el catálogo; en tu proyecto, Puzel verifica el código).',
  )

  const rnd = seeded(20261215)
  const sample = [...apps].sort((a, b) => a.id.localeCompare(b.id)).map((a) => ({ a, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, 40).map((x) => x.a)
  lines.push('', '## Muestra fija al azar (40 apps) para revisar a mano', '', '| Repo | Arquetipo | Evidencia |', '|---|---|---|')
  for (const a of sample) {
    const ev = evidenceOf.get(a.id) ?? {}
    const txt = Object.entries(ev).filter(([f]) => !f.startsWith('fw:')).map(([f, w]) => `${f} ← ${w}`).join('; ').replace(/\|/g, '/').slice(0, 220)
    lines.push(`| ${a.repo} | ${appOf.get(a.id) ?? '—'} | ${txt} |`)
  }
  writeFileSync(join(ROOT, 'data', 'infra', 'AUDITORIA.md'), lines.join('\n') + '\n')
  console.log(lines.slice(4, 30).join('\n'))
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
