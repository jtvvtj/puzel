/** Los correos se encolan (junto con el cambio que los causa) y salen en segundo plano: si el correo falla, nada más se cae. */
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { alTrabajar, encolar } from './cola.ts'
import { config } from './config.ts'
import { correr, migrar, uno } from './db.ts'
import { llamar } from './externo.ts'
import { registro } from './registro.ts'

migrar('base_datos', 'CREATE TABLE base_datos (nombre TEXT PRIMARY KEY, valor TEXT NOT NULL);')

// distingue a esta base de otra app (o de una base nueva) que use la misma cuenta de Resend
let propia: string | undefined
function marca() {
  correr("INSERT INTO base_datos (nombre, valor) VALUES ('marca', ?) ON CONFLICT DO NOTHING", randomBytes(8).toString('hex'))
  return (propia ??= uno<{ valor: string }>("SELECT valor FROM base_datos WHERE nombre = 'marca'")!.valor)
}

/** `clave`: un mismo correo se manda una sola vez (p. ej. `pedido-pagado:12`). */
export const enviarCorreo = (para: string, asunto: string, texto: string, clave?: string) => encolar('correo', { para, asunto, texto }, { clave: clave && `correo:${clave}` })

alTrabajar('correo', async (m: { para: string; asunto: string; texto: string }, id) => {
  const resend = process.env.RESEND_API_KEY?.trim()
  if (resend) {
    // la llave evita que un reintento mande el mismo correo dos veces
    await llamar(`${process.env.RESEND_API?.trim() || 'https://api.resend.com'}/emails`, z.object({ id: z.string() }), { cuerpo: { from: process.env.CORREO_DESDE, to: [m.para], subject: m.asunto, text: m.texto }, llave: `${marca()}-correo-${id}`, plazo: 10_000, cabeceras: { authorization: `Bearer ${resend}` } })
    return
  }
  if (!config.correoUrl) {
    registro.aviso('correo_sin_configurar', { asunto: m.asunto })
    return
  }
  await llamar(config.correoUrl, z.unknown(), { cuerpo: m, llave: `correo-${id}` })
})
