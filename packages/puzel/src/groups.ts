/**
 * Grupos de piezas casi iguales. Hay 724 botones y 165 heros: mostrarlos todos gastaría tokens sin ayudar a decidir.
 * Un grupo junta las piezas de la misma categoría cuyo nombre, sin librería, números ni versiones, coincide
 * («Hero 38», «Hero 9» y «Hero (Dusk)» → «hero»). El modelo ve un representante y «N variantes».
 */
import type { Group, Piece } from './types'

const STOP = new Set(['ui', 'component', 'components', 'block', 'blocks', 'section', 'demo', 'basic', 'default', 'simple', 'variant', 'v', 'new', 'the', 'a', 'de', 'el', 'la', 'con', 'y'])

/** Nombre normalizado: sin acentos, librería, paréntesis, números ni palabras de relleno. */
export function normalizeTitle(title: string, libraryTitle?: string): string {
  let t = title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (libraryTitle) {
    const lib = libraryTitle.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    t = t.split(lib).join(' ')
  }
  t = t
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(8-bit|8bit)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b\d+\b/g, ' ')
    .replace(/\bv\d+\b/g, ' ')
  const words = t.split(/\s+/).filter((w) => w && !STOP.has(w))
  return words.join(' ') || 'otro'
}

export function groupKey(p: Pick<Piece, 'title' | 'categories'>, libraryTitle?: string): string {
  return `${p.categories[0] ?? 'misc'}:${normalizeTitle(p.title, libraryTitle)}`
}

export function buildGroups(pieces: Piece[]): Group[] {
  const by = new Map<string, Piece[]>()
  for (const p of pieces) by.set(p.group, [...(by.get(p.group) ?? []), p])
  return [...by.entries()]
    .map(([key, list]) => {
      list.sort((a, b) => b.quality - a.quality || a.loc - b.loc || a.id.localeCompare(b.id))
      return { key, label: key.split(':')[1]!, category: key.split(':')[0]!, pieces: list.map((p) => p.id) }
    })
    .sort((a, b) => b.pieces.length - a.pieces.length || a.key.localeCompare(b.key))
}
