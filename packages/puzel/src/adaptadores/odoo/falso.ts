/**
 * Odoo 19 de mentira sobre el arnés: POST /json/2/<modelo>/<método> con la forma de su API JSON-2 (los errores traen
 * { name, message, arguments, context, debug }; un campo vacío es false; create devuelve la lista de ids), según su
 * documentación y su código abierto (addons/rpc/controllers/json2.py).
 */
import { ConEstado, type Servicios } from '../../comprobar/arnes'

export const LLAVE_FALSA = 'llave-de-odoo-falsa'
type Fila = Record<string, unknown> & { id: number }

export function montarFalso(s: Servicios) {
  const tablas: Record<string, Fila[]> = {
    'res.partner': [],
    'sale.order': [],
    'sale.order.line': [],
    'product.product': [
      { id: 7, default_code: 'PAN-01', name: 'Pan amasado', qty_available: 10, free_qty: 8 },
      { id: 8, default_code: 'QUE-01', name: 'Queso', qty_available: 0, free_qty: 0 },
      { id: 9, default_code: 'REP', name: 'Uno', qty_available: 1, free_qty: 1 },
      { id: 10, default_code: 'REP', name: 'Dos', qty_available: 1, free_qty: 1 },
    ],
  }
  const estado = { responder: null as ConEstado | null, fallaConfirmar: false }
  let n = 40
  const err = (e: number, name: string, message: string) => new ConEstado(e, { name, message, arguments: [message], context: {}, debug: 'Traceback: /opt/odoo/secreto.py' })
  const cumple = (f: Fila, d: [string, string, unknown][]) => d.every(([c, op, v]) => (op === '=' ? f[c] === v : op === '!=' ? f[c] !== v : (v as unknown[]).includes(f[c])))
  s.extra['POST /json/2'] = (c: any, ruta: string) => {
    if (s.llamadas.at(-1)?.h.authorization !== `bearer ${LLAVE_FALSA}`) return err(401, 'werkzeug.exceptions.Unauthorized', 'Invalid apikey')
    if (estado.responder) return estado.responder
    const [, , , modelo, metodo] = ruta.split('/')
    const t = tablas[modelo!]
    if (!t) return err(404, 'werkzeug.exceptions.NotFound', `the model '${modelo}' does not exist`)
    if (metodo === 'search_read') return t.filter((f) => cumple(f, c.domain)).slice(0, c.limit).map((f) => ({ id: f.id, ...Object.fromEntries(c.fields.map((k: string) => [k, f[k] ?? false])) }))
    if (metodo === 'create')
      return c.vals_list.map((v: Record<string, unknown>) => {
        const f: Fila = { id: ++n, ...v, ...(modelo === 'res.partner' ? { email_normalized: v.email } : { name: `S000${n}`, state: 'draft' }) }
        t.push(f)
        for (const [, , l] of (v.order_line ?? []) as [number, number, Record<string, any>][]) {
          tablas['sale.order.line']!.push({ id: ++n, order_id: f.id, display_type: false, price_unit: 1000, ...l, product_id: [l.product_id, 'x'] })
        }
        return f.id
      })
    const filas = t.filter((f) => c.ids.includes(f.id))
    if (metodo === 'write') filas.forEach((f) => Object.assign(f, c.vals))
    else if (metodo === 'action_confirm') {
      if (estado.fallaConfirmar) return err(503, 'x', 'x')
      filas.forEach((f) => (f.state = 'sale'))
    } else return err(404, 'werkzeug.exceptions.NotFound', 'no method')
    return true
  }
  return { tablas, estado, env: { ODOO_URL: s.url, ODOO_LLAVE: LLAVE_FALSA } as Record<string, string> }
}
