/**
 * REFRESH — pipeline completo: discover → enrich (+Scorecard) → score/tier → build.
 *   pnpm catalog:refresh [--limit N] [--no-scorecard] [--skip discover,enrich]
 * No re-fija SHAs del top (eso es `pin`, explícito) ni corre verify (costoso; ver docs/catalog.md).
 */
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { PKG_DIR, log, parseArgs } from '../src/paths'

const { flags } = parseArgs()
const skip = new Set(typeof flags.skip === 'string' ? flags.skip.split(',') : [])
const pass = (names: string[]) => names.flatMap((n) => (flags[n] === undefined ? [] : flags[n] === true ? [`--${n}`] : [`--${n}`, String(flags[n])]))

const steps: [string, string[]][] = [
  ['discover', pass(['limit', 'only', 'merge'])],
  ['enrich', pass(['limit', 'no-scorecard', 'no-osv', 'osv-limit', 'stale-hours', 'batch', 'concurrency'])],
  ['score', []],
  ['build', []],
]

const t0 = Date.now()
for (const [step, args] of steps) {
  if (skip.has(step)) {
    log(`⤼ ${step} (omitido)`)
    continue
  }
  const r = spawnSync(process.execPath, ['--import', 'tsx', join(PKG_DIR, 'scripts', `${step}.ts`), ...args], { stdio: 'inherit', cwd: PKG_DIR })
  if (r.status !== 0) {
    console.error(`✖ refresh: falló el paso «${step}» (código ${r.status})`)
    process.exit(r.status ?? 1)
  }
}
log(`✔ refresh completo en ${Math.round((Date.now() - t0) / 1000)}s`)
