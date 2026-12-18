/** Comprobaciones por tipo de app. */
import type { Sonda } from './arnes'
import { CUENTAS } from './cuentas'
import { GENERALES } from './generales'
import { TIENDA } from './tienda'

export const SONDAS: Record<string, Record<number, Sonda>> = { tienda: { ...GENERALES, ...CUENTAS, ...TIENDA } }
