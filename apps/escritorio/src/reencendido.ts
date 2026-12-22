/**
 * Cuándo encender de nuevo un motor que ya estaba andando y se cortó. Solo decide y lleva los relojes: cómo se enciende
 * y qué se muestra lo pone principal.ts. Sin dependencias: se prueba solo.
 */
/** Cuánto se espera antes de cada intento. Son también los intentos que hay. */
export const ESPERAS: readonly number[] = [2_000, 5_000, 15_000]
/** Un intento se olvida pasado este tiempo: un motor que se corta de vez en cuando siempre vuelve; uno que no para de caerse, no. */
export const PLAZO = 10 * 60_000

/** El próximo intento, según cuándo fueron los anteriores; null si ya no quedan. */
export function proximo(hechos: readonly number[], ahora: number): { intento: number; espera: number } | null {
  const n = hechos.filter((t) => ahora - t < PLAZO).length
  return n < ESPERAS.length ? { intento: n + 1, espera: ESPERAS[n]! } : null
}

export interface Reloj {
  ahora: () => number
  /** Hace algo después de un rato. Devuelve cómo cancelarlo. */
  luego: (f: () => void, ms: number) => () => void
}
const DE_VERDAD: Reloj = {
  ahora: Date.now,
  luego: (f, ms) => {
    const t = setTimeout(f, ms)
    return () => clearTimeout(t)
  },
}
export interface Acciones {
  /** Se cortó y se va a encender: para contárselo a la persona. */
  avisa: (intento: number, total: number) => void
  /** Enciende. false: no se pudo, y vale la pena insistir. */
  enciende: () => Promise<boolean>
  /** Ya no quedan intentos. */
  agotado: () => void
}
export class Reencendido {
  private hechos: number[] = []
  private quita: (() => void) | null = null
  /** cambia con cada corte o cancelación: lo que conteste un intento viejo ya no cuenta */
  private turno = 0
  private cerrado = false
  constructor(private hace: Acciones, private reloj: Reloj = DE_VERDAD) {}
  /** Hay una espera corriendo. */
  get esperando() {
    return this.quita !== null
  }
  /** El motor se cortó sin que nadie lo pidiera (o un intento no resultó). */
  corte() {
    // con uno ya en espera no se suma otro: nunca hay dos encendidos a la vez
    if (this.cerrado || this.quita) return
    const mio = ++this.turno
    const p = proximo(this.hechos, this.reloj.ahora())
    if (!p) return this.hace.agotado()
    this.quita = this.reloj.luego(() => {
      this.quita = null
      const ya = this.reloj.ahora()
      this.hechos = [...this.hechos.filter((t) => ya - t < PLAZO), ya]
      void this.hace.enciende().catch(() => false).then((bien) => !bien && mio === this.turno && this.corte())
    }, p.espera)
    this.hace.avisa(p.intento, ESPERAS.length)
  }
  /** La persona lo enciende a mano, o se reinicia a propósito: se deja lo pendiente. */
  cancela() {
    this.turno++
    this.quita?.()
    this.quita = null
  }
  /** Se cierra Puzel: no se enciende nada más. */
  cierra() {
    this.cerrado = true
    this.cancela()
  }
}
