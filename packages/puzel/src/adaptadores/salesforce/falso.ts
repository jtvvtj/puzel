/**
 * Salesforce de mentira sobre el arnés: el pase (client credentials), la consulta por correo y crear o cambiar un Lead,
 * con sus formas: errores como [{ errorCode, message }], 201 al crear, 204 sin cuerpo al cambiar y 401 si el pase venció.
 */
import { ConEstado, type Servicios } from '../../comprobar/arnes'

export const CLIENTE = 'cliente-falso', SECRETO = 'secreto-falso'
const OFICIALES = ['Id', 'LastName', 'FirstName', 'Company', 'Phone', 'Description', 'LeadSource', 'City']
type Lead = Record<string, unknown> & { Id: string }

export function montarFalso(s: Servicios) {
  const leads: Lead[] = []
  const estado = { responder: null as ConEstado | null, pase: 'pase-1', pases: 0 }
  let n = 0
  const err = (e: number, errorCode: string, message = 'x') => new ConEstado(e, [{ errorCode, message }])
  const revisar = () => (s.llamadas.at(-1)?.h.authorization !== `Bearer ${estado.pase}` ? err(401, 'INVALID_SESSION_ID', 'Session expired or invalid') : estado.responder)
  s.extra['POST /services/oauth2/token'] = (c: string) => {
    const q = new URLSearchParams(c)
    estado.pases++
    if (q.get('grant_type') !== 'client_credentials' || q.get('client_id') !== CLIENTE || q.get('client_secret') !== SECRETO) return new ConEstado(400, { error: 'invalid_client', error_description: 'invalid client credentials' })
    return { access_token: estado.pase, instance_url: s.url, token_type: 'Bearer' }
  }
  s.extra['GET /services/data/v65.0/query'] = (_c, ruta: string) => {
    const mal = revisar()
    if (mal) return mal
    const q = new URL(ruta, 'http://x').searchParams.get('q')!
    const m = /^SELECT (.+) FROM Lead WHERE Email = '((?:[^'\\]|\\.)*)' AND IsConverted = false ORDER BY CreatedDate LIMIT 1$/.exec(q)
    if (!m) return err(400, 'MALFORMED_QUERY', q)
    const correo = m[2]!.replace(/\\(.)/g, '$1')
    const campos = m[1]!.split(', ')
    const records = leads.filter((l) => l.Email === correo && !l.IsConverted).slice(0, 1).map((l) => Object.fromEntries(campos.map((k) => {
      // como el de verdad: no distingue mayúsculas y responde con el nombre oficial del campo
      const oficial = [...OFICIALES, ...Object.keys(l)].find((x) => x.toLowerCase() === k.toLowerCase()) ?? k
      return [oficial, l[oficial] ?? null]
    })))
    return { totalSize: records.length, done: true, records }
  }
  s.extra['POST /services/data/v65.0/sobjects/Lead'] = (c: Record<string, unknown>) => {
    const mal = revisar()
    if (mal) return mal
    if (!c.LastName || !c.Company) return err(400, 'REQUIRED_FIELD_MISSING', 'Required fields are missing: [LastName, Company]')
    const l = { ...c, Id: `00Q00000000000${++n}AAA`.slice(-18) }
    leads.push(l)
    return new ConEstado(201, { id: l.Id, success: true, errors: [] })
  }
  s.extra['PATCH /services/data/v65.0/sobjects/Lead'] = (c: Record<string, unknown>, ruta: string) => {
    const mal = revisar()
    if (mal) return mal
    const l = leads.find((x) => x.Id === ruta.split('/').pop())
    if (!l) return err(404, 'NOT_FOUND')
    Object.assign(l, c)
    return new ConEstado(204)
  }
  return { leads, estado, err, env: { SALESFORCE_URL: s.url, SALESFORCE_CLIENTE_ID: CLIENTE, SALESFORCE_CLIENTE_SECRETO: SECRETO } as Record<string, string> }
}
