/**
 * Las rutas de «IA en tu computador» (Conectar). Enchufe en servirTaller, después de revisar la llave.
 *
 *   GET  /ia-local              cómo está: servidores, modelos y pruebas (nunca la clave: solo si hay una)
 *   POST /ia-local/activar      {activa}
 *   POST /ia-local/paquetes     {si}                    dejar que baje paquetes de npm
 *   POST /ia-local/direccion    {direccion, clave?}     otro servidor de este computador
 *   POST /ia-local/quitar                               olvida esa dirección y su clave
 *   POST /ia-local/buscar                               mira de nuevo
 *   POST /ia-local/probar       {modelo}                parte y contesta al tiro; el resultado queda en el estado
 *   POST /ia-local/parar                                detiene esa prueba
 *   POST /ia-local/puente       {llave}                 solo el programa de escritorio (la pantalla no llega aquí)
 */
import { t as tr } from '../idioma'
import { Aviso, type Taller } from '../taller'
import { iaLocalDe, NoDisponible } from './index'

export async function rutasIaLocal(t: Taller, que: string, x: Record<string, unknown>): Promise<unknown> {
  const ia = iaLocalDe(t.raiz)
  const hacer: Record<string, () => Promise<unknown> | unknown> = {
    '': () => {},
    activar: () => ia.activar(x.activa === true),
    paquetes: () => ia.permitirPaquetes(x.si === true),
    direccion: () => ia.ponerPropia(x.direccion, x.clave),
    quitar: () => ia.quitarPropia(),
    buscar: () => ia.buscar(),
    // la prueba sigue sola: puede tomar minutos
    probar: () => (t.exigeOpencode(), void ia.probar(String(x.modelo ?? '')).catch(() => {})),
    parar: () => ia.pararPrueba(),
    puente: () => {
      if (!process.env.PUZEL_ESCRITORIO) throw new Aviso(tr('taller.aviso.no_existe'))
      ia.ponerPuente(x.llave)
    },
  }
  if (!Object.hasOwn(hacer, que)) throw new Aviso(tr('taller.aviso.no_existe'))
  try {
    await hacer[que]!()
  } catch (e) {
    throw e instanceof NoDisponible ? new Aviso(e.message) : e
  }
  return { ...ia.estado(), opencode: t.hayOpencode() }
}
