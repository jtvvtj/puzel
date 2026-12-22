/**
 * «Mapa de piezas»: completa cada pieza con lo que se puede comprobar en el código de la app.
 *  - archivos: dónde vive (rutas reales, relativas a la carpeta de la app);
 *  - proveedores: el servicio de afuera que usa su código (Resend, Mercado Pago, Stripe…), o los que Puzel sugiere para
 *    una idea (marcados `sugerido`);
 *  - vecinos: con qué otras piezas se conecta y por qué (un archivo usa a otro, una página llama a su dirección, o
 *    comparten la base de datos);
 *  - origen: si la puso Puzel, si se hizo para la app (y con qué pieza de librería), si es de las pruebas o una idea.
 * Solo lee la app (nunca la ejecuta). Del .env solo mira si una clave tiene algo, nunca su valor.
 */
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'

export type TipoPieza = 'base' | 'adentro' | 'pagina' | 'prueba' | 'falta'
export interface ProveedorPieza { id: string; nombre: string; conexion?: string; sugerido?: boolean; listo?: boolean }
export type PorQue = 'usa' | 'la_usa' | 'llama' | 'la_llama' | 'datos' | 'archivo'
export interface VecinoPieza { id: string; por: PorQue }
export interface OrigenPieza { tipo: 'base' | 'app' | 'pieza' | 'pruebas' | 'idea' | 'tienda'; piezas?: string[]; apps?: string[]; cumple?: number; total?: number }
export interface PiezaMapa {
  id: string
  nombre: string
  /** una idea: su nombre en español, para el pedido a la IA */
  original?: string
  tipo: TipoPieza
  detalle: string
  icono: string
  archivos: string[]
  proveedores: ProveedorPieza[]
  vecinos: VecinoPieza[]
  origen: OrigenPieza
}
/** Lo que arma pantallas.ts antes de completar: dónde buscar sus archivos. */
export interface Semilla extends Omit<PiezaMapa, 'archivos' | 'proveedores' | 'vecinos' | 'origen'> {
  origen?: OrigenPieza
  /** rutas exactas (se quedan las que existen) */
  fijos?: string[]
  /** archivos cuyo texto calza, dentro de `en` */
  busca?: RegExp
  en?: 'servidor' | 'src'
  /** dirección de la API que la pieza atiende (las páginas que la piden quedan conectadas) */
  api?: RegExp
  /** lo que otra pieza escribe en su código cuando la usa (p. ej. `exigirPersona(` para «Permisos») */
  uso?: RegExp
  proveedores?: ProveedorPieza[]
}

type Archivo = { archivo: string; texto: string }
const MAX_ARCHIVOS = 8

