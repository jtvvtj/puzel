/**
 * Precarga para los importers (`node --import tsx --import ./fetch-lock-hook.ts importer.ts`): fija la versión de lo
 * que se descarga de la fuente del autor. Cada respuesta se registra con su sha256 en `PUZEL_FETCH_LOCK`:
 *   - primera descarga: graba el hash (confianza en el primer uso);
 *   - siguientes: si el contenido cambió, avisa «cambió en la fuente» y lo anota en `PUZEL_FETCH_CHANGES` (JSON).
 * Solo mira las URLs de la fuente (`PUZEL_FETCH_HOSTS`, separados por coma). No se fijan los índices (registry.json,
 * index.json: cambian cada vez que el autor publica algo nuevo) ni la API de GitHub.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const lockPath = process.env.PUZEL_FETCH_LOCK
const hosts = (process.env.PUZEL_FETCH_HOSTS ?? '').split(',').filter(Boolean)
const changesPath = process.env.PUZEL_FETCH_CHANGES

if (lockPath) {
  const lock: Record<string, string> = existsSync(lockPath) ? (JSON.parse(readFileSync(lockPath, 'utf8')) as Record<string, string>) : {}
  const changed: string[] = []
  const original = globalThis.fetch
  globalThis.fetch = async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const res = await original(input, init)
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (!res.ok || !hosts.some((h) => new URL(url).host === h) || /\/(registry|index)\.json$/.test(new URL(url).pathname)) return res
    const body = await res.clone().arrayBuffer()
    const hash = createHash('sha256').update(Buffer.from(body)).digest('hex')
    if (lock[url] && lock[url] !== hash) {
      changed.push(url)
      console.warn(`⚠ cambió en la fuente desde la versión fijada: ${url}`)
    }
    lock[url] = hash
    return res
  }
  process.on('exit', () => {
    const sorted = Object.fromEntries(Object.entries(lock).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(lockPath, JSON.stringify(sorted, null, 2) + '\n')
    if (changesPath) writeFileSync(changesPath, JSON.stringify(changed))
  })
}
