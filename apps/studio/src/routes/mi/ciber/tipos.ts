/**
 * Tipos del contrato «Ciberseguridad» (§1 de CONTRATO.md), copiados a mano: la UI no importa nada de packages/puzel,
 * y el motor no importa nada de aquí. Si cambia el contrato, se cambia en los dos lados igual.
 */

export type TipoApp = 'tienda' | 'ia' | 'juego' | 'celular' | 'chat' | string | null

export interface GrupoReglas {
  /** «Cuentas y sesiones», «Entradas e inyección», … */
  nombre: string
  /** una línea que describe el grupo */
  resumen: string
  /** cuántas reglas tiene */
  reglas: number
  /** cuántas fallan (0 = «sin fallas») */
  fallan: number
  estado: 'ok' | 'mal'
  /** true → etiqueta «propuesta nueva» en azul */
  propuesta?: boolean
}

export interface ReglaPropia {
  /** número de regla en data/reglas/reglas.json (null si viene del ataque) */
  n: number | null
  regla: string
  /** «Prueba: …» */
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
  /** «necesitan una persona» */
  mano: number
  /** «no aplican» */
  na: number
  grupos: GrupoReglas[]
  /** máx ~8, las más relevantes */
  propias: ReglaPropia[]
  /** «Aquí se ven 6 de las N» */
  propiasTotal: number
  /** true mientras corren las sondas */
  comprobando: boolean
  /** ISO de la última comprobación */
  cuando: string | null
}

export type DestinoAtaque = 'copia' | 'publicado'

export interface PlanAtaque {
  /** hex corto */
  id: string
  /** ISO */
  creado: string
  destino: DestinoAtaque
  /** solo 'publicado' */
  dominio?: string
  /** p. ej. 'opencode-go/hy4-flash' */
  modelo: string
  /** 4 | 8 | 16 */
  agentes: number
  /** tope */
  gastoUsd: number
  /** tope */
  minutos: number
  /** subconjunto de perfiles */
  foco?: string[]
  /** «Esta app es mía y autorizo la prueba» */
  autorizada: { cuando: string; version: string } | null
}

export interface Intento {
  /** ISO */
  t: string
  /** 'Inyección' | 'Cuentas' | … */
  agente: string
  /** 'GET' | 'POST' | … */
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
  /** el nombre pedido («?» si no era un nombre, «…» si son varios más) */
  servidor: string
  /** ISO de la primera vez */
  cuando: string
  veces: number
}

export interface Hallazgo {
  /** correlativo dentro del ataque */
  n: number
  severidad: 'alta' | 'media'
  /** «Se puede ver el pedido de otra persona» */
  titulo: string
  /** explicación sin palabras técnicas */
  que: string
  /** línea mono: 'GET /api/pedidos/1042' o 'servidor/base/seguridad.ts' */
  evidencia: string
  /** regla que ya lo avisaba (si existe) */
  regla?: number
  /** 'descartado': la persona dijo que no es una falla */
  estado: 'nuevo' | 'arreglado' | 'verificado' | 'descartado'
  /** false: no se pudo repetir solo, lo tiene que confirmar una persona */
  repetible?: boolean
  /** «Sacar a la persona de las respuestas que se guardan en caché» */
  arreglo?: string
}

export type EstadoAgente = 'espera' | 'atacando' | 'termino' | 'detenido' | 'sin_probar' | 'se_nego'

export interface AvanceAgente {
  /** 'Inyección' | 'Cuentas' | 'Permisos' | 'Pagos' | 'Caché' | 'Copia masiva' | 'Archivos y red' | 'Secretos y cifrado' */
  nombre: string
  estado: EstadoAgente
  intentos: number
  frenados: number
  entraron: number
  /** qué está haciendo ahora («Reusando una sesión ya cerrada») */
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
  /** estimación (los gratis = 0) */
  gastoUsdAprox: number
  /** true: es lo cobrado de verdad; si no, una estimación */
  gastoReal?: boolean
  limite: { gastoUsd: number; minutos: number }
  agentes: AvanceAgente[]
  /** ordenados: alta primero */
  hallazgos: Hallazgo[]
  /** pedidos a otros sitios que Puzel cortó, si hubo */
  cortes?: Corte[]
  /** «saturar el sitio, engañar a personas y los servidores de tu proveedor» */
  sinProbar: string
  /** ISO de última actualización */
  cuando: string
}

/** Lo que responde GET /apps/:id/ciber/informe. */
export interface Informe {
  hallazgos: Hallazgo[]
  resistio: { nombre: string; entraron: number; intentos: number }[]
  /** ISO: es de un ataque anterior, porque el último no alcanzó a dejar informe */
  anterior?: string
  /** pedidos a otros sitios que Puzel cortó, si hubo */
  cortes?: Corte[]
  sinProbar: string
}
