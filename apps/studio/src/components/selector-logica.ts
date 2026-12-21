/**
 * La parte del Selector que no dibuja nada (se prueba sola): agrupar, buscar, moverse con el teclado saltando las
 * opciones apagadas y saltar por la primera letra.
 */
import { normalize } from './book/text'

export interface OpcionBase {
  valor: string
  texto: string
  grupo?: string
  deshabilitada?: boolean
}

/** Con más de estas opciones se muestra un buscador arriba de la lista. */
export const CON_BUSCADOR = 10

/** Quita las que no coinciden con lo escrito (sin importar tildes ni mayúsculas; cada palabra debe estar). */
export function filtrar<T extends OpcionBase>(opciones: T[], q: string): T[] {
  const ps = normalize(q).split(/\s+/).filter(Boolean)
  if (!ps.length) return opciones
  return opciones.filter((o) => {
    const t = normalize(`${o.texto} ${o.grupo ?? ''}`)
    return ps.every((p) => t.includes(p))
  })
}

/** Junta por grupo respetando el orden en que aparece cada grupo; devuelve también la lista plana en ese orden. */
export function agrupar<T extends OpcionBase>(opciones: T[]): { grupos: { titulo?: string; xs: T[] }[]; planas: T[] } {
  const grupos: { titulo?: string; xs: T[] }[] = []
  for (const o of opciones) {
    const g = grupos.find((x) => x.titulo === o.grupo)
    if (g) g.xs.push(o)
    else grupos.push({ titulo: o.grupo, xs: [o] })
  }
  return { grupos, planas: grupos.flatMap((g) => g.xs) }
}

const vale = (o: OpcionBase | undefined) => !!o && !o.deshabilitada

/** La siguiente habilitada desde `desde` en la dirección `paso` (±1); si no hay, se queda donde estaba. */
export function mover(opciones: OpcionBase[], desde: number, paso: number): number {
  const dir = paso < 0 ? -1 : 1
  let i = desde
  for (let k = 0; k < Math.abs(paso); k++) {
    let j = i + dir
    while (j >= 0 && j < opciones.length && !vale(opciones[j])) j += dir
    if (j < 0 || j >= opciones.length) break
    i = j
  }
  return vale(opciones[i]) ? i : primeraHabilitada(opciones, dir > 0 ? 'inicio' : 'fin')
}

export function primeraHabilitada(opciones: OpcionBase[], desde: 'inicio' | 'fin'): number {
  if (desde === 'inicio') return opciones.findIndex(vale)
  for (let i = opciones.length - 1; i >= 0; i--) if (vale(opciones[i])) return i
  return -1
}

/**
 * Escribir letras salta a la opción que empieza así. Con una sola letra busca desde la siguiente (para ir pasando por
 * todas las que empiezan igual); con varias, desde la actual. Devuelve -1 si ninguna coincide.
 */
export function porLetras(opciones: OpcionBase[], activa: number, letras: string): number {
  const t = normalize(letras)
  if (!t) return -1
  const empieza = (o: OpcionBase) => vale(o) && normalize(o.texto).startsWith(t)
  const desde = t.length === 1 ? activa + 1 : activa
  for (let k = 0; k < opciones.length; k++) {
    const i = (desde + k + opciones.length) % opciones.length
    if (empieza(opciones[i]!)) return i
  }
  return -1
}
