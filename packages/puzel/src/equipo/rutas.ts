/**
 * Las rutas de dos IA en equipo, detrás de la misma llave que las demás del taller:
 *   GET  /apps/:id/equipo            { equipo: null } o el cuaderno, con los nombres, el cupo y los textos para mostrar
 *   POST /apps/:id/equipo/empezar    { pedido, a: { agente, modelo }, b: {…}, tope?, delicadasConB?, retomarSola? }
 *                        /aprobar    { tareas? }  la lista que vio la persona, si la cambió
 *                        /pausar     corta a la que trabaja; lo que alcanzó a hacer queda si compila
 *                        /seguir     después de una pausa o una espera (si fue por gasto, es decir que sí a otro tanto)
 *                        /pasar      { a?: 'a' | 'b' }  a la otra IA ahora mismo
 *                        /marcar     { tarea, como: 'aprobada' | 'por_hacer', delicada? }
 *                        /detener    termina el trabajo; lo hecho queda
 * Todas contestan lo mismo que el GET.
 */
import { t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { NoSePuede } from './motor'

export async function rutasEquipo(t: Taller, id: string, que: string, x: Record<string, unknown>): Promise<unknown> {
  t.carpeta(id) // falla si la app no existe
  const m = await t.conEquipo()
  try {
    switch (que) {
      case '': return m.ver(id)
      case 'empezar': return await m.empezar(id, x)
      case 'aprobar': return m.aprobar(id, x)
      case 'pausar': return m.pausar(id)
      case 'seguir': return m.seguir(id)
      case 'pasar': return m.pasar(id, x)
      case 'marcar': return m.marcar(id, x)
      case 'detener': return m.detener(id)
      default: throw new Aviso(tr('taller.aviso.no_existe'))
    }
  } catch (e) {
    throw e instanceof NoSePuede ? new Aviso(e.message) : e
  }
}
