/** Lo que encuentra el paso de código limpio. */
export interface Problema {
  /** id de la regla en data/limpio/reglas.json */
  regla: string
  archivo: string
  linea: number
  /** En palabras simples, qué pasa ahí. */
  explicacion: string
  /** Dónde estudiar más (la primera fuente de la regla). */
  enlace: string
}
/** Un problema antes de saber su enlace (lo pone quien junta todo). */
export type Hallazgo = Omit<Problema, 'enlace'>

export type EstadoRegla = 'cumple' | 'falta' | 'sin-medir'
export interface ReglaResultado {
  id: string
  regla: string
  tema: string
  capa: 'medida' | 'lenguaje'
  estado: EstadoRegla
  problemas: number
  /** Por qué no se pudo medir, si no se midió. */
  nota?: string
  enlace: string
}
export interface ResultadoLimpio {
  cuando: string
  /** «X de Y reglas cumplidas»: solo cuentan las que se pudieron medir en esta app. */
  puntaje: { cumple: number; total: number }
  reglas: ReglaResultado[]
  problemas: Problema[]
  /** Archivos revisados y cuántos se dejaron fuera, por motivo en palabras. */
  revisados: number
  fuera: { motivo: string; cuantos: number }[]
  lenguajes: string[]
  /** Avisos para la persona (sin internet, sin Python, una herramienta tardó demasiado). */
  avisos: string[]
  /** Milisegundos de cada parte. */
  tiempos: Record<string, number>
}
