/**
 * Discord de mentira sobre el arnés: un webhook de canal (POST /api/webhooks/{id}/{token}?wait=true devuelve el mensaje
 * creado) y un par de llaves Ed25519 propias para firmar interacciones como lo hace Discord. `estado.limite` imita el 429
 * (cuerpo con retry_after) y `estado.borrado` un webhook que ya no existe (código 10015).
 */
import { generateKeyPairSync, sign } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

const ID = '112233445566778899'
/** Token inventado para las pruebas (no es de ningún webhook). */
export const TOKEN_FALSO = 'token-falso-para-pruebas_0123456789abcdef'

export function montarFalso(s: Servicios) {
  const estado = { limite: false, borrado: false, mensajes: [] as { content?: string; embeds?: unknown[]; username?: string; avatar_url?: string; allowed_mentions?: { parse: string[] }; hilo?: string }[] }
  const llaves = generateKeyPairSync('ed25519')
  const publica = Buffer.from(llaves.publicKey.export({ format: 'jwk' }).x!, 'base64url').toString('hex')
  let siguiente = 1_000_000_000_000_000_000n
  const ruta = `/api/webhooks/${ID}`
  s.extra[`POST ${ruta}`] = (c: Record<string, unknown>, r: string) => {
    if (!r.startsWith(`${ruta}/${TOKEN_FALSO}`)) return { message: 'Invalid Webhook Token', code: 50027 }
    if (estado.borrado) return { message: 'Unknown Webhook', code: 10015 }
    if (estado.limite) return { message: 'You are being rate limited.', retry_after: 1.5, global: false }
    if (!c.content && !(c.embeds as unknown[] | undefined)?.length) return { message: 'Cannot send an empty message', code: 50006 }
    const q = new URLSearchParams(r.split('?')[1] ?? '')
    estado.mensajes.push({ ...(c as object), ...(q.get('thread_id') ? { hilo: q.get('thread_id')! } : {}) })
    if (q.get('wait') !== 'true') return {}
    return { id: String(siguiente++), type: 0, content: c.content ?? '', channel_id: '998877665544332211', webhook_id: ID, embeds: c.embeds ?? [] }
  }
  return {
    env: { DISCORD_WEBHOOK_URL: `${s.url}${ruta}/${TOKEN_FALSO}`, DISCORD_PUBLIC_KEY: publica },
    estado,
    /** Firma una interacción como Discord: Ed25519 sobre marca de tiempo + cuerpo, en hexadecimal. */
    firmar(cuerpo: string, tiempo = String(Math.floor(Date.now() / 1000))) {
      return { 'x-signature-ed25519': sign(null, Buffer.from(tiempo + cuerpo), llaves.privateKey).toString('hex'), 'x-signature-timestamp': tiempo }
    },
  }
}
