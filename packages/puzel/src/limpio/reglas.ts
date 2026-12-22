/**
 * La guía de código limpio (data/limpio/reglas.json): reglas escritas con palabras propias a partir de libros y guías
 * conocidas, cada una con dónde estudiar más. Tres capas: principios (guía para la IA, no se miden), medidas (cualquier
 * lenguaje, sin IA) y reglas de lenguaje (con el revisor de cada lenguaje).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PUZEL_ROOT } from '../paths'

export type Capa = 'principio' | 'medida' | 'lenguaje'
export interface Fuente { nombre: string; url: string }
export interface ReglaLimpia {
  id: string
  capa: Capa
  tema: string
  regla: string
  explicacion: string
  paraLaIA: string
  limite?: number
  limitePantallas?: number
  lenguajes?: string[]
  herramienta?: string
  fuentes: Fuente[]
}

export const REGLAS_LIMPIO_PATH = join(PUZEL_ROOT, 'data', 'limpio', 'reglas.json')

/** Revisa la forma del archivo: si alguien lo edita mal, mejor fallar con un mensaje claro. */
export function validarReglas(x: unknown): ReglaLimpia[] {
  const lista = (x as { reglas?: unknown })?.reglas
  if (!Array.isArray(lista)) throw new Error('La guía de código limpio no tiene la lista de reglas.')
  const vistos = new Set<string>()
  for (const r of lista as ReglaLimpia[]) {
    const mal = (que: string) => new Error(`La regla «${r?.id ?? '?'}» de código limpio está mal escrita: ${que}.`)
    if (typeof r?.id !== 'string' || !/^[a-z0-9-]+$/.test(r.id)) throw mal('falta el id')
    if (vistos.has(r.id)) throw mal('el id está repetido')
    vistos.add(r.id)
    if (!['principio', 'medida', 'lenguaje'].includes(r.capa)) throw mal('la capa no es principio, medida ni lenguaje')
    for (const k of ['tema', 'regla', 'explicacion', 'paraLaIA'] as const) if (typeof r[k] !== 'string' || !r[k].trim()) throw mal(`falta «${k}»`)
    if (!Array.isArray(r.fuentes) || !r.fuentes.length) throw mal('falta la fuente')
    for (const f of r.fuentes) if (typeof f?.nombre !== 'string' || !/^https:\/\//.test(f?.url ?? '')) throw mal('una fuente no tiene enlace https')
    if (r.limite != null && !(Number.isFinite(r.limite) && r.limite > 0)) throw mal('el límite no es un número')
  }
  return lista as ReglaLimpia[]
}

let cache: ReglaLimpia[] | null = null
export function reglasLimpias(ruta = REGLAS_LIMPIO_PATH): ReglaLimpia[] {
  if (ruta !== REGLAS_LIMPIO_PATH) return validarReglas(JSON.parse(readFileSync(ruta, 'utf8')))
  return (cache ??= validarReglas(JSON.parse(readFileSync(ruta, 'utf8'))))
}
export const reglaLimpia = (id: string, reglas = reglasLimpias()) => {
  const r = reglas.find((x) => x.id === id)
  if (!r) throw new Error(`No existe la regla de código limpio «${id}».`)
  return r
}
