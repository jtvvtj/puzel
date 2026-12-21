/** «Apps ya hechas»: las del catálogo que Puzel puede usar como base, con foto de su sitio y explicadas en simple. */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { AppFinder, PERMISSIVE, wantedCategories, type AppRow } from './base'
import { fold } from './lexicon'
import { APPS_INDEX_PATH, BASES_PATH } from './paths'
import { abrirSalida } from './salida-red'

const CACHE = join(homedir(), '.cache', 'puzel', 'fotos')
type Fila = AppRow & { h?: string | null; lang?: string | null; nx?: string[] }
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
  return !!b && SABE(b) && !!a.l && PERMISSIVE.test(a.l)
}
/** Las demás del catálogo, en cualquier lenguaje: «La abres y la IA te acompaña». Todas pasaron la revisión del catálogo. */
const seAbre = (a: Fila) => !!a.l && /^[\w.-]+\/[\w.-]+$/.test(a.r)
let conectan: Set<string> | undefined
function cargar() {
  if (!filas) {
    const x = JSON.parse(readFileSync(APPS_INDEX_PATH, 'utf8')) as { rows: Fila[] }
    const ys = x.rows.filter((a) => conecta(a) || seAbre(a))
    conectan = new Set(ys.filter(conecta).map((a) => a.r))
    filas = ys
    buscador = new AppFinder(ys)
  }
  return { filas, buscador: buscador!, conectan: conectan! }
}
/** Nombres en simple; varias categorías del catálogo pueden tener el mismo nombre (games y juegos). */
const CATEGORIA: Record<string, string> = {
  'apps-con-ia': 'Apps con IA', agentes: 'Agentes de IA (trabajan solos)', 'aprendizaje-automatico': 'Modelos de IA (entrenar y correr)', 'ia-imagenes': 'Imágenes y video con IA', 'ia-voz': 'Voz (hablar y transcribir)', 'ia-llm-local': 'Modelos de lenguaje en tu computador', 'ia-entrenar': 'Entrenar y ajustar modelos', 'herramientas-ia': 'Herramientas para hacer cosas con IA', 'por-revisar': 'Por revisar (tipo dudoso)',
  electronica: 'Electrónica y aparatos', crm: 'Clientes y ventas (CRM)', erp: 'Empresa: inventario y facturas (ERP)', 'finanzas-personales': 'Finanzas personales', 'ingenieria-inversa': 'Ingeniería inversa', juegos: 'Juegos', games: 'Juegos', programacion: 'Herramientas de programación', devtools: 'Herramientas de programación', ciencia: 'Ciencia y datos', seguridad: 'Seguridad (para protegerte)',
  ecommerce: 'Tienda', 'blog-cms': 'Blog o noticias', dashboard: 'Panel con números', landing: 'Página para presentar algo', saas: 'Servicio con planes', chat: 'Conversaciones', 'crm-erp': 'Atención a clientes y empresa', docs: 'Guías y documentos', finance: 'Finanzas', auth: 'Cuentas de usuario', forms: 'Formularios', productivity: 'Organización', education: 'Cursos', health: 'Salud', media: 'Fotos o videos', analytics: 'Estadísticas', design: 'Diseño', iot: 'Electrónica y aparatos',
}
/** Nota tranquila para la IA que corre en tu computador: no frena la descarga (el repo pesa poco; los modelos los baja el programa al usarlo). */
const NOTA_IA_LOCAL = 'Para usarla: tarjeta gráfica y modelos de varios GB que el programa baja cuando lo usas. Esos modelos pueden traer su propia licencia (por ejemplo OpenRAIL): léela antes de vender lo que hagas con ellos.'
/** Avisos que se dicen siempre en estas categorías. */
export const AVISOS: Record<string, string> = {
  electronica: 'La IA puede escribir el programa y Puzel compilarlo encerrado en tu computador, pero no pasarlo a una placa conectada por USB. Eso se pide aparte, con tu permiso.',
  iot: 'La IA puede escribir el programa y Puzel compilarlo encerrado en tu computador, pero no pasarlo a una placa conectada por USB. Eso se pide aparte, con tu permiso.',
  'ingenieria-inversa': 'Úsala solo con programas tuyos o con permiso de su dueño, para entender cómo funcionan. Nada para romper protecciones ni licencias de otros.',
  seguridad: 'Es para proteger lo tuyo. Úsala solo en tus computadores y redes, o con permiso de su dueño.',
}
const COPYLEFT = /^(A?GPL|LGPL|MPL-1|EPL-1|OSL|CDDL|EUPL)/
export type Camino = 'conecta' | 'abre'
export interface Hecha { repo: string; nombre: string; autor: string; que: string; tipos: string[]; confianza: 'Alta' | 'Media' | 'Baja'; puntos: number; licencia: string; sitio: string | null; estrellas: number; camino: Camino; lenguaje: string | null; avisos: string[]; notas: string[]; permiso: 'libre' | 'compartir' | 'revisar' }
const enSimple = (a: Fila, conectan: Set<string>): Hecha => {
  const tipos = [...new Set(a.c.map((c) => CATEGORIA[c]).filter((x): x is string => !!x))]
  const n = a.r.split('/')[1]!.replace(/[-_.]+/g, ' ').trim()
  const avisos = [...new Set(a.c.map((c) => AVISOS[c]).filter((x): x is string => !!x))]
  const permiso = PERMISSIVE.test(a.l!) ? 'libre' : COPYLEFT.test(a.l!) ? 'compartir' : 'revisar'
  return { repo: a.r, nombre: n[0]!.toUpperCase() + n.slice(1), autor: a.r.split('/')[0]!, que: a.d, tipos, confianza: a.sc >= 75 ? 'Alta' : a.sc >= 50 ? 'Media' : 'Baja', puntos: a.sc, licencia: a.l!, sitio: a.h && /^https:\/\//.test(a.h) ? a.h : null, estrellas: a.st, camino: conectan.has(a.r) ? 'conecta' : 'abre', lenguaje: a.lang ?? null, avisos, notas: a.nx?.length ? [NOTA_IA_LOCAL] : [], permiso }
}
/** Los tipos, siempre a mano: la lista no puede vaciarse mientras se busca. Primero las de todo tipo. */
let tipos: string[] | undefined
export const tiposHechas = () => (tipos ??= [...new Set(cargar().filas.flatMap((a) => a.c.map((x) => CATEGORIA[x]).filter((x): x is string => !!x)))].sort((a, b) => a.localeCompare(b, 'es')))
export function hechas(q = '', tipo = '', desde = 0, camino: Camino | '' = ''): { total: number; apps: Hecha[]; tipos: string[] } {
  const c = cargar()
  const cats = Object.entries(CATEGORIA).filter(([, n]) => n === tipo).map(([id]) => id)
  const orden = (a: Fila) => (c.conectan.has(a.r) ? 100 : 0) + (a.k === 'template' ? 8 : 0) + a.sc
  const base = q.trim() ? c.buscador.find(q, null, 240).map((h) => h.app as Fila) : [...c.filas].sort((a, b) => orden(b) - orden(a))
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
export const olvidarHechas = () => void ((filas = undefined), (tipos = undefined))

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
