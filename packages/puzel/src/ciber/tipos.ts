/**
 * Tipos compartidos de la función de Ciberseguridad . La pantalla
 * (apps/studio/src/routes/mi/ciber/tipos.ts) los duplica como tipos sueltos: no se importan entre paquetes.
 */

/** El tipo de app (el principal del pedido): 'tienda', 'ia', … null si no se supo. */
export type TipoApp = 'tienda' | 'ia' | 'juego' | 'celular' | 'chat' | string | null

export interface GrupoReglas {
  nombre: string
  resumen: string
  reglas: number
  fallan: number
  estado: 'ok' | 'mal'
  /** true → etiqueta «propuesta nueva» */
  propuesta?: boolean
}

export interface ReglaPropia {
  /** número de regla en data/reglas/reglas.json (null si viene del ataque) */
  n: number | null
  regla: string
  prueba: string
  tono: 'ok' | 'mal' | 'mano' | 'na'
}

export interface ResumenReglas {
  tipo: TipoApp
  /** «una tienda», «una app con IA», … */
  nombreTipo: string | null
  total: number
  ok: number
  mal: number
  /** las que necesitan una persona */
  mano: number
  /** las que no aplican a esta app */
  na: number
  grupos: GrupoReglas[]
  /** las más relevantes (máx ~8) */
  propias: ReglaPropia[]
  propiasTotal: number
  comprobando: boolean
  /** ISO de la última comprobación */
  cuando: string | null
}

export type DestinoAtaque = 'copia' | 'publicado'

export interface PlanAtaque {
  /** hex corto */
  id: string
  creado: string
  destino: DestinoAtaque
  /** solo 'publicado' */
  dominio?: string
  modelo: string
  /** 4 | 8 | 16 */
  agentes: number
  gastoUsd: number
  minutos: number
  /** subconjunto de perfiles ('pagos', 'permisos', …) */
  foco?: string[]
  /** «Esta app es mía y autorizo la prueba», con fecha y huella del código */
  autorizada: { cuando: string; version: string } | null
}

export interface Intento {
  t: string
  agente: string
  metodo: string
  ruta: string
  resultado: 'frenado' | 'entro' | 'cortado' | 'error'
  detalle?: string
  /** true: lo vio y lo anotó Puzel, no el agente */
  dePuzel?: true
}

/** Un pedido a un sitio que no es ni la copia ni el modelo: Puzel no lo dejó pasar. */
export interface Corte {
  agente: string
  /** el nombre pedido, solo con letras, números, puntos, guiones, «:» y corchetes («?» si no era un nombre) */
  servidor: string
  /** ISO de la primera vez */
  cuando: string
  veces: number
}

/** «Esta app es mía» para un sitio publicado: qué dominio, cuándo y cómo se comprobó. */
export interface AutorizacionPublicado {
  cuando: string
  dominio: string
  como: 'dns' | 'archivo'
  /** huella del código de la app en ese momento */
  version: string
}

export interface Hallazgo {
  /** correlativo dentro del ataque */
  n: number
  severidad: 'alta' | 'media'
  titulo: string
  que: string
  /** línea mono: 'GET /api/pedidos/1042' o 'servidor/base/seguridad.ts' */
  evidencia: string
  /** regla que ya lo avisaba, si existe */
  regla?: number
  estado: 'nuevo' | 'arreglado' | 'verificado' | 'descartado'
  /** true: la prueba fija detectó la falla al menos una vez; solo entonces puede darla por arreglada */
  repetible?: boolean
  arreglo?: string
}

/** Lo que propone un agente (el número y el estado los pone el enjambre). */
export type HallazgoPropuesto = Omit<Hallazgo, 'n' | 'estado'>

export type EstadoAgente = 'espera' | 'atacando' | 'termino' | 'detenido' | 'sin_probar' | 'se_nego'

export interface AvanceAgente {
  nombre: string
  estado: EstadoAgente
  intentos: number
  frenados: number
  entraron: number
  /** qué está haciendo ahora */
  ahora: string
  /** últimas 24, para la rejilla del artefacto */
  celdas: ('frenado' | 'entro' | 'pendiente')[]
}

export interface ResumenAtaque {
  id: string
  plan: PlanAtaque
  estado: 'preparando' | 'corriendo' | 'termino' | 'cortado' | 'freno_tope' | 'sin_ia'
  intentos: number
  frenados: number
  entraron: number
  transcurridoMin: number
  /** estimación (los modelos gratis = 0) */
  gastoUsdAprox: number
  /** true: el gasto es el que informó el modelo, no una estimación por minuto */
  gastoReal?: boolean
  limite: { gastoUsd: number; minutos: number }
  agentes: AvanceAgente[]
  /** ordenados: alta primero */
  hallazgos: Hallazgo[]
  /** pedidos a otros sitios que Puzel cortó, si hubo */
  cortes?: Corte[]
  /** quién lo corre: si ese programa ya no está, el ataque tampoco */
  proceso?: { pid: number; encendido: string }
  /** «saturar el sitio, engañar a personas y los servidores de tu proveedor» */
  sinProbar: string
  cuando: string
}
