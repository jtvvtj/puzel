/**
 * Correos con Resend (https://resend.com/docs). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: la clave nunca debe llegar al navegador.
 *
 *   import { enviarCorreo } from './conexiones/resend.ts'
 *   await enviarCorreo({ para: 'cliente@correo.cl', asunto: 'Tu pedido', texto: 'Gracias por tu compra', llave: 'pedido-12' })
 *
 * Claves en .env: RESEND_API_KEY (obligatoria) y CORREO_DESDE (quién manda, con un dominio que verificaste en Resend).
 * Sin dominio verificado, Resend solo deja mandar desde onboarding@resend.dev y solo a tu propio correo.
 * Plan gratis (revisado 2026-12-21): 3.000 correos al mes y 100 al día.
 */

export interface Correo {
  para: string | string[]
  asunto: string
  texto?: string
  html?: string
  responderA?: string
  /** Misma llave = mismo correo: si se reintenta, no sale dos veces (cabecera Idempotency-Key). */
  llave?: string
}

const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
/** Para probar con un servidor de mentira se acepta RESEND_URL, pero solo en este computador. */
function base(env: Record<string, string | undefined>) {
  const u = env.RESEND_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return u
  return 'https://api.resend.com'
}

export async function enviarCorreo(c: Correo, env: Record<string, string | undefined> = process.env): Promise<{ id: string }> {
  const clave = env.RESEND_API_KEY?.trim()
  if (!clave) throw new Error('Resend: falta RESEND_API_KEY en .env (se saca en resend.com, API Keys).')
  const para = (Array.isArray(c.para) ? c.para : [c.para]).map((x) => x.trim())
  if (!para.length || para.length > 50 || !para.every((x) => CORREO.test(x))) throw new Error('Resend: revisa los destinatarios (entre 1 y 50 correos válidos).')
  if (!c.asunto?.trim()) throw new Error('Resend: el correo necesita asunto.')
  if (!c.texto && !c.html) throw new Error('Resend: el correo necesita texto o html.')
  const r = await fetch(`${base(env)}/emails`, {
    method: 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json', ...(c.llave ? { 'idempotency-key': c.llave.slice(0, 256) } : {}) },
    body: JSON.stringify({ from: env.CORREO_DESDE?.trim() || 'onboarding@resend.dev', to: para, subject: c.asunto.slice(0, 998), ...(c.texto ? { text: c.texto } : {}), ...(c.html ? { html: c.html } : {}), ...(c.responderA ? { reply_to: c.responderA } : {}) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { id?: string; message?: string } | null
  if (r.status === 429) throw new Error('Resend: llegaste al límite de envíos (en el plan gratis, 100 al día). Prueba más tarde.')
  if (!r.ok || !j?.id) throw new Error(`Resend no mandó el correo (${r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return { id: j.id }
}
