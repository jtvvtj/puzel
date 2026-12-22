/** Del modelo del motor a la entrada de la disposición (puro, sin DOM). */
import type { Entrada, Estilo } from './disposicion'
import { ETIQUETA_PROTOCOLO, franjaDe, pesoTipo, type Arquitectura, type Franja, type Interaccion, type Protocolo } from './modelo'

export const estiloDe = (i: Pick<Interaccion, 'estado' | 'modo'>): Estilo => (i.estado === 'falta' ? 'falta' : i.modo === 'asincrona' ? 'asincrona' : 'sincrona')

/** `etiqueta` traduce los protocolos que son palabras (cola, archivo, interno); los demás son nombres técnicos. */
export function entradaDe(m: Arquitectura, expandidas: readonly Franja[], etiqueta: (p: Protocolo) => string = (p) => ETIQUETA_PROTOCOLO[p]): Entrada {
  return {
    componentes: m.componentes.map((c) => ({ id: c.id, franja: franjaDe(c), peso: pesoTipo(c.tipo), nombre: c.nombre })),
    interacciones: m.interacciones.map((i) => ({ id: i.id, de: i.de, a: i.a, estilo: estiloDe(i), etiqueta: etiqueta(i.protocolo) })),
    expandidas,
  }
}
