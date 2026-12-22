/**
 * Dos protecciones para que repetir no duplique:
 * - `unaVez`: la misma solicitud (cabecera Idempotency-Key) se hace una vez y las demás reciben la misma respuesta.
 * - `recibirAviso`: avisos de otros servicios (pagos…) con firma verificada, guardados una sola vez y trabajados en cola.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { alTrabajar, cada, encolar } from './cola.ts'
import { correr, migrar, transaccion, uno } from './db.ts'
import { ErrorApp, conflicto } from './errores.ts'

migrar(
  'base_idempotencia',
  `CREATE TABLE base_llaves (llave TEXT NOT NULL, de TEXT NOT NULL, huella TEXT NOT NULL, estado INTEGER, respuesta TEXT, creada INTEGER NOT NULL, PRIMARY KEY (llave, de));
   CREATE TABLE base_avisos (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, recibido INTEGER NOT NULL);`,
)
const sha = (t: string) => createHash('sha256').update(t).digest('hex')

/** `de`: quién pide (cuenta o visitante), para que nadie lea la respuesta de otra persona. */
export async function unaVez<T extends object>(c: Context, de: string, cuerpo: unknown, f: () => Promise<{ estado: ContentfulStatusCode; json: T }>) {
  const llave = c.req.header('idempotency-key')
  if (!llave) {
    const r = await f()
    return c.json(r.json, r.estado)
  }
  if (llave.length > 200) throw new ErrorApp(400, 'llave_invalida', 'La llave es demasiado larga.')
  const huella = sha(`${c.req.method} ${c.req.path} ${JSON.stringify(cuerpo)}`)
  if (!correr('INSERT INTO base_llaves (llave, de, huella, creada) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', llave, de, huella, Date.now()).cambios) {
    const antes = uno<{ huella: string; estado: number | null; respuesta: string }>('SELECT huella, estado, respuesta FROM base_llaves WHERE llave = ? AND de = ?', llave, de)!
    if (antes.huella !== huella) throw new ErrorApp(422, 'llave_reutilizada', 'Esa llave ya se usó con otros datos.')
    if (antes.estado === null) throw conflicto('en_curso', 'Ya estamos procesando esta solicitud.')
    return c.json(JSON.parse(antes.respuesta), antes.estado as ContentfulStatusCode)
  }
  try {
    const r = await f()
    correr('UPDATE base_llaves SET estado = ?, respuesta = ? WHERE llave = ? AND de = ?', r.estado, JSON.stringify(r.json), llave, de)
    return c.json(r.json, r.estado)
  } catch (e) {
    correr('DELETE FROM base_llaves WHERE llave = ? AND de = ?', llave, de) // no se hizo: se puede intentar de nuevo
    throw e
  }
}

/** Verifica la firma (HMAC-SHA256 del cuerpo tal como llegó), guarda el aviso una vez y responde enseguida. */
let recibirDe: ((c: Context) => Promise<Response>) | undefined
/** Un servicio real con su propia firma (mercadopago.ts) recibe los avisos en vez del formato de prueba. */
export const recibirCon = (f: (c: Context) => Promise<Response>) => void (recibirDe = f)
/** Guarda el aviso una sola vez y lo pone en la cola. */
export function guardarAviso(a: { id: string; tipo: string; [dato: string]: unknown }) {
  transaccion(() => {
    if (correr('INSERT INTO base_avisos VALUES (?, ?, ?) ON CONFLICT DO NOTHING', a.id, a.tipo, Date.now()).cambios) encolar('aviso', a, { clave: `aviso:${a.id}` })
  })
}
export async function recibirAviso(c: Context, o: { secreto: string; firma: string | undefined }): Promise<Response> {
  if (recibirDe) return recibirDe(c)
  const crudo = await c.req.text()
  const buena = createHmac('sha256', o.secreto).update(crudo).digest()
  const llego = Buffer.from(o.firma ?? '', 'hex')
  if (!o.secreto || llego.length !== buena.length || !timingSafeEqual(llego, buena)) throw new ErrorApp(401, 'firma_invalida', 'Firma inválida.')
  let a: { id?: unknown; tipo?: unknown }
  try {
    a = JSON.parse(crudo)
  } catch {
    throw new ErrorApp(400, 'cuerpo_invalido', 'Aviso ilegible.')
  }
  if (typeof a.id !== 'string' || typeof a.tipo !== 'string') throw new ErrorApp(400, 'datos_invalidos', 'Aviso incompleto.')
  guardarAviso(a as { id: string; tipo: string })
  return c.json({ recibido: true })
}
/** Qué hacer con cada aviso nuevo. Ojo: pueden llegar desordenados (compara su fecha con la del último aplicado). */
export const alLlegarAviso = <T>(f: (aviso: T) => Promise<void> | void) => alTrabajar('aviso', f)

export const limpiarLlaves = () => cada(3600, 'limpiar_llaves', () => void correr('DELETE FROM base_llaves WHERE creada < ?', Date.now() - 86_400_000))
