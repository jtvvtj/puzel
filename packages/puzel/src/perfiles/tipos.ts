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

/** Las secciones de reglas: las de todo software, las de terminal y una por cada tipo de software que se reconoce. */
export type IdSeccion = 'universal' | 'terminal' | TipoSoftware
/** Tipos de software que se reconocen (además de «programa de terminal» y «app web»). */
export type TipoSoftware = 'agentes' | 'bibliotecas' | 'empresa' | 'electronica' | 'juegos' | 'inversa'
export const TITULOS: Record<IdSeccion, string> = {
  universal: 'Reglas para todo software',
  terminal: 'Programa de terminal',
  agentes: 'Agente de IA',
  bibliotecas: 'Biblioteca para otros programas',
  empresa: 'Sistema de empresa',
  electronica: 'Electrónica',
  juegos: 'Juego',
  inversa: 'Ingeniería inversa',
}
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
  /** Agentes de IA: cómo se le da una tarea. null o sin dar: no se sabe (las reglas que lo necesitan quedan sin medir). */
  agente?: TareaAgente | null
}

/**
 * Cómo se le da una tarea a un agente. En el texto de los comandos, «{tarea}» se cambia por la tarea; la tarea también
 * le llega por la entrada estándar. La IA de mentira queda en OPENAI_BASE_URL, ANTHROPIC_BASE_URL y OLLAMA_HOST.
 */
export type TareaAgente =
  | { modo: 'comando'; cmd: string[] }
  | {
      modo: 'http'
      /** Cómo se enciende el servidor del agente. */
      encender: string[]
      puerto: number
      /** Ruta a la que se manda la tarea (POST, JSON). */
      ruta: string
      /** Nombre del campo del JSON que lleva la tarea. */
      campo: string
    }

export interface Perfil {
  lenguajes: string[]
  /** Archivos que dicen de qué paquetes depende (package.json, go.mod, Cargo.toml…). */
  manifiestos: string[]
  terminal: boolean
  /** Por qué se cree que es (o no) un programa de terminal. */
  motivo: string
  web: boolean
  /** Qué tipos de software parece (agentes, bibliotecas…), con el motivo de cada uno. */
  tipos: TipoSoftware[]
  motivos?: Partial<Record<TipoSoftware, string>>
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
