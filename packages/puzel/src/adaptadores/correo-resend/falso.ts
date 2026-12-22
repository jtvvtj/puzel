/** Resend de mentira sobre el arnés: guarda cada correo en `s.correos` y responde como la API real. */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 're_falsa_para_pruebas'

export function montarFalso(s: Servicios) {
  const vistas = new Map<string, string>()
  s.extra['POST /emails'] = (c: { from?: string; to?: string[]; subject?: string; text?: string; html?: string }) => {
    const h = s.llamadas.at(-1)?.h ?? {}
    if (h.authorization !== `Bearer ${CLAVE_FALSA}`) return { statusCode: 401, message: 'API key is invalid' }
    const llave = String(h['idempotency-key'] ?? '')
    if (llave && vistas.has(llave)) return { id: vistas.get(llave) }
    const id = randomBytes(8).toString('hex')
    if (llave) vistas.set(llave, id)
    for (const para of c.to ?? []) s.correos.push({ para, asunto: String(c.subject ?? ''), texto: String(c.text ?? c.html ?? '') })
    return { id }
  }
  return { env: { RESEND_API_KEY: CLAVE_FALSA, CORREO_DESDE: 'Tienda <hola@prueba.cl>', RESEND_URL: s.url } }
}
