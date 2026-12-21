/** Lo que encuentran las reglas para cualquier software (docs/reglas/universales.md y terminal.md). */
export type EstadoPerfil = 'cumple' | 'falta' | 'sin-medir'

export interface ReglaPerfil {
  /** UNI-01, TER-08… (el número de docs/reglas) */
  id: string
  /** La regla, corta y en simple. */
  regla: string
  /** Por qué importa, en una frase. */
  porque: string
  estado: EstadoPerfil
  /** Qué se vio (o por qué no se pudo medir). Nunca lleva claves ni valores de .env. */
  detalle: string
  /** Lugares concretos (archivo y renglón), si hay. */
  donde?: string[]
  /** Dónde leer más (la norma o la guía que la respalda). */
  enlace: string
}

export type IdSeccion = 'universal' | 'terminal'
export interface SeccionPerfil {
  id: IdSeccion
  titulo: string
  reglas: ReglaPerfil[]
  /** Solo cuentan las que se pudieron medir. */
  puntaje: { cumple: number; total: number }
}

/** Un comando, sin shell: el programa y sus argumentos. `red` dice si necesita internet (solo para instalar). */
export interface Paso {
  cmd: string[]
  red?: boolean
}

/** Cómo se instala, compila, prueba y enciende una app. Se guarda fuera de su carpeta. */
export interface FichaArranque {
  lenguaje: string
  instalar: Paso[]
  compilar: Paso[]
  probar: Paso[]
  /** Cómo se enciende (apps web, servidores). Solo informativo por ahora. */
  encender: Paso[]
  /** Programas de terminal: cómo se llama al programa ya compilado. */
  programa: string[] | null
  /** En qué dirección queda (apps web), si se supo. */
  puerto: number | null
  /** De qué archivos se dedujo. */
  desde: string[]
  /** La persona la revisó y dijo que está bien. */
  confirmada: boolean
  notas: string[]
}

export interface Perfil {
  lenguajes: string[]
  /** Archivos que dicen de qué paquetes depende (package.json, go.mod, Cargo.toml…). */
  manifiestos: string[]
  terminal: boolean
  /** Por qué se cree que es (o no) un programa de terminal. */
  motivo: string
  web: boolean
}

export interface ResultadoPerfil {
  cuando: string
  perfil: Perfil
  arranque: FichaArranque
  secciones: SeccionPerfil[]
  avisos: string[]
  /** Segundos de cada parte. */
  tiempos: Record<string, number>
}
