/**
 * CLONE — clona repos del catálogo en vendor-apps/<owner>__<repo> (gitignored) en el SHA fijado.
 *   pnpm apps:clone <id|owner/repo> [...más] [--min-free-gb 2]
 *   pnpm apps:clone --top [--limit 10]
 * El SHA sale de data/apps/top.yml (fijado con `pin`) o, si no es top, del headSha del YAML.
 * Lo que quedó en disco se registra en vendor-apps/clone-lock.json.
 */
import { DEFAULT_MIN_FREE, cloneAt, recordClone, resolveTarget } from '../src/clone'
import { readTop } from '../src/entry'
import { log, parseArgs } from '../src/paths'

function main() {
  const { flags, positional } = parseArgs()
  let ids = positional
  if (flags.top) ids = readTop().apps.map((a) => a.id)
  if (flags.limit) ids = ids.slice(0, Number(flags.limit))
  if (!ids.length) {
    console.error('Uso: pnpm apps:clone <id|owner/repo> …  |  pnpm apps:clone --top [--limit N] [--min-free-gb 2]')
    process.exit(2)
  }
  const minFreeBytes = flags['min-free-gb'] ? Number(flags['min-free-gb']) * 1024 ** 3 : DEFAULT_MIN_FREE
  let ok = 0
  const failed: string[] = []
  for (const id of ids) {
    try {
      const t = resolveTarget(id)
      cloneAt(t, { log, minFreeBytes })
      recordClone(t)
      ok++
    } catch (e) {
      failed.push(id)
      const msg = (e as Error).message.split('\n')[0] ?? ''
      console.error(`  ✖ ${id}: ${msg}`)
      if (msg.startsWith('disco casi lleno')) break
    }
  }
  log(`✔ clone: ${ok}/${ids.length} listos${failed.length ? ` · fallaron: ${failed.join(', ')}` : ''}`)
  if (failed.length) process.exitCode = 1
}

main()
