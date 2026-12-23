/** Dejar escrito un pedido en la terminal, con la IA que la persona eligió. Nunca se envía solo: lo lee y aprieta Enter. */
import { useMia } from '@/lib/taller'
import { useAjustes } from './ajustes'
import { pe, useEstados } from './conexion'
import type { EstadoT } from './protocolo'
import { useVentanas, vistas } from './ventanas'

/** Claude Code avisa que está listo con su símbolo. OpenCode y Codex no avisan: se espera un poco desde que abren. */
const lista = (e: EstadoT | undefined, desde: number) => !!e && (e.programa === 'claude' ? e.simbolo !== '' && !e.trabajando : e.programa !== '' && Date.now() - desde > 2500)
export async function pedirEnTerminal(texto: string) {
  const { agente } = useAjustes.getState()
  const v = useVentanas.getState()
  const app = useMia.getState().id
  const mias = v.ventanas.flatMap((x) => x.ids)
  // si ya hay una conversación de esta app esperando, se escribe ahí
  const abierta = useEstados.getState().lista.find((e) => mias.includes(e.id) && e.programa === agente && !e.trabajando && (!app || e.carpeta.endsWith(`/${app}`)))
  const id = abierta?.id ?? (await v.abrir(agente))
  if (!id) return
  useVentanas.getState().mostrar(id)
  const desde = Date.now()
  const pon = () => {
    // pegado de una vez: los renglones no se toman como Enter
    pe().enviar({ t: 'escribir', id, d: `\x1b[200~${texto.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, ' ')}\x1b[201~` })
    vistas.get(id)?.term.focus()
  }
  if (abierta) return pon()
  const reloj = setInterval(() => {
    const e = useEstados.getState().lista.find((x) => x.id === id)
    if (lista(e, desde)) (clearInterval(reloj), setTimeout(pon, 250))
    else if (Date.now() - desde > 180_000 || !vistas.has(id)) clearInterval(reloj)
  }, 200)
}
