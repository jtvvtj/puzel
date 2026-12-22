/**
 * La lógica de «Mis reglas» que no dibuja nada: cómo se ve cada regla, cuántas hay de cada una y qué falla entra al árbol
 * de Revisar. Lo que manda: «cumple» solo si Puzel lo comprobó con una prueba aprobada y la app no cambió desde entonces.
 */
import type { MiRegla, MisReglas, ResultadoMiRegla } from './mis-reglas-tipos'

export type ReglaConResultado = MiRegla & { resultado: ResultadoMiRegla }

export type EstadoVisto =
  | 'apagada'
  /** solo la sigue la IA: Puzel no la comprueba */
  | 'ia'
  /** para comprobar, pero sin prueba: la revisa una persona */
  | 'sinPrueba'
  /** hay una propuesta que la persona todavía no aprobó */
  | 'porAprobar'
  /** carpeta tuya: su prueba usa la app encendida y ahí no se puede */
  | 'noEnCarpeta'
  | 'comprobando'
  | 'sinComprobar'
  /** la app cambió desde la última vez */
  | 'vieja'
  | 'cumple'
  | 'falla'
  | 'persona'

/** ¿Tiene una prueba que Puzel puede correr aquí? */
export const comprobable = (r: MiRegla, deCarpeta: boolean) =>
  r.activa && r.modo === 'comprueba' && !!r.prueba?.aprobada && (!deCarpeta || r.prueba.que.forma === 'texto')

export function estadoVisto(r: ReglaConResultado, deCarpeta: boolean, comprobando = false): EstadoVisto {
  if (!r.activa) return 'apagada'
  if (r.modo === 'ia') return 'ia'
  if (!r.prueba) return 'sinPrueba'
  if (!r.prueba.aprobada) return 'porAprobar'
  if (!comprobable(r, deCarpeta)) return 'noEnCarpeta'
  if (comprobando) return 'comprobando'
  if (!r.resultado.cuando) return 'sinComprobar'
  if (r.resultado.vieja) return 'vieja'
  return r.resultado.estado
}

/** Los números de arriba. Cada regla cuenta una sola vez; las apagadas, aparte. */
export function cuentas(reglas: ReglaConResultado[], deCarpeta: boolean) {
  const c = { total: reglas.length, cumplen: 0, fallan: 0, persona: 0, ia: 0, pendientes: 0, apagadas: 0 }
  for (const r of reglas) {
    const e = estadoVisto(r, deCarpeta)
    if (e === 'apagada') c.apagadas++
    else if (e === 'ia') c.ia++
    else if (e === 'cumple') c.cumplen++
    else if (e === 'falla') c.fallan++
    else if (e === 'porAprobar' || e === 'sinComprobar' || e === 'vieja') c.pendientes++
    else c.persona++
  }
  return c
}

/** Las que no se cumplen (también si el resultado es viejo: siguen por ver hasta comprobarlas de nuevo). */
export const queFallan = (d: MisReglas | null | undefined, deCarpeta: boolean) => (d?.reglas ?? []).filter((r) => comprobable(r, deCarpeta) && !!r.resultado.cuando && r.resultado.estado === 'falla')

/** «3 de 5» para el árbol: de las que Puzel debe comprobar, cuántas cumplen de verdad hoy. null: ninguna es para comprobar. */
export function avanceMias(d: MisReglas | null | undefined, deCarpeta: boolean) {
  const xs = (d?.reglas ?? []).filter((r) => r.activa && r.modo === 'comprueba')
  return xs.length ? { cumple: xs.filter((r) => estadoVisto(r, deCarpeta) === 'cumple').length, total: xs.length } : null
}

const conPunto = (s: string) => (!s || /[.!?。！？…]$/.test(s) ? s : `${s}.`)

/** Lo que se le deja escrito a la IA (nunca se envía solo). Las comillas de adentro cambian, para que se vea dónde termina la regla. */
export const pedidoDe = (r: ReglaConResultado) => `Arregla esto en mi app: no cumple una regla mía, «${r.texto.trim().replace(/«/g, '“').replace(/»/g, '”')}». ${conPunto(r.resultado.detalle.trim())} Que no cambie nada más.`.replace(/ {2,}/g, ' ')

export type AlcancePedido = 'app' | 'tipo' | 'siempre'
export const alcanceDe = (r: Pick<MiRegla, 'alcance'>): AlcancePedido => (r.alcance === 'siempre' ? 'siempre' : 'tipo' in r.alcance ? 'tipo' : 'app')

export interface Borrador { texto: string; modo: MiRegla['modo']; alcance: AlcancePedido }

/** Solo lo que cambió, como lo espera /editar. null: nada cambió. */
export function cambiosDe(r: MiRegla, b: Borrador): Partial<Borrador> | null {
  const c: Partial<Borrador> = {}
  if (b.texto.trim() !== r.texto) c.texto = b.texto.trim()
  if (b.modo !== r.modo) c.modo = b.modo
  if (b.alcance !== alcanceDe(r)) c.alcance = b.alcance
  return Object.keys(c).length ? c : null
}
/** ¿Lo escrito deja sin valor la prueba que ya tenía? */
export const pierdePrueba = (r: MiRegla, b: Pick<Borrador, 'texto'>) => !!r.prueba && b.texto.trim() !== r.texto
