/**
 * CLONE — clona repos del catálogo en vendor-apps/<owner>__<repo> (gitignored) en el SHA fijado.
 *   pnpm apps:clone <id|owner/repo> [...más]
 *   pnpm apps:clone --top [--limit 10]
 */
import { cloneAt, resolveTarget } from '../src/clone'
import { readTop } from '../src/entry'
import { log, parseArgs } from '../src/paths'

function main() {
  const { flags, positional } = parseArgs()
  let ids = positional
  if (flags.top) ids = readTop().apps.map((a) => a.id)
  if (flags.limit) ids = ids.slice(0, Number(flags.limit))
  if (!ids.length) {
    console.error('Uso: pnpm apps:clone <id|owner/repo> …  |  pnpm apps:clone --top [--limit N]')
    process.exit(2)
  }
  let ok = 0
  const failed: string[] = []
  for (const id of ids) {
    try {
      cloneAt(resolveTarget(id), log)
      ok++
    } catch (e) {
      failed.push(id)
      console.error(`  ✖ ${id}: ${(e as Error).message.split('\n')[0]}`)
    }
  }
  log(`✔ clone: ${ok}/${ids.length} listos${failed.length ? ` · fallaron: ${failed.join(', ')}` : ''}`)
  if (failed.length) process.exitCode = 1
}

main()
