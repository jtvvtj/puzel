/**
 * Genera `src/generated/react-attributes.ts` a partir de los tipos de `@types/react`.
 *
 * Así el conversor sabe, por elemento, qué atributos acepta React (y con qué tipo),
 * y el TSX generado compila en modo estricto. Se ejecuta a mano cuando se actualiza
 * `@types/react`:  `pnpm --filter @puzel/html2jsx gen:attrs`
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '../../..')
const pnpmDir = join(root, 'node_modules/.pnpm')
const typesDir = readdirSync(pnpmDir)
  .filter((d) => d.startsWith('@types+react@'))
  .sort()
  .at(-1)
if (!typesDir) throw new Error('No se encontró @types/react en node_modules/.pnpm')
const dts = readFileSync(join(pnpmDir, typesDir, 'node_modules/@types/react/index.d.ts'), 'utf8')

const BOOL_MARK = '{boolean}'
type Kind = 'string' | 'number' | 'boolean' | 'booleanish' | string[]

interface Iface {
  parents: string[]
  props: Record<string, Kind>
}

const ifaces = new Map<string, Iface>()

/** Extrae el cuerpo de una interfaz equilibrando llaves. */
function bodyAt(start: number): string {
  let depth = 0
  for (let i = start; i < dts.length; i++) {
    const c = dts[i]
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return dts.slice(start + 1, i)
    }
  }
  throw new Error('interfaz sin cerrar')
}

function classify(type: string): Kind | null {
  const t = type.replace(/\s+/g, ' ').trim()
  if (/=>|EventHandler|ReactNode|Ref</.test(t)) return null
  if (/CSSProperties/.test(t)) return 'string'
  const parts = t.split('|').map((p) => p.trim()).filter((p) => p && p !== 'undefined')
  if (parts.length === 1 && parts[0] === 'boolean') return 'boolean'
  if (parts.includes('Booleanish')) return 'booleanish'
  if (parts.length === 1 && parts[0] === 'number') return 'number'
  if (parts.every((p) => /^"[^"]*"$/.test(p))) return parts.map((p) => p.slice(1, -1))
  // Mezcla boolean | "literal" (p. ej. capture): unión con marcador BOOL_MARK
  if (parts.length > 0 && parts.every((p) => /^"[^"]*"$/.test(p) || p === 'boolean'))
    return parts.map((p) => (p === 'boolean' ? BOOL_MARK : p.slice(1, -1)))
  return 'string'
}

const ifaceRe = /interface (\w+)<T>(?: extends ([^{]+))?\s*\{/g
for (const m of dts.matchAll(ifaceRe)) {
  const name = m[1]!
  if (!/(HTMLAttributes|SVGAttributes|AriaAttributes|DOMAttributes)$/.test(name)) continue
  const parents = (m[2] ?? '')
    .split(',')
    .map((p) => p.trim().replace(/<.*$/, ''))
    .filter(Boolean)
  const body = bodyAt(m.index! + m[0].length - 1)
  const props: Record<string, Kind> = {}
  // Une líneas de tipos multilínea: cada propiedad termina en ';'
  const cleaned = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  for (const decl of cleaned.split(';')) {
    const pm = /^\s*("?[\w-]+"?)\?:\s*([\s\S]+)$/.exec(decl)
    if (!pm) continue
    const key = pm[1]!.replace(/"/g, '')
    const kind = classify(pm[2]!)
    if (kind) props[key] = kind
  }
  ifaces.set(name, { parents, props })
}

function resolve(name: string, stopAt: Set<string>): Record<string, Kind> {
  const i = ifaces.get(name)
  if (!i || stopAt.has(name)) return {}
  const out: Record<string, Kind> = {}
  for (const p of i.parents) Object.assign(out, resolve(p, stopAt))
  Object.assign(out, i.props)
  return out
}

const skip = new Set(['AriaAttributes', 'DOMAttributes'])
const htmlGlobal = resolve('HTMLAttributes', skip)
const svgAttrs = resolve('SVGAttributes', skip)

// IntrinsicElements
const ieStart = dts.indexOf('interface IntrinsicElements {')
const ieBody = bodyAt(dts.indexOf('{', ieStart))
const htmlElements: Record<string, Record<string, Kind>> = {}
const htmlTags: string[] = []
const svgTags: string[] = []
for (const line of ieBody.split('\n')) {
  const svg = /^\s*"?([\w-]+)"?: React\.SVG\w*</.exec(line)
  if (svg) {
    svgTags.push(svg[1]!)
    continue
  }
  const m = /^\s*"?([\w-]+)"?: React\.(\w+)<React\.(\w+)</.exec(line)
  if (!m) continue
  const [, tag, wrapper, iface] = m
  if (wrapper !== 'DetailedHTMLProps') continue
  htmlTags.push(tag!)
  if (iface === 'HTMLAttributes') continue
  const all = resolve(iface!, skip)
  const extra: Record<string, Kind> = {}
  for (const [k, v] of Object.entries(all)) {
    if (!(k in htmlGlobal) || JSON.stringify(htmlGlobal[k]) !== JSON.stringify(v)) extra[k] = v
  }
  if (Object.keys(extra).length) htmlElements[tag!] = extra
}

const header = `/* eslint-disable */
// ARCHIVO GENERADO por scripts/gen-react-attributes.ts a partir de ${typesDir.replace(/_.*/, '')}.
// No editar a mano.

/**
 * Tipo de valor que React (tipos TS) espera para un atributo. Un array = unión de literales;
 * si contiene '{boolean}' también acepta \`true\` (atributo sin valor).
 */
export type AttrKind = 'string' | 'number' | 'boolean' | 'booleanish' | readonly string[]
`

const j = (v: unknown) => JSON.stringify(v)
const out =
  header +
  `\n/** Atributos válidos en cualquier elemento HTML (HTMLAttributes). */\nexport const HTML_GLOBAL_ATTRS: Readonly<Record<string, AttrKind>> = ${j(htmlGlobal)}\n` +
  `\n/** Atributos extra por etiqueta HTML. */\nexport const HTML_ELEMENT_ATTRS: Readonly<Record<string, Readonly<Record<string, AttrKind>>>> = ${j(htmlElements)}\n` +
  `\n/** Atributos válidos en cualquier elemento SVG (SVGAttributes). */\nexport const SVG_ATTRS: Readonly<Record<string, AttrKind>> = ${j(svgAttrs)}\n` +
  `\n/** Etiquetas HTML conocidas por JSX.IntrinsicElements. */\nexport const HTML_TAGS: readonly string[] = ${j(htmlTags)}\n` +
  `\n/** Etiquetas SVG conocidas por JSX.IntrinsicElements (con su capitalización canónica). */\nexport const SVG_TAGS: readonly string[] = ${j(svgTags)}\n`

writeFileSync(join(here, '../src/generated/react-attributes.ts'), out)
console.log(
  `OK: ${Object.keys(htmlGlobal).length} globales, ${Object.keys(htmlElements).length} etiquetas con extras, ${Object.keys(svgAttrs).length} SVG, ${htmlTags.length} tags HTML, ${svgTags.length} tags SVG`,
)
