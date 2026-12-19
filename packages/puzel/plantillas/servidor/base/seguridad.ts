/** Barreras para toda la app: número de solicitud, cabeceras, origen permitido, tamaño máximo y límite de uso. */
import { randomUUID } from 'node:crypto'
import type { Context, MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getConnInfo } from '@hono/node-server/conninfo'
import { config, produccion } from './config.ts'
import { ErrorApp } from './errores.ts'
import { registro } from './registro.ts'

let avisado = false
/** Dirección de la persona. Detrás de un proxy propio, define PROXY_CONFIABLE=1 para leer X-Forwarded-For. */
export function ip(c: Context): string {
  if (process.env.PROXY_CONFIABLE === '1') return c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'desconocida'
  if (!avisado && c.req.header('x-forwarded-for')) {
    avisado = true
    registro.aviso('falta_PROXY_CONFIABLE', { porque: 'Hay un proxy delante y todas las personas parecen una sola: los límites de uso las frenarían juntas. Define PROXY_CONFIABLE=1.' })
  }
  try {
    return getConnInfo(c).remote.address ?? 'desconocida'
  } catch {
    return 'desconocida'
  }
}

/** Sube solo si cambias algo que rompa a quien ya usa la API; agregar campos no la cambia. */
export const VERSION_API = '1'

export const solicitud: MiddlewareHandler = async (c, next) => {
  const id = randomUUID()
  c.set('solicitud', id)
  c.header('X-Solicitud', id)
  c.header('X-Version-Api', VERSION_API)
  const t0 = performance.now()
  await next()
  if (c.req.path.startsWith('/api/') && c.req.path !== '/api/salud') registro.info('solicitud', { solicitud: id, metodo: c.req.method, ruta: c.req.path, estado: c.res.status, ms: Math.round(performance.now() - t0) })
}

export const cabeceras: MiddlewareHandler = async (c, next) => {
  await next()
  const h = c.res.headers
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('X-Frame-Options', 'DENY')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
  if (!h.has('Content-Security-Policy')) h.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
  if (config.url.startsWith('https:')) h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  if (c.req.path.startsWith('/api/') && !h.has('Cache-Control')) h.set('Cache-Control', 'no-store')
}

/** En producción con https, lo que llega por http se manda a https. */
export const soloHttps: MiddlewareHandler = async (c, next) => {
  if (produccion && config.url.startsWith('https:') && c.req.header('x-forwarded-proto') === 'http') return c.redirect(config.url + c.req.path, 308)
  await next()
}

const ORIGENES = new Set([new URL(config.url).origin, ...(process.env.ORIGENES ?? '').split(',').map((x) => x.trim()).filter(Boolean)])
/** Otro sitio no puede actuar con la sesión de la persona (CSRF) ni leer la API (CORS: no se abre a nadie más). */
export const mismoOrigen: MiddlewareHandler = async (c, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const o = c.req.header('origin')
    if ((o && !ORIGENES.has(o)) || (!o && c.req.header('sec-fetch-site') === 'cross-site')) throw new ErrorApp(403, 'origen_no_permitido', 'Esta acción solo se puede hacer desde nuestro sitio.')
  }
  await next()
}

const grandes: [string, number][] = []
/** Permite envíos más grandes en una ruta (subir archivos): `permitirGrande('/api/archivos', 20 * 1024)`. El resto sigue en 256 KB. */
export const permitirGrande = (prefijo: string, kb: number) => void grandes.push([prefijo, kb])
export const tamanoMaximo = (kb = 256): MiddlewareHandler => async (c, next) => {
  const max = Math.max(kb, ...grandes.filter(([p]) => c.req.path.startsWith(p)).map(([, k]) => k))
  return bodyLimit({ maxSize: max * 1024, onError: () => { throw new ErrorApp(413, 'muy_grande', `El envío supera el máximo de ${max} KB.`) } })(c, next)
}

const usos = new Map<string, { n: number; hasta: number }>()
setInterval(() => {
  for (const [k, v] of usos) if (v.hasta < Date.now()) usos.delete(k)
}, 60_000).unref()
/** Suma un uso; si pasó el máximo en la ventana, 429. `por` puede ser la IP, la cuenta o ambas. */
export function usar(clave: string, max: number, segundos: number) {
  const ahora = Date.now()
  const u = usos.get(clave)
  if (!u || u.hasta < ahora) return void usos.set(clave, { n: 1, hasta: ahora + segundos * 1000 })
  if (++u.n > max) throw new ErrorApp(429, 'demasiados_intentos', 'Demasiados intentos seguidos. Espera un momento.', { espera: String(Math.ceil((u.hasta - ahora) / 1000)) })
}
export const limite = (nombre: string, max: number, segundos: number, por: (c: Context) => string = ip): MiddlewareHandler => async (c, next) => {
  usar(`${nombre}:${por(c)}`, max, segundos)
  await next()
}