/** Servicios de afuera que se reconocen en el código (ids iguales a data/infra/logos y data/conexiones). */
const PROVEEDORES: { id: string; nombre: string; conexion?: string; re: RegExp; clave?: string }[] = [
  { id: 'resend', nombre: 'Resend', conexion: 'correo-resend', re: /RESEND_API_KEY|api\.resend\.com|from\s+['"]resend['"]/, clave: 'RESEND_API_KEY' },
  { id: 'mercado-pago', nombre: 'Mercado Pago', conexion: 'mercado-pago', re: /MP_ACCESS_TOKEN|api\.mercadopago\.com|from\s+['"]mercadopago['"]/, clave: 'MP_ACCESS_TOKEN' },
  { id: 'stripe', nombre: 'Stripe', conexion: 'stripe', re: /from\s+['"]stripe['"]|api\.stripe\.com|STRIPE_SECRET_KEY/, clave: 'STRIPE_SECRET_KEY' },
  { id: 'transbank-webpay', nombre: 'Webpay', conexion: 'transbank-webpay', re: /transbank/i },
  { id: 'gmail', nombre: 'Gmail', conexion: 'gmail', re: /smtp\.gmail\.com|gmail\.googleapis\.com/ },
  { id: 'neon', nombre: 'Neon', re: /@neondatabase\/|\.neon\.tech/ },
  { id: 'supabase', nombre: 'Supabase', re: /@supabase\/|\.supabase\.co\b/ },
  { id: 'sentry', nombre: 'Sentry', re: /@sentry\// },
  { id: 'openrouter', nombre: 'OpenRouter', re: /openrouter\.ai/ },
]

/** Para las ideas: los servicios de la Tienda con los que se podría hacer (siempre marcados como sugerencia). */
const SUGERIDOS: [RegExp, ProveedorPieza[]][] = [
  [/pag|cobr|pay|checkout|compra|suscrip/i, [{ id: 'transbank-webpay', nombre: 'Webpay', conexion: 'transbank-webpay' }, { id: 'mercado-pago', nombre: 'Mercado Pago', conexion: 'mercado-pago' }, { id: 'stripe', nombre: 'Stripe', conexion: 'stripe' }]],
  [/aviso|notific|correo|boletin|boletín|newsletter|email|recordator/i, [{ id: 'resend', nombre: 'Resend', conexion: 'correo-resend' }, { id: 'gmail', nombre: 'Gmail', conexion: 'gmail' }]],
  [/whatsapp|mensaj|chat/i, [{ id: 'whatsapp-business', nombre: 'WhatsApp Business', conexion: 'whatsapp-business' }]],
]

const EXT = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '/index.ts', '/index.tsx', '/index.js']
const IMPORTA = /(?:^|[\s;])(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s+['"]([^'"]+)['"]/gm
/** a qué archivos de la app apunta cada archivo (solo imports propios: relativos o «@/…» = src/…). */
export function importsDe(fs: Archivo[]): Map<string, Set<string>> {
  const hay = new Set(fs.map((f) => f.archivo))
  const out = new Map<string, Set<string>>()
  for (const f of fs) {
    const s = new Set<string>()
    for (const m of f.texto.matchAll(IMPORTA)) {
      const x = m[1] ?? m[2] ?? m[3] ?? ''
      const base = x.startsWith('.') ? posix.join(posix.dirname(f.archivo), x) : x.startsWith('@/') ? `src/${x.slice(2)}` : null
      if (!base) continue
      const sin = base.replace(/\.(js|jsx|mjs)$/, '')
      const r = [base, sin].flatMap((b) => EXT.map((e) => b + e)).find((c) => hay.has(c))
      if (r && r !== f.archivo) s.add(r)
    }
    out.set(f.archivo, s)
  }
  return out
}

const enServidor = (a: string) => /^servidor\/(?!base\/)/.test(a)
const enSrc = (a: string) => /^src\/(?!base\/|puente\/).*\.(tsx|jsx|ts|js)$/.test(a)

/** Completa las piezas. `fs`: el código de la app (codigoDe). */
export function completarPiezas(dir: string, fs: Archivo[], semillas: Semilla[]): PiezaMapa[] {
  const textoDe = new Map(fs.map((f) => [f.archivo, f.texto]))
  const imports = importsDe(fs)
  const envF = join(dir, '.env')
  const env = existsSync(envF) && !lstatSync(envF).isSymbolicLink() ? readFileSync(envF, 'utf8') : ''
  const puesta = (k: string) => new RegExp(`^${k}=\\S+`, 'm').test(env)
  const instaladas = piezasInstaladas(dir)

  // 1) archivos de cada pieza
  const archivosDe = new Map<string, string[]>()
  for (const s of semillas) {
    const a = new Set<string>((s.fijos ?? []).filter((f) => textoDe.has(f)))
    if (s.busca) for (const f of fs) if ((s.en === 'src' ? enSrc(f.archivo) : enServidor(f.archivo)) && s.busca.test(f.texto)) a.add(f.archivo)
    // las páginas que piden su dirección también son parte de la pieza (ahí se ve)
    if (s.api) for (const f of fs) if (enSrc(f.archivo) && s.api.test(f.texto)) a.add(f.archivo)
    // una página arrastra los componentes propios que usa (no la base ni utilidades sueltas)
    if (s.tipo === 'pagina') for (const f of (s.fijos ?? []).filter((x) => a.has(x))) for (const i of imports.get(f) ?? []) if (/^src\/components\//.test(i)) a.add(i)
    archivosDe.set(s.id, [...a].sort(ordenArchivos).slice(0, MAX_ARCHIVOS))
  }

  // 2) vecinos: el primer motivo encontrado entre dos piezas (el más directo primero)
  const vecinos = new Map<string, Map<string, PorQue>>(semillas.map((s) => [s.id, new Map()]))
  const unir = (a: string, b: string, porA: PorQue, porB: PorQue) => {
    if (a === b) return
    if (!vecinos.get(a)!.has(b)) vecinos.get(a)!.set(b, porA)
    if (!vecinos.get(b)!.has(a)) vecinos.get(b)!.set(a, porB)
  }
  const ids = semillas.map((s) => s.id)
  for (const s of semillas) {
    if (!s.api) continue
    // solo las páginas «llaman»: que un archivo de página esté en dos piezas del servidor no las conecta entre sí
    for (const o of semillas) if (o.id !== s.id && o.tipo === 'pagina' && archivosDe.get(o.id)!.some((f) => enSrc(f) && s.api!.test(textoDe.get(f) ?? ''))) unir(o.id, s.id, 'llama', 'la_llama')
  }
  for (const a of ids)
    for (const b of ids) {
      if (a === b) continue
      // solo los archivos propios de a (uno compartido no dice quién usa a quién)
      const fb = new Set(archivosDe.get(b)!)
      const fa = archivosDe.get(a)!.filter((f) => !fb.has(f))
      if (fa.some((f) => [...(imports.get(f) ?? [])].some((i) => fb.has(i)))) unir(a, b, 'usa', 'la_usa')
    }
  for (const s of semillas) {
    if (!s.uso) continue
    for (const o of semillas) if (o.id !== s.id && archivosDe.get(o.id)!.some((f) => !archivosDe.get(s.id)!.includes(f) && s.uso!.test(textoDe.get(f) ?? ''))) unir(o.id, s.id, 'usa', 'la_usa')
  }
  // dos páginas en el mismo archivo (p. ej. el buscador dentro de la portada). En el servidor, que varias piezas vivan en
  // un mismo archivo de rutas no dice que se hablen, así que no cuenta.
  const tipo = new Map(semillas.map((s) => [s.id, s.tipo]))
  for (const a of ids) for (const b of ids) if (a < b && tipo.get(a) === 'pagina' && tipo.get(b) === 'pagina' && archivosDe.get(a)!.some((f) => archivosDe.get(b)!.includes(f))) unir(a, b, 'archivo', 'archivo')
  // los respaldos copian la base: se conectan con lo que guarda datos en ella
  const respaldos = semillas.find((s) => s.id === 'respaldos')
  if (respaldos && archivosDe.get('respaldos')!.length) {
    const db = [...textoDe.keys()].find((f) => /^servidor\/base\/db\.ts$/.test(f))
    if (db) for (const s of semillas) if (s.id !== 'respaldos' && archivosDe.get(s.id)!.some((f) => imports.get(f)?.has(db))) unir('respaldos', s.id, 'datos', 'datos')
  }

  return semillas.map((s) => {
    const archivos = archivosDe.get(s.id)!
    const texto = archivos.map((f) => textoDe.get(f) ?? '').join('\n')
    const vistos = PROVEEDORES.filter((p) => p.re.test(texto)).map((p) => ({ id: p.id, nombre: p.nombre, ...(p.conexion ? { conexion: p.conexion } : {}), ...(p.clave ? { listo: puesta(p.clave) } : {}) }))
    const sugeridos = s.tipo === 'falta' ? (SUGERIDOS.find(([re]) => re.test(s.original ?? s.nombre))?.[1] ?? []).map((p) => ({ ...p, sugerido: true })) : []
    const proveedores = unicos([...(s.proveedores ?? []), ...vistos, ...sugeridos])
    const piezas = s.tipo === 'pagina' ? instaladas.filter((p) => archivos.some((f) => f.startsWith(`src/components/${p}/`))) : []
    const origen: OrigenPieza = s.origen ?? (piezas.length ? { tipo: 'pieza', piezas } : { tipo: 'app' })
    const vs = [...vecinos.get(s.id)!].map(([id, por]) => ({ id, por }))
    return { id: s.id, nombre: s.nombre, ...(s.original ? { original: s.original } : {}), tipo: s.tipo, detalle: s.detalle, icono: s.icono, archivos, proveedores, vecinos: vs, origen }
  })
}

const unicos = (ps: ProveedorPieza[]) => ps.filter((p, i) => ps.findIndex((q) => q.id === p.id) === i)
/** Primero lo del servidor, luego las páginas; dentro, por ruta. */
const ordenArchivos = (a: string, b: string) => Number(a.startsWith('src/')) - Number(b.startsWith('src/')) || a.localeCompare(b)

/** Piezas de librería instaladas por Puzel (puzel.json → pieces: ['daisyui/hero-centered-hero']). */
function piezasInstaladas(dir: string): string[] {
  const f = join(dir, 'puzel.json')
  try {
    if (!existsSync(f) || lstatSync(f).isSymbolicLink()) return []
    const j = JSON.parse(readFileSync(f, 'utf8')) as { pieces?: unknown }
    return Array.isArray(j.pieces) ? j.pieces.filter((x): x is string => typeof x === 'string' && /^[\w.-]+\/[\w.-]+$/.test(x)) : []
  } catch {
    return []
  }
}

/** Recursos propios de la app que ninguna pieza conocida nombra: cada `/api/<recurso>` del servidor. `conocidas`: las
 *  direcciones de las piezas conocidas (se prueban contra «/api/<recurso>»). */
export function recursosDe(fs: Archivo[], conocidas: RegExp[]): string[] {
  const out = new Set<string>()
  for (const f of fs) {
    if (!enServidor(f.archivo)) continue
    for (const m of f.texto.matchAll(/['"`]\/api\/([a-z][a-z0-9_-]{1,30})/gi)) {
      const r = m[1]!.toLowerCase()
      if (!/^(cuentas|salud|health|estado|status|version)$/.test(r) && !conocidas.some((re) => re.test(`/api/${r}`))) out.add(r)
    }
  }
  return [...out].sort()
}
export const nombreRecurso = (r: string) => r.charAt(0).toUpperCase() + r.slice(1).replace(/[-_]+/g, ' ')
