/**
 * El Odoo de la persona, para que la IA del chat lo consulte: clientes, pedidos de venta y productos. Solo lee, y solo
 * con estas tres consultas: la IA no elige tablas ni campos. Va por la API JSON-2 de Odoo 19
 * (odoo.com/documentation/19.0/developer/reference/external_api.html) con una clave que la persona crea allá.
 */
import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js'
import { NoSirve } from './correo'
import { ajeno, bien, dia, loQuePaso, mal, NO, palabras, YA_NO, type Permisos } from './correo-herramientas'
import { t as tr } from './idioma'

export interface DatosOdoo { url: string; llave: string; base?: string }
type Fila = Record<string, unknown>
const MAX_RESPUESTA = 2_000_000

/** Falló Odoo. `clave`: ya no acepta la clave, y hay que poner otra. */
export class FallaOdoo extends NoSirve {
  constructor(m: string, readonly clave = false) {
    super(m)
  }
}

export function datosOdoo(x: Record<string, unknown>, antes?: DatosOdoo): DatosOdoo {
  const v = (k: string) => (typeof x[k] === 'string' ? (x[k] as string).trim() : '')
  const url = (v('url') || antes?.url || '').replace(/\/+$/, '').toLowerCase()
  if (!/^https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(url)) throw new Error(tr('cuentas.odoo.mal_url'))
  const llave = v('llave')
  if (!/^[\x21-\x7e]{8,200}$/.test(llave)) throw new Error(tr('cuentas.odoo.mal_llave'))
  const base = v('base')
  if (base && !/^[\w.-]{1,100}$/.test(base)) throw new Error(tr('cuentas.odoo.mal_base'))
  return { url, llave, ...(base ? { base } : {}) }
}

async function consultar(d: DatosOdoo, modelo: string, metodo: 'search_read' | 'search_count', cuerpo: object, pedir: typeof fetch): Promise<unknown> {
  let r: Response, texto: string
  try {
    r = await pedir(`${d.url}/json/2/${modelo}/${metodo}`, {
      method: 'POST',
      headers: { authorization: `bearer ${d.llave}`, 'content-type': 'application/json; charset=utf-8', ...(d.base ? { 'x-odoo-database': d.base } : {}) },
      body: JSON.stringify(cuerpo), redirect: 'error', signal: AbortSignal.timeout(20_000),
    })
    texto = await r.text()
  } catch {
    throw new FallaOdoo(tr('cuentas.odoo.no_contesta'))
  }
  if (r.status === 401) throw new FallaOdoo(tr('cuentas.odoo.clave_vencida'), true)
  if (r.status === 403) throw new FallaOdoo(tr('cuentas.odoo.sin_permiso'))
  if (r.status === 404) throw new FallaOdoo(tr('cuentas.odoo.no_encontro'))
  if (!r.ok || texto.length > MAX_RESPUESTA) throw new FallaOdoo(tr('cuentas.odoo.problema'))
  try {
    return JSON.parse(texto)
  } catch {
    throw new FallaOdoo(tr('cuentas.odoo.problema'))
  }
}
/** Entra y ve clientes: si esto resulta, la cuenta sirve. */
export async function probarOdoo(d: DatosOdoo, pedir: typeof fetch = fetch): Promise<DatosOdoo> {
  if (typeof (await consultar(d, 'res.partner', 'search_count', { domain: [] }, pedir)) !== 'number') throw new FallaOdoo(tr('cuentas.odoo.problema'))
  return d
}

const MAX = { type: 'integer', description: 'Cuántos, hasta 100 (si no se dice, 30)' }
export const HERRAMIENTAS_ODOO: Tool[] = [
  { name: 'buscar_clientes', description: 'Busca clientes por nombre, correo o teléfono. Entrega id, nombre, correo, teléfono y ciudad.', annotations: { readOnlyHint: true }, inputSchema: { type: 'object', properties: { texto: { type: 'string' }, max: MAX } } },
  {
    name: 'pedidos', description: 'Pedidos de venta y cotizaciones, del más nuevo al más viejo: número, cliente, fecha, estado y total.', annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: { cliente: { type: 'integer', description: 'Id del cliente (de buscar_clientes)' }, desde: { type: 'string', description: 'AAAA-MM-DD' }, hasta: { type: 'string', description: 'AAAA-MM-DD, incluido' }, estado: { type: 'string', enum: ['cotizacion', 'confirmado', 'cancelado'] }, max: MAX } },
  },
  { name: 'productos', description: 'Productos por nombre o código: precio, cuánto hay en bodega y cuánto queda disponible.', annotations: { readOnlyHint: true }, inputSchema: { type: 'object', properties: { texto: { type: 'string' }, max: MAX } } },
]
const ESTADOS: Record<string, string[]> = { cotizacion: ['draft', 'sent'], confirmado: ['sale', 'done'], cancelado: ['cancel'] }
const DICE: Record<string, string> = { draft: 'cotización', sent: 'cotización enviada', sale: 'confirmado', done: 'confirmado', cancel: 'cancelado' }

