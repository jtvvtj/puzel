/**
 * Lo que una tarea no debe tocar y Git no guarda (datos, claves). Lo demás lo miden las versiones; esto no saldría en
 * ellas ni volvería al deshacer. Se cuida dos veces: el encierro lo monta solo para leer, y aquí se compara antes y
 * después de cada turno. Lo que haya cambiado igual (sin encierro, o moviendo la carpeta que lo tiene) se repone.
 */
import { createHash } from 'node:crypto'
import { chmodSync, closeSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeTarget } from '../add'
import { INTERNOS } from '../git'
import { calza } from './pedidos'

/** Se arman solas al instalar o compilar, o son de Puzel: que cambien no dice nada. */
const APARTE = new Set<string>(['.git', 'node_modules', '.venv', 'venv', '__pycache__', '.next', '.turbo', 'dist', ...INTERNOS])
/** Hasta aquí se guarda en memoria, para reponerlo. De algo más grande solo se sabe si cambió. */
const MAX_UNO = 2_000_000
const MAX_TODO = 40_000_000
const MAX_MONTAR = 200

function huella(f: string): string {
  const h = createHash('sha256')
  const d = openSync(f, 'r')
  try {
    const b = Buffer.alloc(1 << 20)
    for (let n; (n = readSync(d, b)) > 0; ) h.update(b.subarray(0, n))
  } finally {
    closeSync(d)
  }
  return h.digest('hex')
}
/** Los archivos de la carpeta que no están en `guardados` y calzan con algo de `noTocar`. */
function sinGuardar(dir: string, guardados: Set<string>, noTocar: string[]): string[] {
  const xs: string[] = []
  const ver = (rel: string) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name
      if (APARTE.has(e.name)) continue
      if (e.isDirectory()) ver(r)
      else if (e.isFile() && !guardados.has(r) && noTocar.some((p) => calza(r, p))) xs.push(r)
    }
  }
  ver('')
  return xs
}

/** El archivo, y las carpetas que queden vacías por eso. */
function quitar(dir: string, rel: string) {
  rmSync(safeTarget(dir, rel), { force: true })
  try {
    for (let d = dirname(rel); d !== '.'; d = dirname(d)) rmdirSync(join(dir, d))
  } catch {} // tiene algo más
}

export interface Cuidado {
  /** lo que el encierro monta solo para leer */
  montar: string[]
  /** qué cambió desde entonces, ya repuesto. `perdido`: lo que no se pudo reponer */
  revisar: () => { cambio: string[]; perdido: string[] }
}
export function cuidar(dir: string, guardados: Set<string>, noTocar: string[]): Cuidado {
  const antes = new Map<string, { huella: string; modo: number; copia: Buffer | null }>()
  let junto = 0
  for (const r of noTocar.length ? sinGuardar(dir, guardados, noTocar) : []) {
    const f = join(dir, r)
    const { size, mode } = lstatSync(f)
    const cabe = size <= MAX_UNO && junto + size <= MAX_TODO
    if (cabe) junto += size
    antes.set(r, { huella: huella(f), modo: mode & 0o777, copia: cabe ? readFileSync(f) : null })
  }
  // lo que se nombró entero va como carpeta o archivo; de los comodines, lo que Git no guarda
  const enteros = noTocar.filter((r) => !r.includes('*') && !r.includes('\n') && !r.split('/').some((p) => APARTE.has(p)) && existsSync(join(dir, r)))
  return {
    montar: [...enteros, ...[...antes.keys()].filter((r) => !r.includes('\n') && !enteros.some((e) => calza(r, e)))].slice(0, MAX_MONTAR),
    revisar: () => {
      const cambio: string[] = []
      const perdido: string[] = []
      if (!noTocar.length) return { cambio, perdido }
      const ahora = new Set(sinGuardar(dir, guardados, noTocar))
      // lo nuevo se quita: se hizo en este turno
      for (const r of ahora) if (!antes.has(r)) (cambio.push(r), quitar(dir, r))
      for (const [r, a] of antes) {
        if (ahora.has(r) && huella(join(dir, r)) === a.huella) continue
        cambio.push(r)
        try {
          if (!a.copia) throw new Error('grande')
          const f = safeTarget(dir, r)
          mkdirSync(dirname(f), { recursive: true })
          writeFileSync(f, a.copia, { mode: a.modo })
          chmodSync(f, a.modo)
        } catch {
          perdido.push(r)
        }
      }
      return { cambio: cambio.sort(), perdido }
    },
  }
}
