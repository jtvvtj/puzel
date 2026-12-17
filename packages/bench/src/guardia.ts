/**
 * Guardia para los scripts que reescriben corridas.csv entero (reevaluar, recalcular-piezas): si hay un runner del
 * benchmark corriendo, el CSV que reescriben pisaría las filas que el runner agregue entretanto.
 */
import { readFileSync, readdirSync } from 'node:fs'

/** PIDs de procesos `tsx src/run.ts` (el runner) que no son este proceso. Lee /proc; fuera de Linux, ninguno. */
export function runnersActivos(): number[] {
  let pids: string[]
  try {
    pids = readdirSync('/proc').filter((p) => /^\d+$/.test(p))
  } catch {
    return []
  }
  const out: number[] = []
  for (const p of pids) {
    if (Number(p) === process.pid) continue
    try {
      const cmd = readFileSync(`/proc/${p}/cmdline`, 'utf8').split('\0')
      if (cmd.some((a) => /(^|\/)src\/run\.ts$/.test(a)) && !cmd.includes('--list')) out.push(Number(p))
    } catch {
      // el proceso terminó entre listar y leer
    }
  }
  return out
}

/** Corta el script si hay un runner activo (con --dry-run no hace falta: no escribe). */
export function exigirSinRunner(dry: boolean): void {
  if (dry) return
  const activos = runnersActivos()
  if (activos.length) {
    console.error(`✖ Hay un benchmark corriendo (pid ${activos.join(', ')}): reescribir corridas.csv ahora pisaría sus filas. Espera a que termine o usa --dry-run.`)
    process.exit(3)
  }
}
