/**
 * «Revisar con las reglas de AWS»: lo que guarda el motor y ve la pantalla. La pantalla
 * (apps/studio/src/escritorio/arquitectura/revision-aws.ts) duplica estos tipos: no se importan entre paquetes.
 */
export type Forma = 'rapida' | 'tema' | 'completa'
export type Gravedad = 'critica' | 'alta' | 'media' | 'baja'
export type Cuando = 'primero' | 'planificar' | 'esperar'
export type EstadoPractica = 'cumple' | 'a_medias' | 'falta' | 'no_aplica' | 'no_se_sabe'
/** Por qué quedó a medias (o por qué no partió). */
export type Motivo = 'gasto' | 'tiempo' | 'detenida' | 'cerrado' | 'incompleta' | 'ia' | 'indice'

export interface PlanRevision {
  id: string
  creado: string
  forma: Forma
  /** con `tema`: uno de los seis pilares, con el id que sale del índice de AWS ('security') */
  tema?: string
  modelo: string
  gastoUsd: number
  minutos: number
}

/** Algo que hay que mirar. Todo es texto: nada se interpreta. */
export interface Punto {
  id: string
  gravedad: Gravedad
  cuando: Cuando
  titulo: string
  que: string
  porque: string
  arreglo: string
  /** las buenas prácticas de AWS que lo respaldan; el enlace lo arma Puzel con el índice oficial, nunca la IA */
  practicas: { id: string; titulo: string; url: string }[]
  /** archivos que existen en la app; el extracto lo saca Puzel, con las claves tapadas */
  lugares: { archivo: string; linea: number; extracto: string }[]
  /** la app trae un texto que intenta darle órdenes a quien revisa */
  ordenes?: true
}

/** Una pregunta (rápida) o una buena práctica (tema y completa) de AWS, con lo que se vio. */
export interface Practica {
  id: string
  titulo: string
  url: string
  /** nombre del pilar, tal como lo publica AWS (en inglés) */
  pilar: string
  estado: EstadoPractica
  nota: string
}

export interface Revision {
  version: 1
  plan: PlanRevision
  estado: 'preparando' | 'corriendo' | 'termino' | 'parcial' | 'fallo'
  motivo?: Motivo
  /** qué dijo el programa de la IA al fallar, limpio de claves */
  detalle?: string
  minutos: number
  gastoUsd: number
  /** false: el modelo no informó el gasto y se estima por minuto */
  gastoReal: boolean
  puntos: Punto[]
  practicas: Practica[]
  /** cuántas entran en la forma elegida; `paginas`: páginas de AWS que la IA abrió de verdad (lo ve Puzel, no lo dice ella) */
  alcance: { total: number; paginas: number }
  /** lo que escribió la IA y no pasó la revisión de Puzel */
  descartados: number
  /** lo que miró: huella de los archivos, cuántos eran y si alguno quedó fuera */
  app: { huella: string; archivos: number; cortado: boolean }
  /** versión de la guía (commit de aws/agent-toolkit-for-aws) */
  guia: string
  cuando: string
}
