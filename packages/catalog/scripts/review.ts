/**
 * pnpm apps:review <id> [--keep]
 * Clona la app en el SHA de su última verificación y escribe en la carpeta temporal del sistema (o --out <dir>) un informe con cada
 * hallazgo pendiente y su código, más borradores de revisión. El clon se borra al terminar salvo --keep.
 * Las revisiones las decide una persona: el borrador trae `reason: TODO` y no se acepta sin motivo real.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { resolveTarget } from '../src/clone'
import { readEntry } from '../src/entry'
import { log, VENDOR_DIR } from '../src/paths'
import { reviewReport } from '../src/review'
import { realVerifyEnv } from '../src/verify-env'

const args = process.argv.slice(2).filter((a) => a !== '--')
const keep = args.includes('--keep')
const outIdx = args.indexOf('--out')
const outDir = outIdx >= 0 ? args[outIdx + 1]! : join(process.env.TMPDIR ?? '/tmp', 'puzel-review')
const id = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out')
if (!id) {
  console.error('Uso: pnpm apps:review <id> [--keep] [--out <dir>]')
  process.exit(1)
}
const entry = readEntry(id)
if (!entry?.verify) {
  console.error(`${id}: sin verificación previa (corre apps:verify primero)`)
  process.exit(1)
}
const t = { ...resolveTarget(id), sha: entry.verify.sha }
const dir = realVerifyEnv({}, log).clone(t)
try {
  const r = reviewReport(id, entry.verify, (p) => {
    try {
      return readFileSync(join(dir, p), 'utf8')
    } catch {
      return null
    }
  })
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, `${id}.md`), r.text)
  if (r.sgDraft) writeFileSync(join(outDir, `${id}.semgrep.yml`), r.sgDraft)
  if (r.osvDraft) writeFileSync(join(outDir, `${id}.osv.yml`), r.osvDraft)
  log(`${id}: ${r.pending} pendientes → ${join(outDir, `${id}.md`)}`)
} finally {
  if (!keep) rmSync(join(VENDOR_DIR, t.id), { recursive: true, force: true })
}
