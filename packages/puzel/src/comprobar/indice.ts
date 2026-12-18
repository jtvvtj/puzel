/** Comprobaciones por tipo de app. */
import type { Sonda } from './arnes'
import { CUENTAS } from './cuentas'
import { TIENDA } from './tienda'

export const SONDAS: Record<string, Record<number, Sonda>> = { tienda: { ...CUENTAS, ...TIENDA } }
