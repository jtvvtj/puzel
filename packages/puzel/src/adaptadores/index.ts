/**
 * Adaptadores de la Tienda de conexiones: el código que «Agregar a tu app» copia a la app de la persona.
 * Formato y paso a paso en docs/adaptadores.md. Agregar uno es solo crear su carpeta (se descubren solos):
 *
 *   adaptadores/<id>/adaptador.json   qué archivo se copia, cómo se llama en la app y qué claves pide (id = el de conexiones.yml)
 *   adaptadores/<id>/modulo.ts        el código para el servidor de la app: sin dependencias, solo fetch y node:*
 *   adaptadores/<id>/falso.ts         servidor de mentira (sobre comprobar/arnes.ts) para probar sin cuenta
 *   adaptadores/<id>/prueba.test.ts   la prueba del módulo contra su servidor de mentira
 *
 * «Agregar» copia el módulo, anota las claves en .env.example (o .env.ejemplo) entre marcas `puzel:<id>` y nunca escribe
 * claves de verdad. Las marcas permiten que «Terminar» sepa qué conexiones faltan por conectar.
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { safeTarget } from '../add'
import { t } from '../idioma'

export const CARPETA_ADAPTADORES = dirname(fileURLToPath(import.meta.url))
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const CLAVE_TEXTO = /^adaptador\.[a-z0-9_]+(\.[a-z0-9_]+)+$/

export const Clave = z.object({
  /** Nombre de la variable de entorno, en mayúsculas. */
  nombre: z.string().regex(/^[A-Z][A-Z0-9_]{1,60}$/),
  /** Sin ella no funciona con la cuenta real: «Terminar» la pide. */
  obligatoria: z.boolean(),
  /** Es un secreto (clave, token): nunca se muestra ni se escribe con valor. */
  secreta: z.boolean(),
  /** Clave del texto (data/idiomas/<idioma>/adaptador-<id>.json) que explica qué es y dónde se saca. */
  explica: z.string().regex(CLAVE_TEXTO),
}).strict()

const NOMBRE_CLAVE = /^[A-Z][A-Z0-9_]{1,60}$/
export const Manifiesto = z.object({
  id: z.string().regex(ID),
  /** Archivo de esta carpeta que se copia (casi siempre modulo.ts). */
  modulo: z.string().regex(/^[a-z0-9-]+\.ts$/),
  /** Cómo se llama en la app de la persona. */
  archivo: z.string().regex(/^[a-z0-9-]+\.ts$/),
  claves: z.array(Clave).min(1),
  /** Clave del texto con el uso en una o dos frases (qué función llamar). */
  uso: z.string().regex(CLAVE_TEXTO),
  /**
   * «Una de estas formas»: cuando el servicio se conecta de varias maneras (Gmail: con tu cuenta por OAuth o con una
   * cuenta de servicio), cada grupo es una forma completa. Basta con que estén puestas todas las claves de UNA forma
   * (además de las `obligatoria: true`). Las claves de los grupos van con `obligatoria: false`.
   */
  grupos: z.array(z.array(z.string().regex(NOMBRE_CLAVE)).min(1)).min(2).optional(),
}).strict().superRefine((m, ctx) => {
  const claves = new Map(m.claves.map((c) => [c.nombre, c]))
  const vistas = new Set<string>()
  for (const g of m.grupos ?? []) for (const n of g) {
    const c = claves.get(n)
    if (!c) ctx.addIssue({ code: 'custom', path: ['grupos'], message: `${n} está en grupos pero no en claves` })
    else if (c.obligatoria) ctx.addIssue({ code: 'custom', path: ['grupos'], message: `${n} está en una forma: va con obligatoria: false` })
    if (vistas.has(n)) ctx.addIssue({ code: 'custom', path: ['grupos'], message: `${n} está en dos formas` })
    vistas.add(n)
  }
})
export type Manifiesto = z.infer<typeof Manifiesto>

/** En qué forma (1, 2…) está una clave, o null si no es de ninguna. */
export const formaDe = (m: Pick<Manifiesto, 'grupos'>, nombre: string) => {
  const i = (m.grupos ?? []).findIndex((g) => g.includes(nombre))
  return i < 0 ? null : i + 1
}
/**
 * Las claves que faltan para que funcione: las obligatorias sin poner y, si tiene formas y ninguna está completa, las
 * que faltan de la forma más avanzada (la primera si empatan).
 */
export function clavesQueFaltan(m: Pick<Manifiesto, 'claves' | 'grupos'>, puesta: (nombre: string) => boolean): string[] {
  const faltan = m.claves.filter((c) => c.obligatoria && !puesta(c.nombre)).map((c) => c.nombre)
  if (!m.grupos?.length) return faltan
  const porForma = m.grupos.map((g) => g.filter((n) => !puesta(n)))
  if (porForma.some((f) => !f.length)) return faltan
  const avance = (g: string[], f: string[]) => (g.length - f.length) / g.length
  let mejor = 0
  porForma.forEach((f, i) => { if (avance(m.grupos![i]!, f) > avance(m.grupos![mejor]!, porForma[mejor]!)) mejor = i })
  return [...faltan, ...porForma[mejor]!]
}

