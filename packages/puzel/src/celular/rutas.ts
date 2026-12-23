/**
 * Las rutas de «Escribirle a Puzel desde el celular». servirTaller ya revisó la llave.
 *   GET  /celular                  cómo está (sin la clave del bot)
 *   POST /celular/conectar         {clave}
 *   POST /celular/emparejar        un código nuevo, de un solo uso
 *   POST /celular/encender         {si}
 *   POST /celular/desemparejar     corta todo en el acto
 *   POST /celular/quitar           olvida el bot y su clave
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { telegramDe } from './telegram'

async function leer(req: IncomingMessage): Promise<Record<string, unknown>> {
  let x = ''
  for await (const c of req) if ((x += c).length > 2000) throw new Aviso(tr('motor-barrido.pedido.grande'))
  try {
    const j: unknown = JSON.parse(x || '{}')
    if (j && typeof j === 'object' && !Array.isArray(j)) return j as Record<string, unknown>
  } catch {}
  throw new Aviso(tr('motor-barrido.pedido.no_entendi'))
}
export async function rutasCelular(t: Taller, req: IncomingMessage, res: ServerResponse, ruta: string): Promise<void> {
  const json = (s: number, x: unknown) => void res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
  const g = telegramDe(t)
  const hacer: Record<string, (x: Record<string, unknown>) => unknown> = {
    conectar: (x) => g.conectar(x.clave),
    emparejar: () => g.emparejar(),
    encender: (x) => g.encender(x.si === true),
    desemparejar: () => g.desemparejar(),
    quitar: () => g.quitar(),
  }
  const que = ruta.slice('/celular/'.length)
  try {
    if (req.method === 'GET' && ruta === '/celular') return json(200, g.ver())
    if (req.method === 'POST' && Object.hasOwn(hacer, que)) return json(200, await hacer[que]!(await leer(req)))
    json(404, { error: tr('motor-barrido.pedido.no_existe') })
  } catch (e) {
    // solo los avisos de Puzel llegan a la pantalla: lo inesperado va sin detalles, que podrían traer la clave
    json(e instanceof Aviso ? 400 : 500, { error: e instanceof Aviso ? e.message : tr('motor-barrido.pedido.fallo') })
  }
}
