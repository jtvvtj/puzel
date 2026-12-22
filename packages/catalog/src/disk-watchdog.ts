/**
 * Vigía de disco DURANTE la verificación. La guardia de `runVerifyBatch` mide solo antes de cada app, y un build
 * grande (openstatus) llenó C: en pleno build. Este vigía corre aparte (el proceso principal queda bloqueado en
 * `spawnSync`) y, si el disco baja del límite, mata solo los contenedores de la verificación (`puzel-verify-*`):
 * el build falla, el clon se borra y la guardia de la siguiente app detiene la tanda. Nunca toca otros contenedores.
 */
import { spawn } from 'node:child_process'

export const WATCHDOG_PREFIX = 'puzel-verify-'

/** Límite del vigía: la mitad del mínimo de la tanda, pero nunca menos de 2 GiB. */
export function watchdogLimit(minFreeBytes: number): number {
  return Math.max(2 * 1024 ** 3, Math.floor(minFreeBytes / 2))
}

/** Script bash del vigía (puro, para testearlo). `paths` son los discos a vigilar; manda el más lleno. */
export function watchdogScript(paths: string[], limitBytes: number, intervalSec = 10): string {
  const quoted = paths.map((p) => `'${p.replace(/'/g, `'\\''`)}'`).join(' ')
  return [
    `limit=${Math.floor(limitBytes)}`,
    `while sleep ${intervalSec}; do`,
    `  free=$(df --output=avail -B1 ${quoted} 2>/dev/null | tail -n +2 | tr -d " " | sort -n | head -1)`,
    '  [ -z "$free" ] && continue',
    '  if [ "$free" -lt "$limit" ]; then',
    `    ids=$(docker ps -q --filter 'name=^${WATCHDOG_PREFIX}')`,
    '    if [ -n "$ids" ]; then',
    `      echo "    🛑 vigía de disco: $((free / 1048576)) MiB libres < $((limit / 1048576)) MiB; detengo los contenedores ${WATCHDOG_PREFIX}*" >&2`,
    '      docker kill $ids >/dev/null 2>&1',
    '    fi',
    '  fi',
    'done',
  ].join('\n')
}

/** Arranca el vigía; devuelve cómo detenerlo. Sin rutas que vigilar no hace nada. */
export function startDiskWatchdog(paths: string[], minFreeBytes: number, env: Record<string, string>): () => void {
  if (!paths.length) return () => {}
  const child = spawn('bash', ['-c', watchdogScript(paths, watchdogLimit(minFreeBytes))], { stdio: ['ignore', 'ignore', 'inherit'], env })
  child.unref()
  return () => {
    child.kill('SIGTERM')
  }
}
