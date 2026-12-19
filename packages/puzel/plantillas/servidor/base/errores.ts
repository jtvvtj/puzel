/** Todos los errores salen igual: { error: { codigo, mensaje, campos?, solicitud } }. Nada interno llega a la persona. */
import { createHash } from 'node:crypto'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { z } from 'zod'
import { registro } from './registro.ts'

export class ErrorApp extends Error {
  estado: ContentfulStatusCode
  codigo: string
  campos?: Record<string, string>
  constructor(estado: ContentfulStatusCode, codigo: string, mensaje: string, campos?: Record<string, string>) {
    super(mensaje)
    this.estado = estado
    this.codigo = codigo
    this.campos = campos
  }
}
export const noExiste = (que = 'Lo que buscas') => new ErrorApp(404, 'no_existe', `${que} no existe.`)
export const prohibido = (m = 'No tienes permiso para hacer esto.') => new ErrorApp(403, 'sin_permiso', m)
export const conflicto = (codigo: string, m: string) => new ErrorApp(409, codigo, m)

export function responderError(e: unknown, c: Context) {
  const solicitud = c.get('solicitud') as string | undefined
  if (e instanceof ErrorApp) {
    if (e.estado === 429) c.header('Retry-After', String(e.campos?.espera ?? 60))
    return c.json({ error: { codigo: e.codigo, mensaje: e.message, ...(e.campos ? { campos: e.campos } : {}), solicitud } }, e.estado)
  }
  if (e instanceof Error && e.name === 'ErrorExterno') {
    registro.aviso('servicio_externo', { solicitud, ruta: c.req.path, error: e.message })
    return c.json({ error: { codigo: 'servicio_no_disponible', mensaje: 'Un servicio que necesitamos no está respondiendo. Intenta de nuevo en un momento.', solicitud } }, 503)
  }
  registro.error('error_interno', { solicitud, ruta: c.req.path, error: e })
  return c.json({ error: { codigo: 'interno', mensaje: 'Algo falló de nuestro lado. Intenta de nuevo en un momento.', solicitud } }, 500)
}

/** Lee el cuerpo y lo valida. Con z.strictObject, un campo que no se espera se rechaza. */
export async function validar<T extends z.ZodType>(c: Context, forma: T): Promise<z.infer<T>> {
  let crudo: unknown
  try {
    crudo = await c.req.json()
  } catch {
    throw new ErrorApp(400, 'cuerpo_invalido', 'No pudimos leer los datos enviados.')
  }
  const r = forma.safeParse(crudo)
  if (r.success) return r.data
  const campos: Record<string, string> = {}
  for (const i of r.error.issues) campos[i.path.join('.') || (i.code === 'unrecognized_keys' ? i.keys.join(', ') : 'general')] ??= i.message
  throw new ErrorApp(400, 'datos_invalidos', 'Revisa los datos marcados.', campos)
}
/** Páginas con tope: ?limite=20&desde=0 */
export function pagina(c: Context, tope = 100) {
  const n = (k: string, def: number) => (Number.isFinite(Number(c.req.query(k) ?? def)) ? Math.trunc(Number(c.req.query(k) ?? def)) : def)
  return { limite: Math.min(Math.max(n('limite', 20), 1), tope), desde: Math.max(n('desde', 0), 0) }
}
/**
 * Para lo que se lee mucho: `const igual = sinCambios(c, marca); if (igual) return igual`. La marca cambia cuando cambia
 * el dato (p. ej. `${id}:${version}`): si el navegador ya lo tiene, no se manda de nuevo; si cambió, llega al instante.
 */
export function sinCambios(c: Context, marca: string, publico = false): Response | null {
  const etag = createHash('sha256').update(marca).digest('hex').slice(0, 20)
  c.header('ETag', `"${etag}"`)
  c.header('Cache-Control', publico ? 'public, no-cache' : 'private, no-cache')
  // al comprimir, la marca viaja como W/"…": se comparan sin eso
  return (c.req.header('if-none-match') ?? '').includes(etag) ? c.body(null, 304) : null
}
