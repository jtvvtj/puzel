/**
 * Llamadas a otros servicios. Siempre con tiempo máximo; solo se reintenta lo que se puede repetir sin daño (leer, o
 * escribir con `llave`); si un servicio está caído se deja de insistir unos segundos; y su respuesta se valida.
 */
import type { z } from 'zod'
import { registro } from './registro.ts'

export class ErrorExterno extends Error {
  estado: number
  constructor(m: string, estado = 0) {
    super(m)
    this.name = 'ErrorExterno'
    this.estado = estado
  }
}
const circuito = new Map<string, { fallas: number; hasta: number }>()
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface Pedido {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  cuerpo?: unknown
  llave?: string
  plazo?: number
  cabeceras?: Record<string, string>
}
const conectores = new Map<string, (ruta: string, o: Pedido) => Promise<unknown>>()
/** Atiende una dirección aquí mismo en vez de salir a la red (así se conecta un servicio real sin cambiar las rutas). */
export const conectar = (base: string, f: (ruta: string, o: Pedido) => Promise<unknown>) => void conectores.set(new URL(base).origin, f)

export async function llamar<T extends z.ZodType>(url: string, forma: T, o: Pedido = {}): Promise<z.infer<T>> {
  const conector = conectores.get(new URL(url).origin)
  if (conector) {
    const v = forma.safeParse(await conector(new URL(url).pathname, o))
    if (!v.success) throw new ErrorExterno('el servicio respondió con otro formato')
    return v.data
  }
  const metodo = o.metodo ?? (o.cuerpo === undefined ? 'GET' : 'POST')
  const servicio = new URL(url).host
  const repetible = metodo === 'GET' || !!o.llave
  const est = circuito.get(servicio) ?? { fallas: 0, hasta: 0 }
  circuito.set(servicio, est)
  if (est.hasta > Date.now()) throw new ErrorExterno(`${servicio} no está disponible por ahora`)
  let ultimo = new ErrorExterno('sin respuesta')
  for (let i = 0; i < (repetible ? 3 : 1); i++) {
    if (i) await pausa(250 * 2 ** i * (0.5 + Math.random()))
    try {
      const r = await fetch(url, {
        method: metodo,
        headers: { accept: 'application/json', ...(o.cuerpo === undefined ? {} : { 'content-type': 'application/json' }), ...(o.llave ? { 'idempotency-key': o.llave } : {}), ...o.cabeceras },
        body: o.cuerpo === undefined ? undefined : JSON.stringify(o.cuerpo),
        signal: AbortSignal.timeout(o.plazo ?? 5000),
      })
      const texto = await r.text()
      if (r.status >= 500 || r.status === 429) throw new ErrorExterno(`${servicio} respondió ${r.status}`, r.status)
      est.fallas = 0
      if (!r.ok) throw Object.assign(new ErrorExterno(`${servicio} rechazó la solicitud (${r.status})`, r.status), { definitivo: true })
      let json: unknown
      try {
        json = JSON.parse(texto)
      } catch {
        throw Object.assign(new ErrorExterno(`${servicio} respondió algo que no es JSON`), { definitivo: true })
      }
      const v = forma.safeParse(json)
      if (!v.success) throw Object.assign(new ErrorExterno(`${servicio} respondió con otro formato`), { definitivo: true })
      return v.data
    } catch (e) {
      ultimo = e instanceof ErrorExterno ? e : new ErrorExterno(`${servicio}: ${(e as Error).name === 'TimeoutError' ? 'no respondió a tiempo' : 'no se pudo conectar'}`)
      if ((ultimo as { definitivo?: boolean }).definitivo) throw ultimo
      if (++est.fallas >= 5) est.hasta = Date.now() + 20_000
    }
  }
  registro.aviso('servicio_externo_falla', { servicio, error: ultimo.message })
  throw ultimo
}
