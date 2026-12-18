/** Los correos se encolan (junto con el cambio que los causa) y salen en segundo plano: si el correo falla, nada más se cae. */
import { z } from 'zod'
import { alTrabajar, encolar } from './cola.ts'
import { config } from './config.ts'
import { llamar } from './externo.ts'
import { registro } from './registro.ts'

/** `clave`: un mismo correo se manda una sola vez (p. ej. `pedido-pagado:12`). */
export const enviarCorreo = (para: string, asunto: string, texto: string, clave?: string) => encolar('correo', { para, asunto, texto }, { clave: clave && `correo:${clave}` })

alTrabajar('correo', async (m: { para: string; asunto: string; texto: string }, id) => {
  if (!config.correoUrl) {
    registro.aviso('correo_sin_configurar', { asunto: m.asunto })
    return
  }
  await llamar(config.correoUrl, z.unknown(), { cuerpo: m, llave: `correo-${id}` })
})
