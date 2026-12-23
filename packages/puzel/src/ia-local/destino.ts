/**
 * A dónde puede ir un pedido a la IA del propio computador, y qué se le puede pedir. Lo usan el motor y el programa de
 * escritorio (el otro lado del puente); el lado de Linux repite la lista en comprobar/puente-ia.mjs.
 */
export interface Destino { host: '127.0.0.1' | '::1'; puerto: number }

/**
 * Solo este computador, por dirección y con puerto. «localhost» se cambia por 127.0.0.1 sin preguntarle a nadie: un
 * nombre se puede apuntar a otra parte. Una expresión exacta y no `new URL`, que entiende demasiadas formas (0x7f.1).
 */
export function destinoLocal(x: unknown): Destino | null {
  const m = /^(?:http:\/\/)?(127\.0\.0\.1|localhost|\[::1\]):([1-9]\d{0,4})(?:\/(?:v1\/?)?)?$/i.exec(String(x ?? '').trim())
  const puerto = Number(m?.[2])
  if (!m || puerto > 65_535) return null
  return { host: m[1] === '[::1]' ? '::1' : '127.0.0.1', puerto }
}
export const direccionDe = (d: Destino) => `${d.host === '::1' ? '[::1]' : d.host}:${d.puerto}`

export const CONVERSAR = '/v1/chat/completions'
/** Lo único que Puzel le pide a un servidor: mirar qué modelos hay y conversar. Nada que baje, cree, borre ni descargue. */
export const RUTAS: readonly string[] = ['GET /v1/models', 'GET /api/v1/models', 'GET /v1/models/capabilities', 'GET /props', 'GET /api/tags', 'GET /api/ps', 'POST /api/show', `POST ${CONVERSAR}`]
export const permitida = (metodo: unknown, ruta: unknown) => RUTAS.includes(`${String(metodo)} ${String(ruta)}`)
