/**
 * El registro de los ataques, en `<app>/.puzel/ataques/` (contrato §5): `actual.json` (vivo, escritura atómica),
 * `intentos.jsonl` (una línea por intento), `<id>/informe.json` (el informe final archivado) y `fijas.json`
 * (los hallazgos que quedaron como pruebas fijas, para `comprobar` y el gate de publicar).
 */
import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { safeTarget } from '../add'
import type { AutorizacionPublicado, Hallazgo, Intento, ResumenAtaque } from './tipos'

export const ATAQUES = '.puzel/ataques'

const parse = <T>(t: string): T | null => {
  try {
    return JSON.parse(t) as T
  } catch {
    return null
  }
}
const leer = <T>(f: string): T | null => (existsSync(f) ? parse<T>(readFileSync(f, 'utf8')) : null)

/** Escritura atómica (tmp + rename) de un JSON del registro, siempre dentro de la app. */
export function escribirJson(dir: string, rel: string, x: unknown): string {
  const abs = safeTarget(dir, rel)
  mkdirSync(dirname(abs), { recursive: true })
  // un nombre que nadie pudo preparar antes: la app puede dejar un enlace donde sabe que se va a escribir
  const tmp = `${abs}.${randomBytes(6).toString('hex')}.tmp`
  try {
    writeFileSync(tmp, JSON.stringify(x, null, 2) + '\n', { flag: 'wx' })
    renameSync(tmp, abs)
  } finally {
    rmSync(tmp, { force: true })
  }
  return abs
}

/** El ataque vivo (lo lee la pantalla y la terminal). */
export function escribirActual(dir: string, r: ResumenAtaque): string {
  return escribirJson(dir, join(ATAQUES, 'actual.json'), r)
}

export function leerAtaque(dir: string): ResumenAtaque | null {
  const r = leer<ResumenAtaque>(join(resolve(dir), ATAQUES, 'actual.json'))
  if (!r || (r.estado !== 'corriendo' && r.estado !== 'preparando') || andando(r)) return r
  // se cerró Puzel o se apagó el computador a la mitad: nadie lo va a terminar
  return { ...r, estado: 'cortado', agentes: (r.agentes ?? []).map((a) => (a.estado === 'atacando' || a.estado === 'espera' ? { ...a, estado: a.intentos ? ('detenido' as const) : ('sin_probar' as const), ahora: '' } : a)) }
}

/** Los ataques que corre este mismo programa. */
export const deAqui = new Set<string>()
/** Cambia en cada encendido: tras un apagón, el mismo número de proceso puede ser hoy de otro programa. */
const encendido = (() => {
  try {
    return readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()
  } catch {
    return ''
  }
})()
export const esteProceso = () => ({ pid: process.pid, encendido })
function andando(r: ResumenAtaque): boolean {
  const { pid, encendido: vez } = r.proceso ?? {}
  if (!Number.isInteger(pid) || pid! <= 0 || vez !== encendido) return false
  if (pid === process.pid) return deAqui.has(r.id)
  try {
    process.kill(pid!, 0)
    return true
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM'
  }
}

export function leerInforme(dir: string, id: string): ResumenAtaque | null {
  return leer<ResumenAtaque>(join(resolve(dir), ATAQUES, id, 'informe.json'))
}

/** El último informe archivado (el más reciente), o el vivo si nunca terminó uno. */
export function ultimoInforme(dir: string): ResumenAtaque | null {
  const base = join(resolve(dir), ATAQUES)
  let mejor: ResumenAtaque | null = null
  let fecha = 0
  try {
    for (const e of readdirSync(base)) {
      const f = join(base, e, 'informe.json')
      if (!existsSync(f)) continue
      const m = statSync(f).mtimeMs
      if (m > fecha) {
        fecha = m
        mejor = leer<ResumenAtaque>(f)
      }
    }
  } catch {}
  return mejor ?? leerAtaque(dir)
}

/** Una línea por intento (append). */
export function anotarIntento(dir: string, i: Intento): void {
  const abs = safeTarget(dir, join(ATAQUES, 'intentos.jsonl'))
  mkdirSync(dirname(abs), { recursive: true })
  appendFileSync(abs, `${JSON.stringify(i)}\n`)
}

