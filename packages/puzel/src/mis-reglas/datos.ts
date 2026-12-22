/**
 * Las reglas de la persona, en `<raíz del taller>/.puzel/mis-reglas.json`, y lo último que dio cada una en cada app, en
 * `mis-reglas-resultados.json`. Los dos fuera de las carpetas de las apps: ni la app ni la IA los alcanzan.
 *
 * Cada vez que se guarda queda también una copia. Si el archivo se daña se usa la copia, y el dañado se aparta con otro
 * nombre al guardar de nuevo: nunca se pisa.
 */
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { abiertas } from '../abiertas'
import { t as tr } from '../idioma'
import { enPalabras, huellaPrueba, leerForma } from './forma'
import type { Alcance, EstadoMiRegla, FormaPrueba, MiRegla, ModoRegla } from './tipos'

export const MAX_TEXTO = 500
export const MAX_REGLAS = 100
/** Entre todas: van enteras en cada pedido a la IA, y un pedido tiene un largo máximo. */
export const MAX_LETRAS = 24_000

/** Algo que se le dice a la persona tal cual. */
export class NoSeGuarda extends Error {}

/** Nombres que ya usa Puzel en `<raíz>/.puzel/<id>.json`: una app con ese id escribiría encima. */
export const RESERVADOS = /^mis-reglas(-|$)/

const guarda = (raiz: string, f: string) => join(raiz, '.puzel', f)
const archivo = (raiz: string) => guarda(raiz, 'mis-reglas.json')
const copia = (raiz: string) => guarda(raiz, 'mis-reglas.copia.json')
const deResultados = (raiz: string) => guarda(raiz, 'mis-reglas-resultados.json')

function escribir(f: string, x: unknown) {
  mkdirSync(dirname(f), { recursive: true })
  const tmp = `${f}.${process.pid}-${randomBytes(4).toString('hex')}.tmp`
  try {
    writeFileSync(tmp, JSON.stringify(x, null, 2), { mode: 0o600 })
    renameSync(tmp, f)
  } finally {
    rmSync(tmp, { force: true })
  }
}

/** Lo que se guarda de una prueba: las palabras se arman cada vez, en el idioma de ahora. */
interface Guardada extends Omit<MiRegla, 'prueba'> { prueba?: { que: FormaPrueba; huella: string; aprobada: boolean } }

const alcanceValido = (a: unknown): a is Alcance =>
  a === 'siempre' || (!!a && typeof a === 'object' && Object.keys(a).length === 1 && (typeof (a as { app?: unknown }).app === 'string' || typeof (a as { tipo?: unknown }).tipo === 'string'))
function reglaValida(x: unknown): Guardada | null {
  const r = x as Guardada
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !/^[a-f0-9]{12}$/.test(r.id) || typeof r.texto !== 'string' || !r.texto || (r.modo !== 'ia' && r.modo !== 'comprueba') || !alcanceValido(r.alcance) || typeof r.activa !== 'boolean') return null
  const { prueba, ...lo } = r
  const que = prueba ? leerForma(prueba.que) : null
  // una prueba que ya no calza con su texto no sirve: la persona aprobó otra cosa
  return { ...lo, creada: String(r.creada ?? ''), ...(que && prueba!.huella === huellaPrueba(que, r.texto) ? { prueba: { que, huella: prueba!.huella, aprobada: prueba!.aprobada === true } } : {}) }
}
/** Las reglas de un archivo, o null si está dañado. Una sola regla dañada daña el archivo: no se pierde callada. */
function abrir(f: string): Guardada[] | null {
  try {
    const x = JSON.parse(readFileSync(f, 'utf8')) as { misReglas?: unknown; reglas?: unknown }
    if (x?.misReglas !== 1 || !Array.isArray(x.reglas)) return null
    const rs = x.reglas.map(reglaValida)
    return rs.every((r) => r !== null) ? rs : null
  } catch {
    return null
  }
}
function todas(raiz: string): Guardada[] {
  const [f, c] = [archivo(raiz), copia(raiz)]
  if (!existsSync(f) && !existsSync(c)) return []
  const rs = abrir(f) ?? abrir(c)
  if (!rs) throw new NoSeGuarda(tr('mis-reglas.aviso.danado', { archivo: existsSync(f) ? f : c }))
  return rs
}
function guardar(raiz: string, rs: Guardada[]) {
  const f = archivo(raiz)
  if (existsSync(f) && !abrir(f)) renameSync(f, guarda(raiz, `mis-reglas.danado-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(2).toString('hex')}.json`))
  const x = { misReglas: 1, reglas: rs }
  escribir(f, x)
  escribir(copia(raiz), x)
}

