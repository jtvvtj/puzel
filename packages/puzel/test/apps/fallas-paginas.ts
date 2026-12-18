/** Fallas de las páginas propias de cada tipo de app (necesitan el proyecto completo: ver completa.ts). */
import type { Cambio } from './fallas-tienda'

const PAG = 'src/page.tsx'
export const FALLAS_PAGINAS: Record<string, Record<number, Cambio[]>> = {
  chat: { 155: [[PAG, 'falla: true', 'falla: false'], [PAG, '<span>Enviando…</span>', '<span />']] },
  suscripciones: { 104: [[PAG, 'if (ok === "si") void api', 'void api']] },
}