/** Lo que se le pide a Odoo para cada consulta. Aquí se arma entero: de la IA solo vienen valores. */
function pedidoDe(que: string, x: Record<string, unknown>): { modelo: string; domain: unknown[]; fields: string[]; order: string } {
  const texto = palabras(x.texto)
  // en Odoo % y _ calzan con cualquier cosa: van como letras
  const como = `%${texto.replace(/[\\%_]/g, '\\$&')}%`
  const alguno = (campos: string[]) => (texto ? [...Array(campos.length - 1).fill('|'), ...campos.map((c) => [c, '=ilike', como])] : [])
  if (que === 'buscar_clientes') return { modelo: 'res.partner', domain: alguno(['name', 'email', 'phone']), fields: ['name', 'email', 'phone', 'city'], order: 'name, id' }
  if (que === 'productos') return { modelo: 'product.product', domain: alguno(['name', 'default_code']), fields: ['default_code', 'name', 'list_price', 'qty_available', 'free_qty'], order: 'name, id' }
  if (que !== 'pedidos') throw new NoSirve('Esa herramienta no existe. Pide la lista de nuevo.')
  if (x.cliente !== undefined && (!Number.isSafeInteger(x.cliente) || (x.cliente as number) < 1)) throw new NoSirve('«cliente» es el id que entrega buscar_clientes.')
  if (x.estado !== undefined && !Object.hasOwn(ESTADOS, String(x.estado))) throw new NoSirve(`«estado» puede ser: ${Object.keys(ESTADOS).join(', ')}.`)
  const desde = dia(x.desde), hasta = dia(x.hasta)
  return {
    modelo: 'sale.order',
    domain: [...(x.cliente ? [['partner_id', '=', x.cliente]] : []), ...(desde ? [['date_order', '>=', `${desde} 00:00:00`]] : []), ...(hasta ? [['date_order', '<=', `${hasta} 23:59:59`]] : []), ...(x.estado ? [['state', 'in', ESTADOS[String(x.estado)]]] : [])],
    fields: ['name', 'partner_id', 'date_order', 'state', 'amount_total', 'currency_id'], order: 'date_order desc, id desc',
  }
}
/** Odoo manda false cuando un campo está vacío y [id, nombre] cuando apunta a otra tabla. */
const valor = (v: unknown) => (v === false || v === null || v === undefined ? '' : Array.isArray(v) ? String(v[1] ?? '') : String(v))
function renglonDe(que: string, f: Fila): string {
  const v = (k: string) => valor(f[k]).replace(/\s+/g, ' ').slice(0, 200)
  const partes = que === 'buscar_clientes' ? [`cliente ${v('id')}`, v('name'), v('email'), v('phone'), v('city')]
    : que === 'productos' ? [v('default_code') || `producto ${v('id')}`, v('name'), `precio ${v('list_price')}`, `en bodega ${v('qty_available')}`, `disponible ${v('free_qty')}`]
      : [v('name'), `${v('partner_id')} (cliente ${Array.isArray(f.partner_id) ? f.partner_id[0] : ''})`, v('date_order'), DICE[v('state')] ?? v('state'), `total ${v('amount_total')} ${v('currency_id')}`]
  return partes.filter(Boolean).join(' · ')
}

export async function usarOdoo(que: string, x: Record<string, unknown>, p: Permisos, cuenta: () => DatosOdoo | null, pedir: typeof fetch = fetch, alVencer: () => void = () => {}): Promise<CallToolResult> {
  try {
    const { modelo, ...q } = pedidoDe(que, x)
    const max = x.max === undefined ? 30 : Number(x.max)
    if (!Number.isInteger(max) || max < 1 || max > 100) throw new NoSirve('«max» va entre 1 y 100.')
    if (!p.sigue()) return mal(YA_NO)
    if (!(await p.leer())) return mal(NO)
    // la persona pudo quitar el acceso mientras se le preguntaba
    const d = p.sigue() ? cuenta() : null
    if (!d) return mal(YA_NO)
    const r = await consultar(d, modelo, 'search_read', { ...q, limit: max + 1 }, pedir)
    if (!Array.isArray(r)) throw new FallaOdoo(tr('cuentas.odoo.problema'))
    if (!r.length) return bien('No hay nada con eso.')
    return bien(`${ajeno((r as Fila[]).slice(0, max).map((f) => renglonDe(que, f)).join('\n'), 'ODOO')}${r.length > max ? `\nHay más: se muestran ${max}. Pide algo más preciso.` : ''}`)
  } catch (e) {
    if (e instanceof FallaOdoo && e.clave) alVencer()
    return loQuePaso(e)
  }
}
