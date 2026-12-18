/** Comprobaciones por tipo de app: las suyas más las que valen para todas. */
import { APRENDIZAJE } from './aprendizaje'
import type { Sonda } from './arnes'
import { ARCHIVOS } from './archivos'
import { CELULAR } from './celular'
import { CHAT } from './chat'
import { CONTABILIDAD } from './contabilidad'
import { CONTENIDO } from './contenido'
import { CUENTAS } from './cuentas'
import { GENERALES } from './generales'
import { IA } from './ia'
import { RESERVAS } from './reservas'
import { SALUD } from './salud'
import { SUSCRIPCIONES } from './suscripciones'
import { TIENDA } from './tienda'

/** Solo las propias de cada tipo. */
export const PROPIAS: Record<string, Record<number, Sonda>> = { tienda: TIENDA, aprendizaje: APRENDIZAJE, reservas: RESERVAS, chat: CHAT, suscripciones: SUSCRIPCIONES, contabilidad: CONTABILIDAD, salud: SALUD, archivos: ARCHIVOS, contenido: CONTENIDO, ia: IA, celular: CELULAR }
export const SONDAS: Record<string, Record<number, Sonda>> = Object.fromEntries(Object.entries(PROPIAS).map(([t, s]) => [t, { ...GENERALES, ...CUENTAS, ...s }]))
