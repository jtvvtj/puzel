/**
 * Qué puede hacer la IA en el Notion de la persona. Las herramientas las pone Notion y pueden cambiar sin aviso: para
 * leer basta que Notion diga que solo leen; para escribir vale solo esta lista, y lo que no se conoce se rechaza.
 * Quedan fuera las que borran, mueven páginas (cambia quién las ve), restauran versiones, manejan el calendario o le
 * encargan trabajo a otra IA. Lista y comandos: developers.notion.com/guides/mcp/tools-faqs y las páginas «technical
 * reference» de cada grupo, revisadas el 23-dic-2026.
 */
import type { Tool } from '@modelcontextprotocol/sdk/types.js'

const ESCRIBEN = new Set(['create-pages', 'update-page', 'duplicate-page', 'create-comment', 'create-suggested-edit', 'create-database', 'update-data-source', 'create-view', 'update-view'])
/** De «update-page». `replace_content` no: borra todo lo que había. Con `update_content` se ve qué texto cambia por cuál. */
const COMANDOS = new Set(['update_properties', 'update_content'])
/** De «update-data-source». `properties` no: un campo en null borra su columna; `page_layout` reemplaza el diseño entero. */
const DE_TABLA = new Set(['data_source_id', 'statements', 'title', 'name', 'description', 'telemetry'])
const BORRAN = new Set(['allow_deleting_content', 'in_trash', 'archived'])
/** Solo leen por cómo empieza su nombre, si Notion no lo dice. */
const LEE = /^(get|search|fetch|list|query|view)(-|$)/
const HONDO = 30

/** «notion-create-pages» → «create-pages»: el servicio ya va en el prefijo, y el nombre entero tiene tope. */
export const corto = (n: string) => n.replace(/^notion-/, '')
export const soloLeeNotion = (t: Pick<Tool, 'name' | 'annotations'>) => t.annotations?.destructiveHint !== true && (t.annotations?.readOnlyHint ?? LEE.test(corto(t.name)))
/** Las que la IA llega a ver. */
export const permitidaNotion = (t: Pick<Tool, 'name' | 'annotations'>) => soloLeeNotion(t) || ESCRIBEN.has(corto(t.name))

const NO_BORRA = 'Desde Puzel no se borra nada de Notion. Dile a la persona que lo haga ella.'
/** Cambios a las columnas de una tabla: solo agregar y cambiar de nombre. Lo que no se entiende entero no pasa. */
function soloAgrega(x: unknown): boolean {
  if (Array.isArray(x)) return x.length > 0 && x.every(soloAgrega)
  if (typeof x !== 'string' || /[\\`]|--|\/\*/.test(x)) return false
  // los nombres van entre comillas: se sacan para mirar solo las órdenes
  const sin = x.replace(/"(?:[^"]|"")*"|'(?:[^']|'')*'/g, ' x ')
  if (/["']/.test(sin) || /\b(drop|alter|delete|remove|truncate|update|insert|create|set|table)\b/i.test(sin)) return false
  const partes = sin.split(';').map((p) => p.trim()).filter(Boolean)
  return partes.length > 0 && partes.every((p) => /^(add|rename)\s+column\s/i.test(p) && p.match(/\b(add|rename)\b/gi)!.length === 1)
}
/** Por qué no se puede hacer este pedido, o null. Mira todos los valores, también los textos que son un JSON por dentro. */
export function rechazoNotion(t: Pick<Tool, 'name' | 'annotations'>, pedido: Record<string, unknown>): string | null {
  const nombre = corto(t.name)
  if (!permitidaNotion(t)) return 'Puzel no deja usar esa herramienta de Notion. Dile a la persona que lo haga ella.'
  let comandos = 0
  const ver = (x: unknown, hondo: number): string | null => {
    if (hondo > HONDO) return 'Ese pedido tiene demasiados niveles para revisarlo. Hazlo más simple.'
    if (typeof x === 'string') {
      if (!/^\s*[[{"]/.test(x)) return null
      let dentro: unknown
      try {
        dentro = JSON.parse(x)
      } catch {
        return null
      }
      return ver(dentro, hondo + 1)
    }
    if (!x || typeof x !== 'object') return null
    for (const [k, v] of Object.entries(x)) {
      if (!Array.isArray(x)) {
        if (BORRAN.has(k.trim()) && v !== false) return NO_BORRA
        if (k === 'statements' && !soloAgrega(v)) return 'En una tabla de Notion, desde Puzel solo se pueden agregar columnas (ADD COLUMN) o cambiarles el nombre (RENAME COLUMN).'
        if (k === 'command' && nombre === 'update-page') {
          if (v === 'replace_content') return 'Desde Puzel no se reemplaza una página entera: usa «update_content», que muestra qué texto cambia por cuál.'
          if (!COMANDOS.has(v as string)) return `Ese comando no se conoce. En una página se puede: ${[...COMANDOS].join(', ')}.`
          comandos++
        }
      }
      const r = ver(v, hondo + 1)
      if (r) return r
    }
    return null
  }
  const mal = ver(pedido, 0)
  if (mal) return mal
  if (nombre === 'update-page' && !comandos) return `Falta «command». Se puede: ${[...COMANDOS].join(', ')}.`
  if (nombre === 'update-data-source' && !Object.keys(pedido).every((k) => DE_TABLA.has(k))) return `De una tabla de Notion, desde Puzel solo se puede cambiar: ${[...DE_TABLA].join(', ')}.`
  return null
}
