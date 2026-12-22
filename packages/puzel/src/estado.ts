/**
 * Estado del puzzle de un proyecto (`.puzel/estado.json`). Lo escribe Puzel, no el usuario:
 * - el pedido y sus ranuras (sin ellas no se sabe qué falta),
 * - el sha256 de cada archivo de pieza tal como se encajó (sin eso no se sabe qué cambió después).
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeTarget } from './add'

export const ESTADO_FILE = '.puzel/estado.json'

export interface Ranura {
  id: string
  label: string
  /** plano al que pertenece (landing, dashboard…) o null si se pidió suelta */
  plano: string | null
  /** pieza que la llena (null: hueco o escrita a mano) */
  pieza: string | null
  /** búsqueda y categorías para sugerir piezas si queda vacía */
  query: string
  categories?: string[]
}

export interface Estado {
  version: 1
  /** pedidos que armaron el puzzle, en orden */
  pedidos: string[]
  ranuras: Ranura[]
  /** ruta relativa → pieza y sha256 del contenido escrito por Puzel */
  archivos: Record<string, { pieza: string; sha: string }>
  /** reglas de calidad comprobadas (número → resultado de la última vez) */
  reglas?: Record<number, EstadoRegla>
  /** pruebas fijas de seguridad (hallazgos de ataques, número del hallazgo → resultado) */
  ataquesFijos?: Record<number, EstadoRegla>
}
export interface EstadoRegla {
  estado: 'cumple' | 'falta' | 'no_comprobada'
  detalle: string
  /** huella del código con que se comprobó */
  version: string
  /** alguna vez cumplió (para avisar si se rompe) */
  cumplio: boolean
  /** veces seguidas que falló por lo mismo, para no dar vueltas sin fin */
  veces?: number
}

export const sha = (content: string | Buffer) => createHash('sha256').update(content).digest('hex')

/** Copia de cada archivo tal como se encajó, por su sha (para contar líneas cambiadas sin git). */
export const ORIGINALES_DIR = '.puzel/originales'

export function saveOriginal(dir: string, content: string) {
  const rel = `${ORIGINALES_DIR}/${sha(content)}`
  const abs = safeTarget(dir, rel)
  if (existsSync(abs)) return
  mkdirSync(dirname(abs), { recursive: true })
  safeTarget(dir, rel)
  writeFileSync(abs, content)
}

export function originalOf(dir: string, hash: string): string | null {
  if (!/^[a-f0-9]{64}$/.test(hash)) return null
  const p = join(dir, ORIGINALES_DIR, hash)
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

export function readEstado(dir: string): Estado | null {
  const p = join(dir, ESTADO_FILE)
  if (!existsSync(p)) return null
  try {
    const e = JSON.parse(readFileSync(p, 'utf8')) as Partial<Estado>
    return { version: 1, pedidos: e.pedidos ?? [], ranuras: e.ranuras ?? [], archivos: e.archivos ?? {}, ...(e.reglas ? { reglas: e.reglas } : {}), ...(e.ataquesFijos ? { ataquesFijos: e.ataquesFijos } : {}) }
  } catch {
    return null
  }
}

export function writeEstado(dir: string, e: Estado) {
  const abs = safeTarget(dir, ESTADO_FILE)
  mkdirSync(dirname(abs), { recursive: true })
  safeTarget(dir, ESTADO_FILE)
  writeFileSync(abs, JSON.stringify(e, null, 2) + '\n')
}

/** Lee, cambia y guarda (crea el estado si no existía). */
export function updateEstado(dir: string, fn: (e: Estado) => void): Estado {
  const e = readEstado(dir) ?? { version: 1, pedidos: [], ranuras: [], archivos: {} }
  fn(e)
  writeEstado(dir, e)
  return e
}

/** Suma ranuras sin repetir: las que ya estaban conservan su pieza salvo que llegue una nueva. */
export function mergeRanuras(e: Estado, nuevas: Ranura[]) {
  for (const r of nuevas) {
    const prev = e.ranuras.find((x) => x.id === r.id)
    if (!prev) e.ranuras.push(r)
    else if (r.pieza) prev.pieza = r.pieza
  }
}
