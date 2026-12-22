/**
 * Airtable de mentira sobre el arnés: GET y POST /v0/<base>/<tabla> con la forma de la documentación oficial
 * ({ records: [{ id, createdTime, fields }], offset }), páginas de hasta `pageSize`, máximo 10 registros por creación y
 * errores con su formato ({ error: { type, message } } o { error: 'NOT_FOUND' }). Anota la hora de cada pedido para
 * revisar que el módulo no pase de 5 por segundo.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'patFalsoParaPruebas.0123456789abcdef'
export const BASE_FALSA = 'appFalsa0123456AB'

export function montarFalso(s: Servicios) {
  const tablas = new Map<string, { id: string; createdTime: string; fields: Record<string, unknown> }[]>([['Pedidos', []]])
  const estado = { limite: false, sinPermiso: false, horas: [] as number[], ultimoTypecast: undefined as boolean | undefined }
  const err = (type: string, message: string) => ({ error: { type, message } })
  const revisar = (ruta: string) => {
    estado.horas.push(Date.now())
    if (s.llamadas.at(-1)?.h.authorization !== `Bearer ${TOKEN_FALSO}`) return { e: err('AUTHENTICATION_REQUIRED', 'Authentication required') }
    if (estado.limite) return { e: err('RATE_LIMIT_REACHED', 'Rate limit exceeded. Please try again later') }
    const m = /^\/v0\/([^/]+)\/([^?]+)(?:\?(.*))?$/.exec(ruta)
    if (!m || m[1] !== BASE_FALSA) return { e: { error: 'NOT_FOUND' } }
    if (estado.sinPermiso) return { e: err('INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND', 'Invalid permissions, or the requested model was not found.') }
    const tabla = tablas.get(decodeURIComponent(m[2]!))
    if (!tabla) return { e: err('INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND', 'Invalid permissions, or the requested model was not found.') }
    return { tabla, q: new URLSearchParams(m[3] ?? '') }
  }
  s.extra['GET /v0'] = (_c: unknown, ruta: string) => {
    const r = revisar(ruta)
    if (r.e) return r.e
    const q = r.q!
    let filas = r.tabla!
    const formula = q.get('filterByFormula')
    // fórmulas de mentira: solo «{Campo} = 'valor'»
    const fm = formula ? /^\{(.+)\} = '(.*)'$/.exec(formula) : null
    if (formula && !fm) return err('INVALID_FILTER_BY_FORMULA', 'The formula for filtering records is invalid')
    if (fm) filas = filas.filter((x) => String(x.fields[fm[1]!] ?? '') === fm[2])
    const max = Math.min(Number(q.get('maxRecords') ?? filas.length), filas.length)
    const tam = Math.min(Number(q.get('pageSize') ?? 100), 100)
    const desde = Number(q.get('offset')?.replace('itr', '') ?? 0)
    const hasta = Math.min(desde + tam, max)
    const campos = q.getAll('fields[]')
    const records = filas.slice(desde, hasta).map((x) => (campos.length ? { ...x, fields: Object.fromEntries(Object.entries(x.fields).filter(([k]) => campos.includes(k))) } : x))
    return { records, ...(hasta < max ? { offset: `itr${hasta}` } : {}) }
  }
  s.extra['POST /v0'] = (c: { records?: { fields?: Record<string, unknown> }[]; typecast?: boolean }, ruta: string) => {
    const r = revisar(ruta)
    if (r.e) return r.e
    if (!Array.isArray(c?.records) || !c.records.length || c.records.length > 10) return err('INVALID_RECORDS', 'You must provide an array of up to 10 record objects')
    estado.ultimoTypecast = c.typecast
    for (const x of c.records) if ('Cantidad' in (x.fields ?? {}) && typeof x.fields!.Cantidad !== 'number' && !c.typecast) return err('INVALID_VALUE_FOR_COLUMN', 'Field "Cantidad" cannot accept the provided value')
    const nuevos = c.records.map((x) => ({ id: `rec${randomBytes(7).toString('hex').slice(0, 14)}`, createdTime: new Date().toISOString(), fields: { ...x.fields, ...(c.typecast && typeof x.fields?.Cantidad === 'string' ? { Cantidad: Number(x.fields.Cantidad) } : {}) } }))
    r.tabla!.push(...nuevos)
    return { records: nuevos }
  }
  return { tablas, estado, env: { AIRTABLE_TOKEN: TOKEN_FALSO, AIRTABLE_BASE_ID: BASE_FALSA, AIRTABLE_URL: s.url } as Record<string, string> }
}