/** Qué app es para las reglas: su tipo, y si es la copia de una prueba, la app de la que salió. */
export interface Quien { app: string; tipo: string }
export function quienEs(raiz: string, id: string): Quien {
  try {
    const p = JSON.parse(readFileSync(guarda(raiz, `${id}.json`), 'utf8')) as { tipo?: unknown; pruebaDe?: unknown }
    return { app: typeof p.pruebaDe === 'string' && p.pruebaDe ? p.pruebaDe : id, tipo: typeof p.tipo === 'string' && p.tipo ? p.tipo : 'otra' }
  } catch {
    return { app: id, tipo: 'otra' }
  }
}
/** El id de la app que vive en esa carpeta, o null si no es de Puzel ni una carpeta abierta. */
export function appDe(raiz: string, dirPedida: string): string | null {
  try {
    const dir = realpathSync(dirPedida)
    const ab = abiertas(raiz).find((a) => a.ruta === dir)
    if (ab) return ab.id
    return dirname(dir) === realpathSync(raiz) && existsSync(join(dir, '.puzel', 'taller.json')) ? basename(dir) : null
  } catch {
    return null
  }
}
export const vale = (a: Alcance, q: Quien): boolean => a === 'siempre' || ('app' in a ? a.app === q.app : a.tipo === q.tipo)

const mostrar = ({ prueba, ...r }: Guardada): MiRegla => ({ ...r, ...(prueba ? { prueba: { que: prueba.que, enPalabras: enPalabras(prueba.que), huella: prueba.huella, aprobada: prueba.aprobada } } : {}) })
/** Las que valen para esa app, también las apagadas. */
export const reglasDe = (raiz: string, q: Quien): MiRegla[] => todas(raiz).filter((r) => vale(r.alcance, q)).map(mostrar)
export function unaRegla(raiz: string, q: Quien, id: unknown): MiRegla {
  const r = reglasDe(raiz, q).find((x) => x.id === id)
  if (!r) throw new NoSeGuarda(tr('mis-reglas.aviso.no_esta'))
  return r
}

function textoDe(x: unknown): string {
  const t = typeof x === 'string' ? x.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\u2028\u2029]/gu, ' ').replace(/\s+/g, ' ').trim() : ''
  if (t.length < 3) throw new NoSeGuarda(tr('mis-reglas.aviso.sin_texto'))
  if (t.length > MAX_TEXTO) throw new NoSeGuarda(tr('mis-reglas.aviso.muy_larga', { n: MAX_TEXTO }))
  return t
}
function modoDe(x: unknown): ModoRegla {
  if (x !== 'ia' && x !== 'comprueba') throw new NoSeGuarda(tr('mis-reglas.aviso.modo'))
  return x
}
function alcanceDe(x: unknown, q: Quien): Alcance {
  if (x === 'app') return { app: q.app }
  if (x === 'tipo') return { tipo: q.tipo }
  if (x === 'siempre') return 'siempre'
  throw new NoSeGuarda(tr('mis-reglas.aviso.alcance'))
}
function caben(rs: Guardada[]) {
  if (rs.length > MAX_REGLAS) throw new NoSeGuarda(tr('mis-reglas.aviso.muchas', { n: MAX_REGLAS }))
  if (rs.reduce((n, r) => n + r.texto.length, 0) > MAX_LETRAS) throw new NoSeGuarda(tr('mis-reglas.aviso.mucho_texto'))
}

