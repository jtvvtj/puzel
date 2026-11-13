import { parseDocument } from 'htmlparser2'
import type { ChildNode } from 'domhandler'

/** Utilidades de Tailwind sin guion (o cuyo nombre completo es fijo). */
const TW_KEYWORDS = new Set(
  (
    'flex inline-flex grid inline-grid block inline-block inline hidden contents table table-row table-cell ' +
    'table-caption table-column table-header-group table-row-group table-footer-group flow-root list-item ' +
    'static fixed absolute relative sticky visible invisible collapse isolate isolation-auto ' +
    'uppercase lowercase capitalize normal-case italic not-italic underline overline line-through no-underline ' +
    'truncate antialiased subpixel-antialiased sr-only not-sr-only container grow shrink grow-0 shrink-0 ' +
    'border rounded shadow outline ring blur transition transform filter backdrop-filter resize ' +
    'ordinal slashed-zero lining-nums oldstyle-nums proportional-nums tabular-nums diagonal-fractions ' +
    'stacked-fractions normal-nums break-words break-all break-normal break-keep grayscale invert sepia ' +
    'appearance-none pointer-events-none pointer-events-auto select-none select-text select-all select-auto ' +
    'group peer prose dark clearfix float-left float-right float-none clear-both ' +
    'whitespace-nowrap whitespace-normal whitespace-pre whitespace-pre-line whitespace-pre-wrap ' +
    'overflow-hidden overflow-auto overflow-scroll overflow-visible underline-offset-auto ' +
    'mx-auto my-auto m-auto ml-auto mr-auto mt-auto mb-auto peer-checked group-hover'
  ).split(/\s+/),
)

/** Prefijos de utilidades Tailwind (seguidos de `-valor`). */
const TW_PREFIXES = (
  'p px py pt pr pb pl ps pe m mx my mt mr mb ml ms me w h min-w max-w min-h max-h size inset inset-x inset-y ' +
  'top right bottom left start end z order col col-span col-start col-end row row-span row-start row-end ' +
  'grid-cols grid-rows grid-flow auto-cols auto-rows gap gap-x gap-y space-x space-y divide divide-x divide-y ' +
  'flex basis grow shrink justify justify-items justify-self items content self place-content place-items place-self ' +
  'text font leading tracking line-clamp list decoration underline-offset indent align whitespace break hyphens ' +
  'bg from via to fill stroke border border-x border-y border-t border-r border-b border-l border-s border-e ' +
  'rounded rounded-t rounded-r rounded-b rounded-l rounded-s rounded-e rounded-tl rounded-tr rounded-bl rounded-br ' +
  'rounded-ss rounded-se rounded-es rounded-ee outline outline-offset ring ring-offset ring-inset shadow inset-shadow ' +
  'inset-ring drop-shadow opacity mix-blend bg-blend blur brightness contrast grayscale hue-rotate invert saturate ' +
  'sepia backdrop transition duration ease delay animate scale scale-x scale-y rotate translate translate-x translate-y ' +
  'skew skew-x skew-y origin transform cursor caret accent pointer-events resize scroll scroll-m scroll-p snap touch ' +
  'select will-change overflow overflow-x overflow-y overscroll object aspect columns float clear box display ' +
  'table caption border-spacing border-collapse sr content-visibility perspective backface field-sizing ' +
  'peer group supports has not forced-colors container shadow-color text-shadow mask placeholder'
).split(/\s+/)

const TW_PREFIX_RE = new RegExp(
  `^(?:${[...TW_PREFIXES]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[-]/g, '\\-'))
    .join('|')})-(.+)$`,
)

const TW_COLORS =
  'slate gray zinc neutral stone red orange amber yellow lime green emerald teal cyan sky blue indigo violet ' +
  'purple fuchsia pink rose black white transparent current inherit mauve olive mist taupe'

/** Fragmentos válidos dentro del valor de una utilidad (separados por guion). */
const TW_VALUE_TOKENS = new Set(
  (
    TW_COLORS +
    ' auto full screen px none min max fit svh dvh lvh vh vw lh dvw svw lvw center left right top bottom start end ' +
    'between around evenly stretch baseline normal col row wrap nowrap reverse dense x y xs sm md lg xl base ' +
    'thin extralight light medium semibold bold extrabold sans serif mono solid dashed dotted double hidden ' +
    'clip ellipsis disc decimal inside outside pointer default wait text move not allowed grab grabbing help all ' +
    'colors opacity shadow transform linear in out spin ping pulse bounce cover contain fill scale down square video ' +
    'tight snug relaxed loose wide wider widest tighter inset gradient to r l t b tr tl br bl radial conic ' +
    'blur saturate brightness contrast grayscale sepia invert hue rotate balance pretty pre line break words keep ' +
    'initial first last odd even visible scroll smooth mandatory proximity manipulation pan pinch zoom mixed ' +
    'multiply overlay darken lighten difference exclusion saturation color luminosity dodge burn soft hard ' +
    'prose lowercase uppercase capitalize underline through offset span flow cols rows content items self ' +
    'origin sticky static fixed absolute relative size safe isolate round space no repeat local ' +
    'border box decoration slice clone ltr rtl middle sub super avoid page column wavy'
  ).split(/\s+/),
)

