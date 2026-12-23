/**
 * Las apps de las que no sale nada por el celular: las que pueden leer tu correo, tu Google o tu Notion (o ya lo hicieron), y las que
 * usan una IA de tu computador, donde Puzel promete que lo que se escribe no sale de tu equipo. Se les puede pedir algo,
 * pero de vuelta va solo un aviso fijo que lleva a Puzel. Si no se puede saber, también.
 */
import { leyoCorreo } from '../correo-leido'
import { leerCuaderno } from '../equipo/cuaderno'
import { esLocal } from '../ia-local'
import { cuentasDe } from '../servicios-cuentas'

/** `convs`: las conversaciones de la app; `suya`: la del celular. `modelo`: la IA con que se hizo. */
export function appReservada(raiz: string, app: string, x: { modelo: string; convs: { id: string; modelo: string; local?: true; cuentas?: true }[]; suya?: string }): boolean {
  try {
    if (leyoCorreo(raiz, app) || cuentasDe(raiz).personalesDe(app).length) return true
    if (esLocal(x.modelo) || x.convs.some((c) => c.local || esLocal(c.modelo) || (c.cuentas && c.id === x.suya))) return true
    const dos = leerCuaderno(raiz, app)
    return !!dos && (esLocal(dos.a.modelo) || esLocal(dos.b.modelo))
  } catch {
    return true
  }
}
