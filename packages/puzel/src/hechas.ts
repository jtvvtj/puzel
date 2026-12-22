/** «Apps ya hechas»: las del catálogo que Puzel puede usar como base, con foto de su sitio y explicadas en simple. */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AppFinder, PERMISSIVE, wantedCategories, type AppRow } from './base'
import { idiomaActual, t } from './idioma'
import { fold } from './lexicon'
import { bajarImagen, revisarImagen, type TipoImagen } from './hechas-imagen'
import { APPS_INDEX_PATH, BASES_PATH, PUZEL_ROOT } from './paths'
import { abrirSalida } from './salida-red'
import { leerMarcas, type AvisoMarca } from '../../catalog/src/revision-semanal'

const CACHE = join(homedir(), '.cache', 'puzel', 'fotos')
type Fila = AppRow & { h?: string | null; lang?: string | null; nx?: string[]; es?: string }
let filas: Fila[] | undefined
let buscador: AppFinder | undefined
export interface Base { forma: 'next-app' | 'next-pages' | 'vite-react'; carpeta: string; comparte?: boolean }
/** Las formas que Puzel ya sabe copiar. Una entra aquí cuando 8 de 10 apps reales se copian, arman y se ven bien. */
const SABE = (b: Base) => b.forma === 'next-app' && !b.comparte
/** Solo las que se miraron por dentro (packages/catalog/src/bases.ts) y Puzel sabe copiar: la etiqueta del catálogo no basta. */
let bases: Record<string, Base> | undefined
export const baseDe = (repo: string): Base | null => (bases ??= existsSync(BASES_PATH) ? (JSON.parse(readFileSync(BASES_PATH, 'utf8')) as Record<string, Base>) : {})[repo] ?? null
/** «Puzel la conecta por ti»: las que Puzel sabe pasar a su molde (piezas, pruebas, servicios, publicar). */
const conecta = (a: Fila) => {
  const b = baseDe(a.r)
  const l = licenciaDe(a)
  return !!b && SABE(b) && !!l && PERMISSIVE.test(l)
}
/** Las demás del catálogo, en cualquier lenguaje: «La abres y la IA te acompaña». Todas pasaron la revisión del catálogo. */
const seAbre = (a: Fila) => !!a.l && /^[\w.-]+\/[\w.-]+$/.test(a.r)
let conectan: Set<string> | undefined
/** Marcas de la revisión semanal (data/apps/revision-semanal.json, packages/catalog/src/revision-semanal.ts): las que ya no
 *  responden en GitHub (borradas o privadas) no se ofrecen; las archivadas o con otra licencia dicen por qué. No se borra nada. */
const MARCAS_PATH = join(PUZEL_ROOT, 'data', 'apps', 'revision-semanal.json')
let marcaDe: ((f: { id: string; r: string }) => AvisoMarca | null) | undefined
const marcas = () =>
  (marcaDe ??= leerMarcas(existsSync(MARCAS_PATH) ? (() => { try { return JSON.parse(readFileSync(MARCAS_PATH, 'utf8')) as unknown } catch { return null } })() : null))
