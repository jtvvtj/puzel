/**
 * Lo que una tarea no debe tocar y Git no guarda (datos, claves). Lo demás lo miden las versiones; esto no saldría en
 * ellas ni volvería al deshacer. Se cuida dos veces: el encierro lo monta solo para leer, y aquí se compara antes y
 * después de cada turno. Lo que haya cambiado igual (sin encierro, o moviendo la carpeta que lo tiene) se repone.
 *
 * Con qué comparar se guarda antes de lanzar en `<raíz>/.puzel/equipo/<id>/`, fuera de la app y solo para esta persona
 * (trae copias de claves): si se apaga el computador a la mitad, al volver se compara igual. Se borra al terminar el turno.
 */
import { createHash } from 'node:crypto'
import { chmodSync, closeSync, constants, copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeTarget } from '../add'
import { INTERNOS } from '../git'
import { escribirSeguro } from './cuaderno'
import { calza } from './pedidos'

/** Se arman solas al instalar o compilar, o son de Puzel: que cambien no dice nada. */
const APARTE = new Set<string>(['.git', 'node_modules', '.venv', 'venv', '__pycache__', '.next', '.turbo', 'dist', ...INTERNOS])
/** Hasta aquí se guarda una copia, para reponerlo. De algo más grande solo se sabe si cambió. */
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
/** Los archivos de la carpeta que no están en `guardados` y calzan con algo de `noTocar`. `alFallar`: una carpeta que no se deja leer. */
function sinGuardar(dir: string, guardados: Set<string>, noTocar: string[], alFallar?: (rel: string) => void): string[] {
  const xs: string[] = []
  const ver = (rel: string) => {
    let es
    try {
      es = readdirSync(join(dir, rel), { withFileTypes: true })
    } catch (e) {
      if (!alFallar) throw e
      return alFallar(rel)
    }
    for (const e of es) {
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

interface Uno { ruta: string; huella: string; modo: number; /** el nombre de su copia; null si es muy grande */ copia: string | null }
interface Base { version: string; noTocar: string[]; /** lo que calza y sí guarda Git: lo miden las versiones */ guardados: string[]; archivos: Uno[] }
/** Lo que se ha visto cambiar desde que se lanzó. */
export interface Visto { cambio: string[]; perdido: string[]; aparte: string }
export interface Cuidado {
  /** lo que el encierro monta solo para leer */
  montar: string[]
  /**
   * Qué ha cambiado desde entonces, ya repuesto: se puede llamar varias veces y suma. `perdido`: lo que no se pudo reponer.
   * `aparte`: la carpeta donde quedó lo que había, si se pidió apartarlo: entre que se apagó y ahora lo pudo cambiar la
   * persona, y eso no se pisa. Se anota antes de reponer: si se apaga justo ahí, al volver no parece que no pasó nada.
   */
  revisar: (apartar?: boolean) => Visto
  /** deja las copias de antes a mano, con sus nombres: algo no se pudo reponer o comparar. Devuelve la carpeta, '' si no había */
  dejarCopias: () => string
  /** ya se comparó y se anotó: las copias no quedan en el disco */
  olvidar: () => void
}
/** Dónde queda con qué comparar, fuera de la app. */
export const carpetaCuidado = (raiz: string, id: string) => join(raiz, '.puzel', 'equipo', id)
const limpiar = (en: string) => {
  rmSync(join(en, 'base.json'), { force: true })
  rmSync(join(en, 'copias'), { recursive: true, force: true })
  rmSync(join(en, 'visto.json'), { force: true })
  try {
    rmdirSync(en)
  } catch {} // no estaba, o hay algo apartado
}

function conBase(dir: string, en: string, b: Base, antes: Visto = { cambio: [], perdido: [], aparte: '' }): Cuidado {
  const { noTocar } = b
  const cambio = new Set(antes.cambio)
  const perdido = new Set(antes.perdido)
  let aparte = antes.aparte
  let sinDejar = false
  const visto = (): Visto => ({ cambio: [...cambio].sort(), perdido: [...perdido].sort(), aparte })
  const anota = () => escribirSeguro(join(en, 'visto.json'), visto())
  const enteros = noTocar.filter((r) => !r.includes('*') && !r.split('/').some((p) => APARTE.has(p)) && existsSync(join(dir, r)))
  return {
    // lo que se nombró entero va como carpeta o archivo; de los comodines, lo que Git no guarda
    montar: [...enteros, ...b.archivos.map((a) => a.ruta).filter((r) => !r.includes('\n') && !enteros.some((e) => calza(r, e)))].slice(0, MAX_MONTAR),
    olvidar: () => {
      // si no se pudieron dejar a mano, siguen donde están
      if (!sinDejar) limpiar(en)
    },
    dejarCopias: () => {
      const con = b.archivos.filter((a) => a.copia !== null && existsSync(join(en, 'copias', a.copia)))
      if (!con.length) return ''
      const a = join(en, `apartado-${Date.now()}-copias`)
      sinDejar = true
      try {
        for (const { ruta, copia } of con) {
          mkdirSync(dirname(join(a, ruta)), { recursive: true, mode: 0o700 })
          // la misma, con otro nombre: no ocupa más disco
          linkSync(join(en, 'copias', copia!), join(a, ruta))
        }
        sinDejar = false
        return a
      } catch {
        return join(en, 'copias')
      }
    },
    revisar: (apartar = false) => {
      if (!noTocar.length) return visto()
      const ahora = new Set(sinGuardar(dir, new Set(b.guardados), noTocar, (rel) => void perdido.add(rel || '.')))
      const eran = new Map(b.archivos.map((a) => [a.ruta, a]))
      const nuevos = [...ahora].filter((r) => !eran.has(r))
      const otros = b.archivos.filter((a) => {
        try {
          return !ahora.has(a.ruta) || huella(join(dir, a.ruta)) !== a.huella
        } catch {
          return true // no se deja leer
        }
      })
      const permisos = b.archivos.filter((a) => !otros.includes(a) && (lstatSync(join(dir, a.ruta)).mode & 0o777) !== a.modo)
      for (const r of [...nuevos, ...[...otros, ...permisos].map((a) => a.ruta)]) cambio.add(r)
      if (nuevos.length + otros.length + permisos.length === 0) {
        if (perdido.size) anota()
        return visto()
      }
      if (apartar) aparte ||= join(en, `apartado-${Date.now()}`)
      anota()
      // lo que hay ahora se copia fuera de la app antes de tocarlo. Si no se puede, no se toca
      const guarda = (r: string) => {
        if (!apartar) return
        const f = join(aparte, r)
        mkdirSync(dirname(f), { recursive: true, mode: 0o700 })
        // si ya había uno apartado (se apagó a la mitad), vale el primero
        if (!existsSync(f)) copyFileSync(join(dir, r), f, constants.COPYFILE_EXCL)
        chmodSync(f, 0o600)
      }
      const intenta = (r: string, f: () => void) => {
        try {
          f()
        } catch {
          perdido.add(r)
        }
      }
      // lo nuevo se quita: se hizo después
      for (const r of nuevos) intenta(r, () => (guarda(r), quitar(dir, r)))
      for (const a of permisos) intenta(a.ruta, () => chmodSync(safeTarget(dir, a.ruta), a.modo))
      for (const a of otros)
        intenta(a.ruta, () => {
          const copia = a.copia === null ? null : readFileSync(join(en, 'copias', a.copia))
          if (!copia || createHash('sha256').update(copia).digest('hex') !== a.huella) throw new Error('sin copia')
          const donde = safeTarget(dir, a.ruta)
          if (existsSync(donde)) {
            chmodSync(donde, 0o600)
            guarda(a.ruta)
            rmSync(donde)
          }
          mkdirSync(dirname(donde), { recursive: true })
          writeFileSync(donde, copia, { mode: a.modo, flag: 'wx' })
          chmodSync(donde, a.modo)
        })
      if (perdido.size) anota()
      return visto()
    },
  }
}
/** Antes de lanzar: anota cómo está lo que no se debe tocar. `en`: carpetaCuidado. */
export function cuidar(dir: string, en: string, version: string, guardados: Set<string>, noTocar: string[]): Cuidado {
  // de un turno que no se cerró bien: lo que vio cambiar no se borra
  if (existsSync(join(en, 'visto.json')) && existsSync(join(en, 'copias'))) renameSync(join(en, 'copias'), join(en, `apartado-${Date.now()}-copias`))
  limpiar(en)
  const b: Base = { version, noTocar, guardados: [...guardados].filter((r) => noTocar.some((p) => calza(r, p))), archivos: [] }
  if (!noTocar.length) return conBase(dir, en, b)
  mkdirSync(join(en, 'copias'), { recursive: true, mode: 0o700 })
  chmodSync(en, 0o700)
  let junto = 0
  for (const ruta of sinGuardar(dir, guardados, noTocar)) {
    const f = join(dir, ruta)
    const { size, mode } = lstatSync(f)
    const cabe = size <= MAX_UNO && junto + size <= MAX_TODO
    if (cabe) junto += size
    const copia = cabe ? String(b.archivos.length) : null
    if (copia) writeFileSync(join(en, 'copias', copia), readFileSync(f), { mode: 0o600, flag: 'wx' })
    b.archivos.push({ ruta, huella: huella(f), modo: mode & 0o777, copia })
  }
  // al final: si se corta antes, no hay base y se sabe
  escribirSeguro(join(en, 'base.json'), b)
  return conBase(dir, en, b)
}
/** Tras un reinicio: la de ese mismo turno. null: no hay con qué comparar. */
export function retomarCuidado(dir: string, en: string, version: string, noTocar: string[]): Cuidado | null {
  if (!noTocar.length) return conBase(dir, en, { version, noTocar, guardados: [], archivos: [] })
  try {
    const b = JSON.parse(readFileSync(join(en, 'base.json'), 'utf8')) as Base
    const sirve = b.version === version && JSON.stringify(b.noTocar) === JSON.stringify(noTocar) && Array.isArray(b.guardados) && Array.isArray(b.archivos)
    if (!sirve) return null
    const f = join(en, 'visto.json')
    // si está y no se deja leer, no se sabe qué pasó
    const v = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Visto) : undefined
    return !v || (Array.isArray(v.cambio) && Array.isArray(v.perdido) && typeof v.aparte === 'string') ? conBase(dir, en, b, v) : null
  } catch {
    return null
  }
}