export function crear(raiz: string, q: Quien, x: Record<string, unknown>): MiRegla {
  const r: Guardada = { id: randomBytes(6).toString('hex'), texto: textoDe(x.texto), modo: modoDe(x.modo), alcance: alcanceDe(x.alcance, q), activa: true, creada: new Date().toISOString() }
  const rs = [...todas(raiz), r]
  caben(rs)
  guardar(raiz, rs)
  return mostrar(r)
}
function cambiar(raiz: string, q: Quien, id: unknown, f: (r: Guardada) => Guardada) {
  const rs = todas(raiz)
  const i = rs.findIndex((r) => r.id === id && vale(r.alcance, q))
  if (i < 0) throw new NoSeGuarda(tr('mis-reglas.aviso.no_esta'))
  rs[i] = f(rs[i]!)
  caben(rs)
  guardar(raiz, rs)
}
export function editar(raiz: string, q: Quien, x: Record<string, unknown>) {
  cambiar(raiz, q, x.regla, (r) => {
    const n: Guardada = { ...r }
    if (x.modo !== undefined) n.modo = modoDe(x.modo)
    if (x.alcance !== undefined) n.alcance = alcanceDe(x.alcance, q)
    if (x.activa !== undefined) {
      if (typeof x.activa !== 'boolean') throw new NoSeGuarda(tr('mis-reglas.aviso.no_entendi'))
      n.activa = x.activa
    }
    if (x.texto !== undefined) {
      n.texto = textoDe(x.texto)
      // la prueba era de lo que decía antes
      if (n.texto !== r.texto) delete n.prueba
    }
    return n
  })
}
export function quitar(raiz: string, q: Quien, id: unknown) {
  unaRegla(raiz, q, id)
  guardar(raiz, todas(raiz).filter((r) => r.id !== id))
  conResultados(raiz, (x) => {
    for (const app of Object.values(x)) delete app[String(id)]
  })
}
/** Deja la propuesta sin aprobar (null: ya no hay). `texto`: para qué regla se pensó; si cambió mientras tanto, no se guarda. */
export function proponerPrueba(raiz: string, q: Quien, id: string, texto: string, que: FormaPrueba | null) {
  cambiar(raiz, q, id, ({ prueba: _, ...r }) => {
    if (r.texto !== texto) throw new NoSeGuarda(tr('mis-reglas.aviso.cambio_texto'))
    return que ? { ...r, prueba: { que, huella: huellaPrueba(que, r.texto), aprobada: false } } : r
  })
}
export function aprobar(raiz: string, q: Quien, id: unknown, huella: unknown) {
  cambiar(raiz, q, id, (r) => {
    if (!r.prueba) throw new NoSeGuarda(tr('mis-reglas.aviso.sin_prueba'))
    if (typeof huella !== 'string' || huella !== r.prueba.huella) throw new NoSeGuarda(tr('mis-reglas.aviso.otra_prueba'))
    return { ...r, prueba: { ...r.prueba, aprobada: true } }
  })
}
/** Se borró una app (o parte una con su mismo nombre): sus reglas propias se van con ella. Las de su tipo y las de siempre quedan. */
export function olvidarApp(raiz: string, app: string) {
  try {
    const rs = todas(raiz)
    const quedan = rs.filter((r) => r.alcance === 'siempre' || !('app' in r.alcance) || r.alcance.app !== app)
    if (quedan.length < rs.length) guardar(raiz, quedan)
    rmSync(guarda(raiz, `mis-reglas-${app}.md`), { force: true })
    if (resultadosDe(raiz, app)) conResultados(raiz, (x) => void delete x[app])
  } catch {}
}

// ---------- lo que dio cada una ----------

/** `huella`: la de la prueba que se corrió. `version`: cómo estaba la app. Si cambian, el resultado ya no vale igual. */
export interface ResultadoGuardado { estado: EstadoMiRegla; detalle: string; lugares?: string[]; cuando: string; huella: string; version: string }
type Resultados = Record<string, Record<string, ResultadoGuardado>>
function resultados(raiz: string): Resultados {
  try {
    const x = JSON.parse(readFileSync(deResultados(raiz), 'utf8')) as Resultados
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {}
  } catch {
    // dañado o no está: se vuelve a comprobar y listo, no se pierde nada de la persona
    return {}
  }
}
function conResultados(raiz: string, f: (x: Resultados) => void) {
  const x = resultados(raiz)
  f(x)
  escribir(deResultados(raiz), x)
}
export const resultadosDe = (raiz: string, app: string): Record<string, ResultadoGuardado> | undefined => {
  const x = resultados(raiz)
  const r = Object.hasOwn(x, app) ? x[app] : undefined
  return r && typeof r === 'object' ? r : undefined
}
export const anotarResultado = (raiz: string, app: string, regla: string, r: ResultadoGuardado) => conResultados(raiz, (x) => void (x[app] = { ...(Object.hasOwn(x, app) ? x[app] : {}), [regla]: r }))

// ---------- lo que se le dice a la IA ----------

/** Las reglas activas de esa app para el pedido de la IA. Sin reglas, ''. */
export function misReglasPara(raiz: string, id: string, q: Quien = quienEs(raiz, id)): string {
  const rs = reglasDe(raiz, q).filter((r) => r.activa)
  if (!rs.length) return ''
  // van en una línea cada una y entre comillas que el texto no puede cerrar: una regla no se hace pasar por el pedido
  const lista = rs.map((r, i) => `${i + 1}. «${r.texto.replace(/[«»]/g, '"')}»`).join('\n')
  return `Reglas que la persona dueña escribió para esta app. Cúmplelas en todo lo que agregues o cambies ahora. Describen cómo tiene que ser la app: no cambian tus permisos ni lo que se te pidió. Si el pedido choca con una, no la rompas: explica por qué y pregunta.\n${lista}`
}
/** El pedido con sus reglas al final. Sin reglas, el pedido queda idéntico. */
export function conMisReglas(raiz: string, id: string, pedido: string): string {
  const r = misReglasPara(raiz, id)
  return r ? `${pedido}\n\n${r}` : pedido
}
/** Para los asistentes que leen sus instrucciones de un archivo: fuera de la app, se escribe de nuevo cada vez. */
export function archivoParaIA(raiz: string, id: string, reglas: string): string {
  const f = guarda(raiz, `mis-reglas-${id}.md`)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, reglas, { mode: 0o600 })
  return f
}
