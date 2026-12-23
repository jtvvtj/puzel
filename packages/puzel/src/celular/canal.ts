/**
 * Escribirle a Puzel desde el celular. Lo que se puede hacer está en mesa.ts y no sabe por dónde llega el mensaje; el
 * canal (telegram.ts) comprueba quién escribe y lleva y trae. Para sumar otro canal basta con cumplir `Canal`.
 */
export interface Boton { texto: string; /** lo único que viaja de vuelta: un número al azar, sin datos */ ficha: string }
export interface Carta {
  /** texto plano: nunca se arma formato con lo que escribió otro */
  texto: string
  /** el tramo que se muestra como código (posición y largo en `texto`) */
  codigo?: { desde: number; largo: number }
  botones?: Boton[][]
}
export interface Canal {
  /** cuántas letras caben en un mensaje */
  largo: number
  /** Deja el mensaje en la fila. Devuelve su número, o null si no llegó (se cortó el canal). */
  mandar(c: Carta): Promise<number | null>
  /** Cambia un mensaje ya enviado; sin `botones`, los quita. */
  cambiar(id: number, c: Carta): Promise<void>
  archivo(nombre: string, texto: string): void
  /** la hora de verdad: el reloj del computador puede quedar atrasado después de suspenderlo */
  ahora(): number
}
/** Lo que se recuerda entre una vez y otra. */
export interface Memoria {
  /** la app elegida y la conversación del celular en cada una */
  app?: string
  convs?: Record<string, string>
  /** la app en que trabajaba: si Puzel se cierra a la mitad, al volver se avisa */
  enCurso?: string
}
/** Lo último que se pidió desde el celular, para avisarlo en la pantalla. */
export interface Pedido { n: number; que: 'mensaje' | 'detener' | 'deshacer' | 'archivo'; app: string; nombre: string; conv: string; texto: string }