/** La licencia que vale: si la revisión semanal vio que cambió, la nueva (null = ya no dice ninguna). */
const licenciaDe = (a: Fila): string | null => {
  const m = marcas()(a)
  return m?.licenciaCambio ? m.licencia : a.l
}
const textosMarca = (m: AvisoMarca | null): string[] => [
  ...(m?.archivada ? [t('servicios-gasto.hechas.marca_archivada')] : []),
  ...(m?.licenciaCambio ? [m.licencia ? t('servicios-gasto.hechas.marca_licencia', { licencia: m.licencia }) : t('servicios-gasto.hechas.marca_sin_licencia')] : []),
]
/** El buscador de texto tarda más de medio segundo en armarse: solo cuando alguien escribe algo. */
const elBuscador = (ys: Fila[]) => (buscador ??= new AppFinder(ys))
function cargar() {
  if (!filas) {
    const x = JSON.parse(readFileSync(APPS_INDEX_PATH, 'utf8')) as { rows: Fila[] }
    const ys = x.rows.filter((a) => (conecta(a) || seAbre(a)) && !marcas()(a)?.oculta)
    conectan = new Set(ys.filter(conecta).map((a) => a.r))
    filas = ys
    buscador = undefined
  }
  return { filas, conectan: conectan! }
}
/** Nombres en simple; varias categorías del catálogo pueden tener el mismo nombre (games y juegos). */
const CATEGORIA: Record<string, string> = {
  get 'apps-con-ia'() { return t('servicios-gasto.hechas.categoria.apps_con_ia') },
  get agentes() { return t('servicios-gasto.hechas.categoria.agentes') },
  get 'aprendizaje-automatico'() { return t('servicios-gasto.hechas.categoria.aprendizaje_automatico') },
  get 'ia-imagenes'() { return t('servicios-gasto.hechas.categoria.ia_imagenes') },
  get 'ia-voz'() { return t('servicios-gasto.hechas.categoria.ia_voz') },
  get 'ia-llm-local'() { return t('servicios-gasto.hechas.categoria.ia_llm_local') },
  get 'ia-entrenar'() { return t('servicios-gasto.hechas.categoria.ia_entrenar') },
  get 'herramientas-ia'() { return t('servicios-gasto.hechas.categoria.herramientas_ia') },
  get 'por-revisar'() { return t('servicios-gasto.hechas.categoria.por_revisar') },
  get electronica() { return t('servicios-gasto.hechas.categoria.electronica') },
  get crm() { return t('servicios-gasto.hechas.categoria.crm') },
  get erp() { return t('servicios-gasto.hechas.categoria.erp') },
  get 'finanzas-personales'() { return t('servicios-gasto.hechas.categoria.finanzas_personales') },
  get 'ingenieria-inversa'() { return t('servicios-gasto.hechas.categoria.ingenieria_inversa') },
  get juegos() { return t('servicios-gasto.hechas.categoria.juegos') },
  get games() { return t('servicios-gasto.hechas.categoria.games') },
  get programacion() { return t('servicios-gasto.hechas.categoria.programacion') },
  get devtools() { return t('servicios-gasto.hechas.categoria.devtools') },
  get ciencia() { return t('servicios-gasto.hechas.categoria.ciencia') },
  get seguridad() { return t('servicios-gasto.hechas.categoria.seguridad') },
  get 'programas-base'() { return t('servicios-gasto.hechas.categoria.programas_base') },
  get terminal() { return t('servicios-gasto.hechas.categoria.terminal') },
  get ecommerce() { return t('servicios-gasto.hechas.categoria.ecommerce') },
  get 'blog-cms'() { return t('servicios-gasto.hechas.categoria.blog_cms') },
  get dashboard() { return t('servicios-gasto.hechas.categoria.dashboard') },
  get landing() { return t('servicios-gasto.hechas.categoria.landing') },
  get saas() { return t('servicios-gasto.hechas.categoria.saas') },
  get chat() { return t('servicios-gasto.hechas.categoria.chat') },
  get 'crm-erp'() { return t('servicios-gasto.hechas.categoria.crm_erp') },
  get docs() { return t('servicios-gasto.hechas.categoria.docs') },
  get finance() { return t('servicios-gasto.hechas.categoria.finance') },
  get auth() { return t('servicios-gasto.hechas.categoria.auth') },
  get forms() { return t('servicios-gasto.hechas.categoria.forms') },
  get productivity() { return t('servicios-gasto.hechas.categoria.productivity') },
  get education() { return t('servicios-gasto.hechas.categoria.education') },
  get health() { return t('servicios-gasto.hechas.categoria.health') },
  get media() { return t('servicios-gasto.hechas.categoria.media') },
  get analytics() { return t('servicios-gasto.hechas.categoria.analytics') },
  get design() { return t('servicios-gasto.hechas.categoria.design') },
  get iot() { return t('servicios-gasto.hechas.categoria.iot') },
}
/** Avisos que se dicen siempre en estas categorías. */
export const AVISOS: Record<string, string> = {
  get electronica() { return t('servicios-gasto.hechas.aviso_electronica') },
  get iot() { return t('servicios-gasto.hechas.aviso_iot') },
  get 'ingenieria-inversa'() { return t('servicios-gasto.hechas.aviso_ingenieria_inversa') },
  get seguridad() { return t('servicios-gasto.hechas.aviso_seguridad') },
}
const COPYLEFT = /^(A?GPL|LGPL|MPL-1|EPL-1|OSL|CDDL|EUPL)/
export type Camino = 'conecta' | 'abre'
/** Lo que el catálogo anotó del README (packages/catalog/scripts/vistas.ts): capturas y ejemplo de terminal. */
interface Vista { i?: string[]; e?: string }
let vistas: Record<string, Vista> | undefined
const VISTAS_PATH = join(PUZEL_ROOT, 'data', 'apps', 'vistas.json')
const vistaDe = (repo: string): Vista => (vistas ??= existsSync(VISTAS_PATH) ? (JSON.parse(readFileSync(VISTAS_PATH, 'utf8')) as { apps: Record<string, Vista> }).apps : {})[repo] ?? {}
/** De dónde sale la imagen cuando no hay foto: `imagen` (del README), `ejemplo` (de uso, en programas de terminal) y `cat` (su tipo, para la tarjeta dibujada). */
export interface Hecha { imagen: boolean; ejemplo: string | null; cat: string | null; repo: string; nombre: string; autor: string; que: string; tipos: string[]; confianza: 'Alta' | 'Media' | 'Baja'; puntos: number; licencia: string; sitio: string | null; estrellas: number; camino: Camino; lenguaje: string | null; avisos: string[]; notas: string[]; permiso: 'libre' | 'compartir' | 'revisar'; terminal: boolean; queEs: boolean; /** de la revisión semanal: archivada o con otra licencia */ marcas: string[] }
/** Las descripciones traducidas (data/apps/descripciones/<idioma>/*.json), una vez por idioma. */
const DESCRIPCIONES = [join(PUZEL_ROOT, 'data', 'apps', 'descripciones'), join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'apps', 'descripciones')].find((d) => existsSync(d)) ?? join(PUZEL_ROOT, 'data', 'apps', 'descripciones')
const traducidas = new Map<string, Record<string, string>>()
function descripciones(i: string): Record<string, string> {
  let x = traducidas.get(i)
  if (!x) {
    const y: Record<string, string> = Object.create(null)
    const d = join(DESCRIPCIONES, i)
    if (existsSync(d)) for (const f of readdirSync(d).filter((f) => f.endsWith('.json')).sort()) {
      try {
        // solo textos y sin tocar el prototipo: una clave «__proto__» o un valor raro no llega a la pantalla
        for (const [k, v] of Object.entries(JSON.parse(readFileSync(join(d, f), 'utf8')) as Record<string, unknown>)) if (typeof v === 'string' && v.length <= 400) y[k] = v
      } catch {}
    }
    x = y
    traducidas.set(i, x)
  }
  return x
}
/** En el idioma de la pantalla; si no está traducida, la del catálogo en español o la original. */
export const descripcionDe = (a: Pick<Fila, "r" | "es" | "d">) => descripciones(idiomaActual())[a.r] || (idiomaActual() === 'es' ? a.es : undefined) || a.d
const enSimple = (a: Fila, conectan: Set<string>): Hecha => {
  const tipos = [...new Set(a.c.map((c) => CATEGORIA[c]).filter((x): x is string => !!x))]
  const n = a.r.split('/')[1]!.replace(/[-_.]+/g, ' ').trim()
  const avisos = [...new Set(a.c.map((c) => AVISOS[c]).filter((x): x is string => !!x))]
  const l = licenciaDe(a) ?? 'NOASSERTION'
  const permiso = PERMISSIVE.test(l) ? 'libre' : COPYLEFT.test(l) ? 'compartir' : 'revisar'
  const v = vistaDe(a.r)
  return { imagen: !!v.i?.length, ejemplo: a.c.includes('terminal') && v.e ? v.e : null, cat: a.c.find((c) => Object.hasOwn(CATEGORIA, c) && c !== 'por-revisar') ?? null, repo: a.r, nombre: n[0]!.toUpperCase() + n.slice(1), autor: a.r.split('/')[0]!, que: descripcionDe(a), tipos, confianza: marcas()(a)?.archivada ? (a.sc >= 50 ? 'Media' : 'Baja') : a.sc >= 75 ? 'Alta' : a.sc >= 50 ? 'Media' : 'Baja', puntos: a.sc, licencia: l, sitio: a.h && /^https:\/\//.test(a.h) ? a.h : null, estrellas: a.st, camino: conectan.has(a.r) ? 'conecta' : 'abre', lenguaje: a.lang ?? null, avisos, notas: a.nx?.length ? [t('servicios-gasto.hechas.nota_ia_local')] : [], permiso, terminal: a.c.includes('terminal'), queEs: !!a.es, marcas: textosMarca(marcas()(a)) }
}
/** Los tipos, siempre a mano: la lista no puede vaciarse mientras se busca. Primero las de todo tipo. */
const tipos = new Map<string, string[]>()
/** Uno por idioma: los nombres cambian con el idioma de la pantalla. */
export const tiposHechas = () => {
  const i = idiomaActual()
  if (!tipos.has(i)) tipos.set(i, [...new Set(cargar().filas.flatMap((a) => a.c.map((x) => CATEGORIA[x]).filter((x): x is string => !!x)))].sort((a, b) => a.localeCompare(b, i)))
  return tipos.get(i)!
}
export function hechas(q = '', tipo = '', desde = 0, camino: Camino | '' = ''): { total: number; apps: Hecha[]; tipos: string[] } {
  const c = cargar()
  const cats = Object.hasOwn(CATEGORIA, tipo) ? [tipo] : Object.entries(CATEGORIA).filter(([, n]) => n === tipo).map(([id]) => id) // el id fijo (programas-base) o el nombre en el idioma actual
  const orden = (a: Fila) => (c.conectan.has(a.r) ? 100 : 0) + (a.k === 'template' ? 8 : 0) + a.sc
  const base = q.trim() ? elBuscador(c.filas).find(q, null, 240).map((h) => h.app as Fila) : [...c.filas].sort((a, b) => orden(b) - orden(a))
  // pidió algo conocido («una tienda»): primero las que de verdad son eso
  const quiere = wantedCategories(fold(q))
  const xs = base
    .filter((a) => (!tipo || a.c.some((x) => cats.includes(x))) && (!camino || (camino === 'conecta') === c.conectan.has(a.r)))
    .sort((a, b) => (quiere.length ? Number(b.c.some((x) => quiere.includes(x))) - Number(a.c.some((x) => quiere.includes(x))) : 0))
  return { total: xs.length, apps: xs.slice(desde, desde + 24).map((a) => enSimple(a, c.conectan)), tipos: tiposHechas() }
}
export const hecha = (repo: string): Hecha | null => {
  const c = cargar()
  const a = c.filas.find((x) => x.r === repo)
  return a ? enSimple(a, c.conectan) : null
}
/** Para pruebas: vuelve a leer el índice. */
export const olvidarHechas = () => void ((filas = undefined), (vistas = undefined), (marcaDe = undefined), tipos.clear())

/** Las que se están esperando → cuándo se preguntó por última vez. */
const pedidas = new Map<string, { a: Hecha; f: string; cuando: number; orden: number }>()
const sacando = new Set<string>()
const A_LA_VEZ = 2
let orden = 0
/** Foto de la página de muestra, sacada en este computador al mirarla. null: no hay, o ya es de otra cosa. Nunca hace esperar. */
export function fotoDeSitio(repo: string): Buffer | null | 'pendiente' {
  const a = hecha(repo)
  if (!a?.sitio) return null
  const f = join(CACHE, `${createHash('sha256').update(`${repo} ${a.sitio}`).digest('hex').slice(0, 24)}.jpg`)
  // una semana; lo que no tenía foto también se recuerda (archivo vacío)
  if (existsSync(f) && Date.now() - statSync(f).mtimeMs < 7 * 86_400_000) return statSync(f).size ? readFileSync(f) : null
  const ya = pedidas.get(repo)
  if (ya) ya.cuando = Date.now()
  else pedidas.set(repo, { a, f, cuando: Date.now(), orden: ++orden })
  seguir()
  return 'pendiente'
}
function seguir() {
  while (sacando.size < A_LA_VEZ) {
    // si ya nadie pregunta por ella (cambió de página), no se gasta en sacarla
    for (const [r, p] of pedidas) if (!sacando.has(r) && Date.now() - p.cuando > 6000) pedidas.delete(r)
    const [repo, p] = [...pedidas].filter(([r]) => !sacando.has(r)).sort(([, x], [, y]) => x.orden - y.orden)[0] ?? []
    if (!repo || !p) return
    sacando.add(repo)
    void sacar(p.a.sitio!, p.a).catch(() => null).then((b) => {
      mkdirSync(CACHE, { recursive: true })
      writeFileSync(p.f, b ?? '')
      sacando.delete(repo)
      pedidas.delete(repo)
      seguir()
    })
  }
}
async function sacar(sitio: string, a: Hecha): Promise<Buffer | null> {
  // todo pasa por la salida de Puzel: solo https a direcciones públicas, resueltas una vez y conectadas a esa misma
  // (también en las redirecciones). El navegador corre con su propio encierro; si no se puede, no hay foto
  const { chromium } = await import('@playwright/test')
  const red = await abrirSalida({ enPuerto: true })
  const nav = await chromium.launch({ chromiumSandbox: true, proxy: { server: `http://127.0.0.1:${red.puerto}`, bypass: '<-loopback>' }, args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--disable-quic'] }).catch(() => null)
  if (!nav) return red.cerrar(), null
  try {
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', acceptDownloads: false, permissions: [] })
    await ctx.routeWebSocket(/.*/, (w) => void w.close())
    const p = await ctx.newPage()
    const r = await p.goto(sitio, { waitUntil: 'load', timeout: 20_000 })
    if (!r || r.status() >= 400) return null
    await p.waitForTimeout(2500)
    const texto = fold(await p.evaluate(() => `${document.title} ${document.body.innerText.slice(0, 4000)} ${[...document.querySelectorAll('a[href*="github.com"]')].map((x) => (x as HTMLAnchorElement).href).join(' ')}`))
    const final = new URL(p.url())
    // el dominio venció y ahora es de otra empresa, está en venta o manda a otra parte
    if (/domain (is )?(for sale|is managed|parked)|buy this domain|this domain|dominio en venta/.test(texto)) return null
    if (final.hostname.endsWith('github.com') || !final.hostname.endsWith(new URL(sitio).hostname.split('.').slice(-2).join('.'))) return null
    const propias = `${a.repo.split('/')[1]} ${a.autor}`.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3)
    const suyo = /\.(vercel|netlify|github|pages|fly|onrender|web)\.(app|io|dev)$/.test(new URL(sitio).hostname) || propias.some((w) => texto.includes(w) || final.hostname.includes(w))
    if (!suyo) return null
    return await p.screenshot({ type: 'jpeg', quality: 78 })
  } finally {
    await nav.close()
    red.cerrar()
  }
}

/** Imagen del README (captura o demo), bajada en el motor y guardada un mes. Se prueban las anotadas en orden. */
const bajandoImagen = new Map<string, Promise<void>>()
export function imagenDelReadme(repo: string): { datos: Buffer; tipo: TipoImagen } | null | 'pendiente' {
  const urls = vistaDe(repo).i ?? []
  if (!urls.length || !hecha(repo)) return null
  const f = join(CACHE, `r-${createHash('sha256').update(`${repo} ${urls.join(' ')}`).digest('hex').slice(0, 24)}.img`)
  if (existsSync(f) && Date.now() - statSync(f).mtimeMs < 30 * 86_400_000) {
    const datos = statSync(f).size ? readFileSync(f) : null
    const x = datos && revisarImagen(datos)
    return datos && x ? { datos, tipo: x.tipo } : null
  }
  if (!bajandoImagen.has(repo) && bajandoImagen.size < 6) {
    bajandoImagen.set(
      repo,
      (async () => {
        let datos: Buffer | null = null
        for (const u of urls.slice(0, 3)) if ((datos = (await bajarImagen(u).catch(() => null))?.datos ?? null)) break
        mkdirSync(CACHE, { recursive: true })
        writeFileSync(f, datos ?? '')
      })().finally(() => bajandoImagen.delete(repo)),
    )
  }
  return 'pendiente'
}
