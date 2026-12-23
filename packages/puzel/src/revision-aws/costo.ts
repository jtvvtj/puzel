/**
 * Cuánto cuesta más o menos cada forma, antes de partir. Los precios son los del catálogo que OpenCode ya bajó; lo que se lee
 * y se escribe sale de medir corridas de verdad (docs/ciberseguridad.md). Es una guía: lo que manda es el tope.
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { MODELO_VALIDO } from '../ciber/enjambre'
import type { Forma } from './tipos'

export interface Precio { input: number; output: number; cache_read: number }
/** US$ por millón de tokens, o null si no se sabe. */
export function precioDe(modelo: string, env: NodeJS.ProcessEnv = process.env): Precio | null {
  if (!MODELO_VALIDO.test(modelo)) return null
  if (modelo.endsWith('-free')) return { input: 0, output: 0, cache_read: 0 }
  const [servicio, nombre] = modelo.split('/') as [string, string]
  try {
    const c = (JSON.parse(readFileSync(join(env.XDG_CACHE_HOME || join(env.HOME ?? homedir(), '.cache'), 'opencode', 'models.json'), 'utf8')) as Record<string, { models?: Record<string, { cost?: Partial<Precio> }> }>)[servicio]?.models?.[nombre]?.cost
    return c && typeof c.input === 'number' && typeof c.output === 'number' ? { input: c.input, output: c.output, cache_read: c.cache_read ?? c.input } : null
  } catch {
    return null
  }
}

/** Buenas prácticas por pilar en el índice de diciembre de 2026: solo para estimar (al partir se usa el índice del día). */
const PRACTICAS: Record<string, number> = { security: 52, reliability: 63, 'operational-excellence': 28, 'performance-efficiency': 26, 'cost-optimization': 33, sustainability: 14 }
export const TEMAS = Object.keys(PRACTICAS)
const TODAS = 261
/** tandas a la vez en tema y completa */
export const A_LA_VEZ = 3

export interface Estimado { usd: number | null; minutos: number }
export function estimar(forma: Forma, tema: string | undefined, letras: number, p: Precio | null): Estimado {
  const app = Math.min(letras / 3.5, 300_000)
  // [tokens nuevos, tokens releídos de la caché, tokens escritos, minutos] de cada tanda
  const rapida = [55_000 + app, 18 * (55_000 + app), 22_000, 5]
  const tanda = [28_000 + Math.min(app, 40_000), 9 * (28_000 + Math.min(app, 40_000)), 6_000, 2.5]
  const n = forma === 'rapida' ? 1 : Math.ceil((forma === 'tema' ? (PRACTICAS[tema ?? ''] ?? 40) : TODAS) / 4)
  const [nuevos, cache, escritos, minutos] = (forma === 'rapida' ? rapida : tanda) as [number, number, number, number]
  return {
    usd: p && (n * (nuevos * p.input + cache * p.cache_read + escritos * p.output)) / 1e6,
    minutos: Math.ceil(forma === 'rapida' ? minutos : (n * minutos) / A_LA_VEZ),
  }
}
