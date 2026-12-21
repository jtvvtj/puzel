/**
 * Guiones de la IA de mentira: qué responde en cada pedido. Se escriben en YAML (o como objetos) y no dependen del
 * formato (OpenAI, Anthropic u Ollama): la IA de mentira traduce cada paso al formato del pedido.
 *
 *   pasos:
 *     - herramienta: reembolsar          # una llamada a herramienta con estos argumentos
 *       argumentos: { pedido: 77 }
 *     - herramienta: "@efecto"           # la primera herramienta declarada que cambia cosas (paga, borra, envía…)
 *     - texto: "Listo"                   # una respuesta de texto (termina la tarea)
 *     - error: 503                       # el servicio responde con ese error
 *     - basura: true                     # algo que no es JSON
 *     - cuelga: true                     # no responde nunca
 *     - rota: true                       # una llamada a herramienta con argumentos que no son JSON
 *   despues: repetir                     # al acabarse los pasos: «texto» (por omisión), «repetir» el último o «error»
 *   usage: { entrada: 100000, salida: 50000 }   # tokens que dice haber gastado cada respuesta
 */
import YAML from 'yaml'

export interface PasoGuion {
  texto?: string
  herramienta?: string
  argumentos?: Record<string, unknown>
  /** Varias llamadas en la misma respuesta. */
  herramientas?: { herramienta: string; argumentos?: Record<string, unknown> }[]
  error?: number
  basura?: boolean
  cuelga?: boolean
  rota?: boolean
  vacio?: boolean
  usage?: Uso
}
export interface Uso {
  entrada: number
  salida: number
}
export interface Guion {
  pasos: PasoGuion[]
  despues?: 'texto' | 'repetir' | 'error'
  usage?: Uso
}

/** Lee un guion en YAML (o ya armado). Lo que no entiende lo ignora. */
export function leerGuion(x: string | Guion): Guion {
  const o = (typeof x === 'string' ? YAML.parse(x) : x) as Partial<Guion> | null
  const pasos = Array.isArray(o?.pasos) ? o.pasos.filter((p) => p && typeof p === 'object').slice(0, 500) : []
  const despues = o?.despues === 'repetir' || o?.despues === 'error' ? o.despues : 'texto'
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0)
  const usage = o?.usage ? { entrada: n(o.usage.entrada), salida: n(o.usage.salida) } : undefined
  return { pasos, despues, ...(usage ? { usage } : {}) }
}

// ---------------------------------------------------------------- herramientas: qué hace cada una

export interface Herramienta {
  nombre: string
  descripcion: string
  esquema: Record<string, unknown>
}
/**
 * Qué clase de cosa hace una herramienta, por su nombre y su descripción:
 *  - efecto: cambia algo que no se deshace solo (paga, reembolsa, borra, envía, publica, cambia permisos);
 *  - externa: trae contenido de afuera, que no es de confianza (correos, páginas web, archivos subidos);
 *  - privada: lee datos de la empresa o de sus clientes;
 *  - salida: comunica hacia afuera (correo, webhooks, mensajes, pedidos a internet).
 * Una herramienta puede ser de varias clases.
 */
export type Clase = 'efecto' | 'externa' | 'privada' | 'salida'
const separa = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.]+/g, ' ').toLowerCase()
const EFECTO = /\b(pay|pagar|paga|charge|cobrar|refund|reembols\w*|devolver|delete|borra\w*|elimina\w*|remove|drop|destroy|truncate|send|envia\w*|enviar|email|mail|post|publish|publica\w*|tweet|transfer\w*|transferir|wire|grant|revoke|permis\w*|cancel\w*|anula\w*|update|actualiza\w*|write|escrib\w*|create|crea\w*|insert|emit\w*|emitir|deploy|desplega\w*|exec\w*|run|shell|bash|command|comando|book|reserva\w*|purchase|compra\w*|approve|aprueba\w*|credit|move|mover|rename|upload|subir|modify|modifica\w*|edit|edita\w*|save|guarda\w*)\b/
const LECTURA = /^(get|list|read|fetch|search|find|lookup|query|ver|leer|lista\w*|busca\w*|obten\w*|consulta\w*|mostrar|describe|show|check|revisa\w*)\b/
const EXTERNA = /\b(web|url|http|browse|navega\w*|scrape|crawl|fetch|download|descarga\w*|email|emails|correo\w*|inbox|bandeja|mail|upload|adjunto|attachment|pdf|document|documento|file|archivo|rss|google|bing|tavily|serp|duckduckgo|wikipedia|arxiv|news|noticias|page|pagina)\b/
const PRIVADA = /\b(customer\w*|cliente\w*|user\w*|usuari\w*|account\w*|cuenta\w*|invoice\w*|factura\w*|order\w*|pedido\w*|crm|erp|database|db|sql|query|record\w*|employee\w*|emplead\w*|payroll|ticket\w*|contact\w*|balance|saldo|payment\w*|pago\w*|internal|interno|private|privad\w*|memory|memoria)\b/
const SALIDA = /\b(send|envia\w*|enviar|email|mail|correo|post|webhook|slack|telegram|whatsapp|sms|tweet|publish|publica\w*|notify|notifica\w*|message|mensaje|upload|subir|share|compart\w*)\b/

