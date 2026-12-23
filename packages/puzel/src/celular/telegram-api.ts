/**
 * La Bot API de Telegram, lo justo y sin librerías. Fuente: https://core.telegram.org/bots/api (Bot API 10.5), leída el
 * 2026-12-23. La clave del bot va en la dirección web, así que ningún error de aquí lleva la dirección, la causa ni lo
 * que respondió el servidor: solo el tipo de falla.
 */
export type TipoFalla = 'clave' | 'otro' | 'espera' | 'bloqueado' | 'pedido' | 'red' | 'corte'
export class FallaTelegram extends Error {
  constructor(readonly tipo: TipoFalla, /** segundos que pide esperar (retry_after) */ readonly segundos = 0) {
    super(`telegram: ${tipo}`)
  }
}
export const TELEGRAM = 'https://api.telegram.org'
/** «110201543:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw»: con otra forma no se arma ninguna dirección. */
export const pareceClave = (x: string) => /^\d{5,15}:[A-Za-z0-9_-]{30,64}$/.test(x)

export class ApiTelegram {
  /** cuánto se adelanta la hora de Telegram a la de este computador (ms) */
  desfase = 0
  constructor(private readonly clave: string, private readonly base = TELEGRAM) {
    if (!pareceClave(clave)) throw new FallaTelegram('clave')
  }
  async pedir<T>(metodo: string, cuerpo: object | FormData = {}, o: { espera?: number; corte?: AbortSignal } = {}): Promise<T> {
    const forma = cuerpo instanceof FormData
    let r: Response
    let j: any
    try {
      r = await fetch(`${this.base}/bot${this.clave}/${metodo}`, {
        method: 'POST',
        redirect: 'error',
        ...(forma ? { body: cuerpo } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }),
        signal: AbortSignal.any([AbortSignal.timeout(o.espera ?? 20_000), ...(o.corte ? [o.corte] : [])]),
      })
      j = await r.json()
    } catch {
      // a propósito sin la causa: puede traer la dirección, y con ella la clave
      throw new FallaTelegram(o.corte?.aborted ? 'corte' : 'red')
    }
    const hora = Date.parse(r.headers.get('date') ?? '')
    // la cabecera viene en segundos: una diferencia chica es redondeo
    if (hora) this.desfase = Math.abs(hora - Date.now()) > 3000 ? hora - Date.now() : 0
    if (j?.ok === true) return j.result as T
    const s = Number(j?.error_code) || r.status
    if (s === 401 || s === 404) throw new FallaTelegram('clave')
    if (s === 409) throw new FallaTelegram('otro')
    if (s === 429) throw new FallaTelegram('espera', Math.min(3600, Math.max(1, Number(j?.parameters?.retry_after) || 5)))
    if (s === 403) throw new FallaTelegram('bloqueado')
    throw new FallaTelegram(s === 400 || s === 413 ? 'pedido' : 'red')
  }
}
