/**
 * Un solo Puzel lleva el trabajo de una app. Con dos ventanas del motor, o si el motor se cayó y la IA que había lanzado
 * sigue viva, habría dos IA en la misma carpeta. El candado dice qué proceso lo lleva y qué IA lanzó; se reconocen por su
 * número y por cuándo partieron, porque el sistema reusa los números.
 */
import { linkSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname, join } from 'node:path'

interface Proceso { pid: number; inicio: string }
interface Candado { motor: Proceso; agente?: Proceso }
const archivo = (raiz: string, id: string) => join(raiz, '.puzel', 'equipo', `${id}.candado`)

/** Cuándo partió (en Linux, el campo 22 de /proc/<pid>/stat). '' si ya no está. */
function inicioDe(pid: number): string {
  try {
    const s = readFileSync(`/proc/${pid}/stat`, 'utf8')
    const campos = s.slice(s.lastIndexOf(')') + 2).split(' ')
    // terminado y sin recoger: ya no hace nada
    return campos[0] === 'Z' ? '' : (campos[19] ?? '')
  } catch {
    return ''
  }
}
const vive = (p: Proceso | undefined) => !!p && p.pid > 1 && p.inicio !== '' && inicioDe(p.pid) === p.inicio
const proceso = (pid: number): Proceso => ({ pid, inicio: inicioDe(pid) })
const leer = (f: string): { texto: string; c: Candado | null } | null => {
  let texto: string
  try {
    texto = readFileSync(f, 'utf8')
  } catch {
    return null
  }
  try {
    return { texto, c: JSON.parse(texto) as Candado }
  } catch {
    return { texto, c: null }
  }
}

/** false: lo lleva otro Puzel que sigue abierto. Si el de antes murió, cierra la IA que dejó y espera a que no quede. */
export async function tomarCandado(raiz: string, id: string): Promise<boolean> {
  const f = archivo(raiz, id)
  mkdirSync(dirname(f), { recursive: true })
  const mio = `${f}.${process.pid}-${randomBytes(4).toString('hex')}`
  writeFileSync(mio, JSON.stringify({ motor: proceso(process.pid) } satisfies Candado), { mode: 0o600 })
  try {
    for (let i = 0; i < 3; i++) {
      try {
        // con contenido desde el primer momento, y falla si ya hay uno
        linkSync(mio, f)
        return true
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      }
      const de = leer(f)
      if (!de) continue
      if (vive(de.c?.motor)) return false
      const suelta = de.c?.agente
      if (vive(suelta)) {
        try {
          process.kill(-suelta!.pid, 'SIGKILL')
        } catch {}
        for (let n = 0; n < 50 && vive(suelta); n++) await new Promise((ok) => setTimeout(ok, 100))
        if (vive(suelta)) return false
      }
      // se aparta el viejo; si justo otro Puzel ya lo había cambiado por el suyo, se le devuelve
      const viejo = `${mio}.viejo`
      try {
        renameSync(f, viejo)
      } catch {
        continue
      }
      const era = leer(viejo)
      try {
        if (era?.texto !== de.texto) {
          linkSync(viejo, f)
          return false
        }
      } finally {
        rmSync(viejo, { force: true })
      }
    }
    return false
  } finally {
    rmSync(mio, { force: true })
  }
}
/** ¿Lo lleva otro Puzel abierto? Entonces aquí no se escribe nada. */
export function loLlevaOtro(raiz: string, id: string): boolean {
  const m = leer(archivo(raiz, id))?.c?.motor
  return vive(m) && m!.pid !== process.pid
}
/** Qué IA está trabajando, por si el motor se cae. */
export function anotarAgente(raiz: string, id: string, pid: number | null) {
  const f = archivo(raiz, id)
  const tmp = `${f}.${process.pid}.tmp`
  writeFileSync(tmp, JSON.stringify({ motor: proceso(process.pid), ...(pid ? { agente: proceso(pid) } : {}) } satisfies Candado), { mode: 0o600 })
  renameSync(tmp, f)
}
export function soltarCandado(raiz: string, id: string) {
  const f = archivo(raiz, id)
  if (leer(f)?.c?.motor?.pid === process.pid) rmSync(f, { force: true })
}
