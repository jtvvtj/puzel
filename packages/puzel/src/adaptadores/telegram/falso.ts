/**
 * Bot API de Telegram de mentira sobre el arnés: sendMessage, setWebhook y deleteWebhook con la forma de las respuestas
 * reales ({ ok, result } o { ok: false, error_code, description }). `estado.limite = true` imita el control de envíos
 * (429 con parameters.retry_after). Los mensajes quedan en `estado.mensajes`.
 */
import type { Servicios } from '../../comprobar/arnes'

/** Con la forma del ejemplo de la documentación; no es de ningún bot. */
export const CLAVE_FALSA = '123456:ABC-falsa-para-pruebas'
export const SECRETO_FALSO = 'secreto-de-prueba_123'

export function montarFalso(s: Servicios) {
  const estado = {
    limite: false,
    mensajes: [] as { chat_id: number | string; text: string; parse_mode?: string; disable_notification?: boolean }[],
    webhook: null as null | { url: string; secret_token?: string; allowed_updates?: string[]; drop_pending_updates?: boolean },
  }
  let siguiente = 100
  const raiz = `/bot${CLAVE_FALSA}`
  s.extra[`POST ${raiz}`] = (c: Record<string, unknown>, ruta: string) => {
    const metodo = ruta.slice(raiz.length + 1).split(/[/?]/)[0]?.toLowerCase()
    if (metodo === 'sendmessage') {
      if (estado.limite) return { ok: false, error_code: 429, description: 'Too Many Requests: retry after 7', parameters: { retry_after: 7 } }
      const text = String(c.text ?? '')
      if (!text) return { ok: false, error_code: 400, description: 'Bad Request: message text is empty' }
      if (c.chat_id === undefined || c.chat_id === '') return { ok: false, error_code: 400, description: 'Bad Request: chat not found' }
      estado.mensajes.push(c as (typeof estado.mensajes)[number])
      const id = typeof c.chat_id === 'number' ? c.chat_id : -100999
      return { ok: true, result: { message_id: siguiente++, date: Math.floor(Date.now() / 1000), chat: { id, type: id < 0 ? 'supergroup' : 'private' }, text } }
    }
    if (metodo === 'setwebhook') {
      if (!String(c.url ?? '').startsWith('https://')) return { ok: false, error_code: 400, description: 'Bad Request: bad webhook: An HTTPS URL must be provided for webhook' }
      estado.webhook = c as NonNullable<typeof estado.webhook>
      return { ok: true, result: true, description: 'Webhook was set' }
    }
    if (metodo === 'deletewebhook') {
      estado.webhook = null
      return { ok: true, result: true, description: 'Webhook was deleted' }
    }
    return { ok: false, error_code: 404, description: 'Not Found' }
  }
  return { env: { TELEGRAM_BOT_TOKEN: CLAVE_FALSA, TELEGRAM_CHAT_ID: '-1001234567890', TELEGRAM_WEBHOOK_SECRET: SECRETO_FALSO, TELEGRAM_URL: s.url }, estado, servicio: `bot${CLAVE_FALSA}` }
}
