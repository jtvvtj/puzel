/**
 * HubSpot de mentira sobre el arnés: contactos (buscar por correo, crear, cambiar), embudos y negocios, con la forma y
 * los estados de su documentación: 404 si no existe, 409 si el correo ya está, 401 y 403 con { status, message, category }.
 */
import { ConEstado, type Servicios } from '../../comprobar/arnes'

export const LLAVE_FALSA = 'pat-na1-falsa-para-pruebas'

export function montarFalso(s: Servicios) {
  const contactos = new Map<string, { id: string; properties: Record<string, string | null> }>()
  const negocios: { id: string; properties: Record<string, string>; associations?: unknown }[] = []
  /** `colarse`: otro crea el contacto justo entre la búsqueda y la creación. */
  const estado = { responder: null as ConEstado | null, colarse: null as (() => void) | null }
  let n = 100
  const err = (e: number, category: string, message: string) => new ConEstado(e, { status: 'error', message, correlationId: 'c0rr', category })
  const revisar = () => (s.llamadas.at(-1)?.h.authorization !== `Bearer ${LLAVE_FALSA}` ? err(401, 'INVALID_AUTHENTICATION', 'Authentication credentials not found.') : estado.responder)
  const guardar = (properties: Record<string, string | null>) => {
    const c = { id: String(++n), properties }
    contactos.set(String(properties.email), c)
    return c
  }
  s.extra['GET /crm/v3/objects/contacts'] = (_c, ruta) => {
    const mal = revisar()
    if (mal) return mal
    const u = new URL(ruta, 'http://x')
    const c = contactos.get(decodeURIComponent(u.pathname.split('/').pop()!))
    if (!c || u.searchParams.get('idProperty') !== 'email') return err(404, 'OBJECT_NOT_FOUND', 'resource not found')
    const pide = (u.searchParams.get('properties') ?? '').split(',').filter(Boolean)
    return { id: c.id, properties: Object.fromEntries(pide.map((k) => [k, c.properties[k] ?? null])) }
  }
  s.extra['POST /crm/v3/objects/contacts'] = (c: { properties: Record<string, string> }) => {
    const mal = revisar()
    if (mal) return mal
    estado.colarse?.()
    estado.colarse = null
    const ya = contactos.get(c.properties.email!)
    if (ya) return err(409, 'CONFLICT', `Contact already exists. Existing ID: ${ya.id}`)
    if ('no_existe' in c.properties) return err(400, 'VALIDATION_ERROR', 'Property "no_existe" does not exist')
    return new ConEstado(201, guardar({ ...c.properties }))
  }
  s.extra['PATCH /crm/v3/objects/contacts'] = (c: { properties: Record<string, string> }, ruta: string) => {
    const mal = revisar()
    if (mal) return mal
    const x = [...contactos.values()].find((y) => y.id === ruta.split('/').pop())
    if (!x) return err(404, 'OBJECT_NOT_FOUND', 'resource not found')
    Object.assign(x.properties, c.properties)
    return x
  }
  s.extra['GET /crm/v3/pipelines/deals'] = () =>
    revisar() ?? { results: [{ id: 'otro', label: 'Mayoristas', displayOrder: 1, stages: [{ id: 'm1', label: 'Contacto', displayOrder: 0 }] }, { id: 'default', label: 'Ventas', displayOrder: 0, stages: [{ id: 'cerrado', label: 'Cerrado', displayOrder: 5 }, { id: 'nuevo', label: 'Nuevo', displayOrder: 0 }] }] }
  s.extra['POST /crm/v3/objects/deals'] = (c: { properties: Record<string, string>; associations?: unknown }) => {
    const mal = revisar()
    if (mal) return mal
    const d = { id: String(++n), ...c }
    negocios.push(d)
    return new ConEstado(201, d)
  }
  return { contactos, negocios, estado, guardar, env: { HUBSPOT_LLAVE: LLAVE_FALSA, HUBSPOT_URL: s.url } as Record<string, string> }
}
