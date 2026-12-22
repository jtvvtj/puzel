/**
 * Notion de mentira sobre el arnés: una base con una fuente de datos (GET /v1/databases/{id}), crear página
 * (POST /v1/pages) y consultar (POST /v1/data_sources/{id}/query) con filtros simples y páginas de resultados. Exige
 * la cabecera Notion-Version y el token, y responde los errores con su forma ({ object: 'error', status, code, message }).
 */
import { randomUUID } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'ntn_falso_para_pruebas'
export const BASE_ID = '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d'
export const FUENTE_ID = '9f8e7d6c-5b4a-4f3e-8d2c-1b0a9f8e7d6c'

const error = (status: number, code: string, message: string) => ({ object: 'error', status, code, message, request_id: randomUUID() })
type Valor = Record<string, unknown>

/** Convierte lo que se escribe ({ title: [{ text: { content } }] }) en lo que Notion devuelve al leer. */
function leida(v: Valor) {
  const [tipo, dato] = Object.entries(v)[0] ?? ['', null]
  const rico = (x: unknown) => ((x as { text?: { content?: string } }[]) ?? []).map((t) => ({ type: 'text', text: { content: t.text?.content ?? '' }, plain_text: t.text?.content ?? '' }))
  return { id: randomUUID().slice(0, 4), type: tipo, [tipo]: tipo === 'title' || tipo === 'rich_text' ? rico(dato) : dato }
}

export function montarFalso(s: Servicios) {
  const estado = { limite: false, varias: false, paginas: [] as { id: string; url: string; properties: Record<string, ReturnType<typeof leida>> }[] }
  const revisar = () => {
    const h = s.llamadas.at(-1)?.h ?? {}
    if (!h['notion-version']) return error(400, 'missing_version', 'Notion-Version header failed validation: Notion-Version header should be defined')
    if (h.authorization !== `Bearer ${TOKEN_FALSO}`) return error(401, 'unauthorized', 'API token is invalid.')
    if (estado.limite) return error(429, 'rate_limited', 'You have been rate limited. Please try again in a few minutes.')
    return null
  }
  s.extra['GET /v1/databases'] = (_c: unknown, ruta: string) => {
    const e = revisar()
    if (e) return e
    if (ruta !== `/v1/databases/${BASE_ID}`) return error(404, 'object_not_found', 'Could not find database. Make sure the relevant pages and databases are shared with your integration.')
    return { object: 'database', id: BASE_ID, title: [{ plain_text: 'Pedidos' }], data_sources: estado.varias ? [{ id: FUENTE_ID, name: 'Pedidos' }, { id: randomUUID(), name: 'Archivo' }] : [{ id: FUENTE_ID, name: 'Pedidos' }] }
  }
  s.extra['POST /v1/pages'] = (c: { parent?: { type?: string; data_source_id?: string }; properties?: Record<string, Valor> }) => {
    const e = revisar()
    if (e) return e
    if (c.parent?.type !== 'data_source_id' || c.parent.data_source_id !== FUENTE_ID) return error(404, 'object_not_found', 'Could not find data source.')
    const props = c.properties ?? {}
    if (!Object.values(props).some((v) => 'title' in v)) return error(400, 'validation_error', 'Title is not provided.')
    const id = randomUUID()
    const p = { id, url: `https://www.notion.so/${id.replace(/-/g, '')}`, properties: Object.fromEntries(Object.entries(props).map(([k, v]) => [k, leida(v)])) }
    estado.paginas.push(p)
    return { object: 'page', id, created_time: new Date().toISOString(), in_trash: false, parent: c.parent, url: p.url, properties: p.properties }
  }
  s.extra[`POST /v1/data_sources/${FUENTE_ID}/query`] = (c: { page_size?: number; start_cursor?: string; filter?: { property?: string; [tipo: string]: unknown } }) => {
    const e = revisar()
    if (e) return e
    let lista = estado.paginas
    const f = c.filter
    if (f?.property) {
      const [tipo, cond] = Object.entries(f).find(([k]) => k !== 'property') as [string, { equals?: unknown; contains?: string }]
      lista = lista.filter((p) => {
        const v = p.properties[f.property!]
        if (!v || v.type !== tipo) return false
        const dato = v[tipo] as unknown
        if (tipo === 'rich_text' || tipo === 'title') return (dato as { plain_text: string }[]).map((x) => x.plain_text).join('').includes(String(cond.contains ?? ''))
        if (tipo === 'select') return (dato as { name?: string } | null)?.name === cond.equals
        return dato === cond.equals
      })
    }
    const desde = c.start_cursor ? lista.findIndex((p) => p.id === c.start_cursor) : 0
    const n = c.page_size ?? 100
    const parte = lista.slice(desde, desde + n)
    const sigue = lista[desde + n]
    return { object: 'list', results: parte.map((p) => ({ object: 'page', ...p })), next_cursor: sigue?.id ?? null, has_more: !!sigue, type: 'page_or_data_source' }
  }
  return { env: { NOTION_TOKEN: TOKEN_FALSO, NOTION_BASE_ID: `https://www.notion.so/mi-espacio/Pedidos-${BASE_ID.replace(/-/g, '')}?v=abc123`, NOTION_URL: s.url }, estado }
}