/** Todos los adaptadores (cada carpeta con adaptador.json). `carpeta` solo para pruebas. */
export function adaptadores(carpeta = CARPETA_ADAPTADORES): Manifiesto[] {
  const r: Manifiesto[] = []
  for (const e of readdirSync(carpeta, { withFileTypes: true })) {
    if (!e.isDirectory() || !ID.test(e.name)) continue
    const f = join(carpeta, e.name, 'adaptador.json')
    if (!existsSync(f)) continue
    const m = Manifiesto.parse(JSON.parse(readFileSync(f, 'utf8')))
    if (m.id !== e.name) throw new Error(`adaptadores/${e.name}: el id del adaptador.json (${m.id}) no es el nombre de la carpeta`)
    r.push(m)
  }
  return r.sort((a, b) => a.id.localeCompare(b.id))
}
export const adaptadorDe = (id: string, carpeta = CARPETA_ADAPTADORES) => adaptadores(carpeta).find((a) => a.id === id) ?? null

/** Dónde va el módulo en la app: en servidor/conexiones/ si es una app de Puzel (o tiene servidor/), si no en conexiones/. */
export const destinoDe = (dir: string, m: Manifiesto) => (existsSync(join(dir, 'servidor')) && lstatSync(join(dir, 'servidor')).isDirectory() ? `servidor/conexiones/${m.archivo}` : `conexiones/${m.archivo}`)
/** El archivo de ejemplo de claves que ya usa la app (Puzel usa .env.ejemplo); si no hay, .env.example. */
export const ejemploDe = (dir: string) => ['.env.ejemplo', '.env.example'].find((f) => existsSync(join(dir, f))) ?? '.env.example'

const inicio = (id: string) => `# --- puzel:${id} ---`
const fin = (id: string) => `# --- fin puzel:${id} ---`
/** El bloque de claves para .env.example: cada una con su explicación y SIN valor. */
export function bloqueEnv(m: Manifiesto, nombre: string): string {
  const nota = (c: Manifiesto['claves'][number]) => {
    const f = formaDe(m, c.nombre)
    return f ? ` ${t('tienda.env.forma', { n: f, total: m.grupos!.length })}` : c.obligatoria ? '' : ` ${t('tienda.env.opcional')}`
  }
  return [inicio(m.id), `# ${t('tienda.env.titulo', { nombre })}`, ...(m.grupos ? [`# ${t('tienda.env.formas', { total: m.grupos.length })}`] : []), ...m.claves.flatMap((c) => [`# ${t(c.explica)}${nota(c)}`, `${c.nombre}=`]), fin(m.id)].join('\n')
}

export interface Agregado { id: string; archivo: string; ejemplo: string; claves: { nombre: string; obligatoria: boolean; secreta: boolean; explica: string; forma: number | null }[]; uso: string; yaEstaba: boolean }
/**
 * Copia el módulo a la app y anota sus claves. Si ya estaba, lo deja al día (vuelve a copiar el módulo y reemplaza su
 * bloque). No sigue enlaces simbólicos ni escribe fuera de la carpeta de la app; no toca .env.
 */
export function agregarAdaptador(dir: string, id: string, nombre: string, carpeta = CARPETA_ADAPTADORES): Agregado {
  const m = adaptadorDe(id, carpeta)
  if (!m) throw new Error(t('tienda.agregar.sin_adaptador'))
  const archivo = destinoDe(dir, m)
  const abs = safeTarget(dir, archivo)
  const yaEstaba = existsSync(abs)
  mkdirSync(dirname(abs), { recursive: true })
  safeTarget(dir, archivo)
  writeFileSync(abs, readFileSync(join(carpeta, id, m.modulo), 'utf8'))
  const ejemplo = ejemploDe(dir)
  const absEj = safeTarget(dir, ejemplo)
  const antes = existsSync(absEj) ? readFileSync(absEj, 'utf8') : ''
  const bloque = bloqueEnv(m, nombre)
  const re = new RegExp(`${inicio(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${fin(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
  const despues = re.test(antes) ? antes.replace(re, bloque) : `${antes}${antes && !antes.endsWith('\n') ? '\n' : ''}${antes ? '\n' : ''}${bloque}\n`
  writeFileSync(absEj, despues)
  return { id, archivo, ejemplo, claves: m.claves.map((c) => ({ ...c, explica: t(c.explica), forma: formaDe(m, c.nombre) })), uso: t(m.uso), yaEstaba }
}

/** Las conexiones agregadas a la app (por sus marcas en el ejemplo de claves) y qué claves obligatorias faltan en .env. */
export function conexionesAgregadas(dir: string, carpeta = CARPETA_ADAPTADORES): { id: string; faltan: string[] }[] {
  const ejemplo = join(dir, ejemploDe(dir))
  if (!existsSync(ejemplo) || lstatSync(ejemplo).isSymbolicLink()) return []
  const texto = readFileSync(ejemplo, 'utf8')
  const envF = join(dir, '.env')
  const env = existsSync(envF) && !lstatSync(envF).isSymbolicLink() ? readFileSync(envF, 'utf8') : ''
  const puesta = (k: string) => new RegExp(`^${k}=\\S+`, 'm').test(env)
  return adaptadores(carpeta)
    .filter((m) => texto.includes(inicio(m.id)))
    .map((m) => ({ id: m.id, faltan: clavesQueFaltan(m, puesta) }))
}