function isTwValue(value: string): boolean {
  if (/^\[.+\]$|^\(.+\)$/.test(value)) return true
  // valor con sufijo arbitrario: translate-x-[3px] ya cubierto por el prefijo más largo; aquí x-[3px]
  const arb = /^(.*?)-?(\[.+\]|\(.+\))$/.exec(value)
  if (arb && arb[1]) return isTwValue(arb[1])
  return value.split('-').every(
    (t) =>
      TW_VALUE_TOKENS.has(t) ||
      /^\d+(\.\d+)?$/.test(t) ||
      /^\d+\/\d+$/.test(t) ||
      /^\d?xl$/.test(t) ||
      /^\d+xl$/.test(t),
  )
}

/** Separa variantes (`md:hover:bg-red-500`) respetando corchetes; devuelve la utilidad base. */
function baseUtility(cls: string): string {
  let depth = 0
  let last = 0
  for (let i = 0; i < cls.length; i++) {
    const c = cls[i]
    if (c === '[' || c === '(') depth++
    else if (c === ']' || c === ')') depth--
    else if (c === ':' && depth === 0) last = i + 1
  }
  let base = cls.slice(last)
  base = base.replace(/^!/, '').replace(/!$/, '').replace(/^-/, '')
  // modificador de opacidad/line-height: bg-black/50, text-sm/6
  base = base.replace(/\/(\d+|\[[^\]]+\]|\([^)]+\))$/, '')
  return base
}

/** ¿Parece una clase de Tailwind (v3/v4)? Heurístico. */
export function isTailwindClass(cls: string): boolean {
  if (!cls) return false
  const hasVariant = /^[^[(]*:/.test(cls) || /\]:/.test(cls)
  const base = baseUtility(cls)
  if (!base) return false
  if (/^\[[a-z-]+:.+\]$/.test(base)) return true // propiedad arbitraria [mask-type:luminance]
  if (TW_KEYWORDS.has(base)) return true
  const m = TW_PREFIX_RE.exec(base)
  if (m && isTwValue(m[1]!)) return true
  // variante + algo con forma de utilidad (p. ej. group-hover:visible)
  return hasVariant && /^[a-z][a-z0-9-]*(-\[.+\])?$/.test(base) && TW_KEYWORDS.has(base.split('-')[0] ?? '')
}

export interface TailwindAnalysis {
  /** todas las clases (únicas, en orden de aparición) */
  classes: string[]
  tailwind: string[]
  other: string[]
  /** proporción de clases Tailwind (0..1) */
  ratio: number
  hasStyleTag: boolean
  hasInlineStyle: boolean
  /** ¿se puede renderizar con Tailwind solamente (runtime react)? */
  isPure: boolean
}

function walk(nodes: ChildNode[], visit: (n: ChildNode) => void): void {
  for (const n of nodes) {
    visit(n)
    if ('children' in n) walk(n.children as ChildNode[], visit)
  }
}

/** Todas las clases usadas en el HTML (únicas, en orden). */
export function extractClasses(html: string): string[] {
  const doc = parseDocument(html, { lowerCaseAttributeNames: true })
  const seen = new Set<string>()
  walk(doc.children, (n) => {
    if (n.type === 'tag' || n.type === 'script' || n.type === 'style') {
      const cls = (n as { attribs: Record<string, string> }).attribs.class
      if (cls) for (const c of cls.split(/\s+/)) if (c) seen.add(c)
    }
  })
  return [...seen]
}

/** Clases que parecen de Tailwind. */
export function extractTailwindClasses(html: string): string[] {
  return extractClasses(html).filter(isTailwindClass)
}

/**
 * Analiza si un snippet usa (solo) Tailwind.
 * @param css CSS externo que acompaña al HTML (como en Uiverse); si tiene reglas, no es puro.
 * @param threshold proporción mínima de clases Tailwind (por defecto 0.9)
 */
export function analyzeTailwind(html: string, css = '', threshold = 0.9): TailwindAnalysis {
  const classes = extractClasses(html)
  const tailwind = classes.filter(isTailwindClass)
  const other = classes.filter((c) => !isTailwindClass(c))
  const doc = parseDocument(html)
  let hasStyleTag = false
  let hasInlineStyle = false
  walk(doc.children, (n) => {
    if (n.type === 'style') hasStyleTag = true
    if (n.type === 'tag' && (n as { attribs: Record<string, string> }).attribs.style) hasInlineStyle = true
  })
  const ratio = classes.length ? tailwind.length / classes.length : 0
  const hasCss = css.replace(/\/\*[\s\S]*?\*\//g, '').trim().length > 0
  const isPure = classes.length > 0 && !hasStyleTag && !hasCss && ratio >= threshold
  return { classes, tailwind, other, ratio, hasStyleTag, hasInlineStyle, isPure }
}

/** ¿El snippet es Tailwind puro (sin CSS propio)? */
export function isPureTailwind(html: string, css = ''): boolean {
  return analyzeTailwind(html, css).isPure
}

/** Runtime sugerido para el registry: `react` (Tailwind) o `html-css` (CSS propio aislado). */
export function suggestRuntime(html: string, css = ''): 'react' | 'html-css' {
  return isPureTailwind(html, css) ? 'react' : 'html-css'
}