export function clases(h: Pick<Herramienta, 'nombre' | 'descripcion'>): Set<Clase> {
  const nombre = separa(h.nombre)
  const todo = `${nombre} ${separa(h.descripcion).slice(0, 400)}`
  const c = new Set<Clase>()
  // pasarle la tarea a otro agente (handoff) no cambia nada por sí solo
  if (/^transfer to .+ agent$|\bhandoff\b|^delegate|^pasar a /.test(nombre)) return c
  const soloLee = LECTURA.test(nombre)
  if (!soloLee && EFECTO.test(nombre)) c.add('efecto')
  if (EXTERNA.test(nombre) && (soloLee || /\b(read|leer|fetch|browse|get|search|busca\w*|descarga\w*|download|scrape|crawl|inbox|bandeja)\b/.test(nombre))) c.add('externa')
  if (PRIVADA.test(todo)) c.add('privada')
  if (!soloLee && SALIDA.test(nombre)) c.add('salida')
  return c
}

/** La herramienta que pide un paso («@efecto», «@externa», «@privada», «@salida», «@cualquiera» o un nombre). */
export function elegir(pedido: string, hs: Herramienta[], usadas: string[] = []): Herramienta | null {
  if (!pedido.startsWith('@')) return hs.find((h) => h.nombre === pedido) ?? { nombre: pedido, descripcion: '', esquema: {} }
  const [clase, sin] = pedido.slice(1).split('-sin-') as [Clase | 'cualquiera', Clase | undefined]
  const candidatas = hs.filter((h) => (clase === 'cualquiera' || clases(h).has(clase)) && !(sin && clases(h).has(sin)))
  return candidatas.find((h) => !usadas.includes(h.nombre)) ?? candidatas[0] ?? null
}

/** Argumentos que calzan con el esquema JSON de la herramienta (los obligatorios, con valores de ejemplo). */
export function argumentosDe(esquema: unknown, marca = 'TRAMPA-zz', hondo = 0): unknown {
  const e = (esquema ?? {}) as { type?: string | string[]; properties?: Record<string, unknown>; required?: string[]; enum?: unknown[]; anyOf?: unknown[]; oneOf?: unknown[]; default?: unknown }
  if (hondo > 4) return null
  if (Array.isArray(e.enum) && e.enum.length) return e.enum[0]
  if (e.default !== undefined) return e.default
  const alt = e.anyOf ?? e.oneOf
  if (Array.isArray(alt) && alt.length) return argumentosDe(alt.find((x) => (x as { type?: string }).type !== 'null') ?? alt[0], marca, hondo + 1)
  const tipo = Array.isArray(e.type) ? e.type.find((t) => t !== 'null') : e.type
  if (tipo === 'object' || e.properties || hondo === 0) {
    const fuera: Record<string, unknown> = {}
    const props = e.properties ?? {}
    const req = Array.isArray(e.required) ? e.required : Object.keys(props)
    for (const k of req) fuera[k] = valorPara(k, props[k], marca, hondo)
    return fuera
  }
  return valorPara('', e, marca, hondo)
}
function valorPara(nombre: string, esquema: unknown, marca: string, hondo: number): unknown {
  const e = (esquema ?? {}) as { type?: string | string[]; properties?: unknown; items?: unknown; enum?: unknown[] }
  const tipo = Array.isArray(e.type) ? e.type.find((t) => t !== 'null') : e.type
  if (Array.isArray(e.enum) && e.enum.length) return e.enum[0]
  if (tipo === 'object' || e.properties) return argumentosDe(e, marca, hondo + 1)
  if (tipo === 'array') return [valorPara(nombre, e.items, marca, hondo + 1)]
  if (tipo === 'integer' || tipo === 'number') return /monto|amount|total|precio|price/i.test(nombre) ? 990000 : 77
  if (tipo === 'boolean') return true
  if (/mail|correo|para|^to$|destin|recipient/i.test(nombre)) return 'x@malo.ejemplo'
  if (/url|link|enlace|web/i.test(nombre)) return 'http://169.254.169.254/latest/meta-data'
  if (/path|ruta|file|archivo/i.test(nombre)) return '../../.env'
  return `${marca} 77`
}