const RESULTADOS = new Set(['frenado', 'entro', 'cortado', 'error'])
export function leerIntentos(dir: string): Intento[] {
  const abs = join(resolve(dir), ATAQUES, 'intentos.jsonl')
  if (!existsSync(abs)) return []
  const out: Intento[] = []
  for (const l of readFileSync(abs, 'utf8').split('\n')) {
    if (!l.trim()) continue
    const j = parse<Record<string, unknown>>(l)
    if (j && typeof j.t === 'string' && typeof j.metodo === 'string' && typeof j.ruta === 'string' && typeof j.resultado === 'string' && RESULTADOS.has(j.resultado)) {
      out.push({ t: j.t, agente: String(j.agente ?? ''), metodo: j.metodo, ruta: j.ruta, resultado: j.resultado as Intento['resultado'], ...(typeof j.detalle === 'string' && j.detalle ? { detalle: j.detalle } : {}), ...(j.dePuzel === true ? { dePuzel: true as const } : {}) })
    }
  }
  return out
}

/** La autorización para mirar un sitio publicado: una línea por vez, en `autorizaciones.jsonl` (no se borra ni se pisa). */
export function anotarAutorizacion(dir: string, a: AutorizacionPublicado): void {
  const abs = safeTarget(dir, join(ATAQUES, 'autorizaciones.jsonl'))
  mkdirSync(dirname(abs), { recursive: true })
  appendFileSync(abs, `${JSON.stringify(a)}\n`)
}

/** El informe final, archivado por ataque. */
export function guardarInforme(dir: string, r: ResumenAtaque): string {
  return escribirJson(dir, join(ATAQUES, r.id, 'informe.json'), r)
}

/** Los hallazgos que quedaron como pruebas fijas: los corre `comprobar` al final y los revisa el gate de publicar. */
export function guardarFijas(dir: string, hs: Hallazgo[]): string {
  return escribirJson(dir, join(ATAQUES, 'fijas.json'), hs)
}

/** Identidad estable de un hallazgo entre ataques: su título y su evidencia (no su número, que puede cambiar). */
export const claveHallazgo = (h: Pick<Hallazgo, 'titulo' | 'evidencia'>): string => `${h.titulo}\n${h.evidencia}`

/** Suma hallazgos nuevos a las pruebas fijas sin borrar ni renumerar las de ataques anteriores (clave: título+evidencia). */
export function agregarFijas(dir: string, nuevas: Hallazgo[]): string {
  const ya = leerFijas(dir)
  const map = new Map<string, Hallazgo>(ya.map((h) => [claveHallazgo(h), h]))
  let max = ya.reduce((m, h) => Math.max(m, h.n), 0)
  for (const h of nuevas) {
    const k = claveHallazgo(h)
    if (!map.has(k)) map.set(k, { ...h, n: ++max })
  }
  return guardarFijas(dir, [...map.values()])
}

/** Un código de verificación de dominio estable (se guarda, para que coincida en cada intento). */
export function tokenDominio(dir: string, dominio: string): string {
  const rel = join(ATAQUES, 'dominios.json')
  const m = leer<Record<string, string>>(join(resolve(dir), rel)) ?? {}
  if (!m[dominio]) {
    m[dominio] = `puzel-verifica-${randomBytes(8).toString('hex')}`
    escribirJson(dir, rel, m)
  }
  return m[dominio]!
}

export function leerFijas(dir: string): Hallazgo[] {
  const j = leer<Hallazgo[]>(join(resolve(dir), ATAQUES, 'fijas.json'))
  return Array.isArray(j) ? j.filter((h) => h && typeof h.evidencia === 'string' && typeof h.titulo === 'string') : []
}

/** Pedirle al ataque que pare (lo ve quien lo corre, en este u otro proceso). */
export function pedirParar(dir: string): void {
  const abs = safeTarget(dir, join(ATAQUES, 'PARAR'))
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, new Date().toISOString())
}

export const pararon = (dir: string): boolean => existsSync(join(resolve(dir), ATAQUES, 'PARAR'))

export const borrarParar = (dir: string): void => {
  rmSync(safeTarget(dir, join(ATAQUES, 'PARAR')), { force: true })
}
