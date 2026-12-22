/** Lo que se puede elegir al preparar un ataque. Los nombres se buscan en data/idiomas (pantalla-ciber). */

/** Los 8 atacantes, con la clave que entiende el motor en `foco` (packages/puzel/src/ciber/perfiles.ts). */
export const ATACANTES = ['inyeccion', 'cuentas', 'permisos', 'pagos', 'cache', 'copia', 'archivos', 'secretos'] as const

export const MODELOS: { id: string; etiqueta: string }[] = [
  { id: 'opencode-go/hy4-flash', etiqueta: 'pantalla-ciber.preparar.modelo.hy4_go' },
  { id: 'opencode-go/glm-5.3-flash', etiqueta: 'pantalla-ciber.preparar.modelo.glm_go' },
  { id: 'opencode/hy4-flash-free', etiqueta: 'pantalla-ciber.preparar.modelo.hy4_free' },
  { id: 'opencode/muse-ember-1.1-free', etiqueta: 'pantalla-ciber.preparar.modelo.muse_free' },
]

export const AGENTES_OPCIONES: { n: number; etiqueta: string }[] = [
  { n: 8, etiqueta: 'pantalla-ciber.preparar.agentes.ocho' },
  { n: 4, etiqueta: 'pantalla-ciber.preparar.agentes.cuatro' },
  { n: 16, etiqueta: 'pantalla-ciber.preparar.agentes.dieciseis' },
]
export const GASTOS = [2, 5, 10]
export const MINUTOS_OPCIONES: { n: number; etiqueta: string }[] = [
  { n: 30, etiqueta: 'pantalla-ciber.preparar.tiempo.min30' },
  { n: 60, etiqueta: 'pantalla-ciber.preparar.tiempo.h1' },
  { n: 120, etiqueta: 'pantalla-ciber.preparar.tiempo.h2' },
]
