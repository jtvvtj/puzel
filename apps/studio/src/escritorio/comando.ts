import { pe } from './conexion'
import { useVentanas } from './ventanas'

/** Deja un comando escrito en una terminal vacía. Nunca lo envía: la persona lo lee y aprieta Enter. */
export async function escribeComando(c: string) {
  const id = await useVentanas.getState().abrir('vacia')
  if (id) setTimeout(() => pe().enviar({ t: 'escribir', id, d: c.replace(/[\x00-\x1f\x7f]/g, ' ') }), 600)
}
