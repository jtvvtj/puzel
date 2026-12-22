/**
 * Los datos de «Mis reglas», iguales a packages/puzel/src/mis-reglas/tipos.ts (están duplicados a propósito: la pantalla
 * no importa del motor). Si cambia uno, cambia el otro. Las rutas y su contrato están explicados allá.
 */
/** ia: la IA la sigue al crear y cambiar. comprueba: además Puzel la prueba. */
export type ModoRegla = 'ia' | 'comprueba'

export type Alcance = { app: string } | { tipo: string } | 'siempre'

/** Un dato de forma fija, nunca código. Las rutas son siempre de la propia app: empiezan con una sola «/», sin «..». */
export type FormaPrueba =
  /** búsqueda literal (nunca una expresión regular) en el código de la app */
  | { forma: 'texto'; busca: string; debe: 'aparecer' | 'no_aparecer' }
  | { forma: 'pedido'; metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; ruta: string; sesion: 'sin' | 'persona' | 'admin'; cuerpo?: Record<string, unknown>; espera: { estados: number[]; contiene?: string; noContiene?: string } }
  | { forma: 'pantalla'; ruta: string; sesion: 'sin' | 'persona' | 'admin'; seVe?: string; noSeVe?: string }

export interface Prueba {
  que: FormaPrueba
  /** la prueba dicha en palabras simples, armada por Puzel desde `que` (nunca escrita por la IA) */
  enPalabras: string
  /** huella de `que` + el texto de la regla: si el texto cambia, la prueba deja de valer */
  huella: string
  aprobada: boolean
}

export interface MiRegla {
  id: string
  texto: string
  modo: ModoRegla
  alcance: Alcance
  activa: boolean
  creada: string
  prueba?: Prueba
}

/** persona: sin prueba, sin aprobar o no se pudo correr. Nunca se muestra como cumplida. */
export type EstadoMiRegla = 'cumple' | 'falla' | 'persona'

export interface ResultadoMiRegla {
  estado: EstadoMiRegla
  detalle: string
  /** «ruta:línea» de cada lugar del código donde está el problema, si lo hay */
  lugares?: string[]
  /** ISO; null: nunca se comprobó */
  cuando: string | null
  /** la app cambió desde la última comprobación: el resultado ya no dice cómo está ahora */
  vieja?: boolean
}

export interface MisReglas {
  app: string
  tipo: string
  /** las que valen para esta app (también las apagadas), con su resultado en esta app */
  reglas: (MiRegla & { resultado: ResultadoMiRegla })[]
  resumen: { cumple: number; falla: number; persona: number; apagadas: number }
  comprobando: boolean
}
