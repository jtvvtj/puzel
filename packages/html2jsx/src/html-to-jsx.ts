import { parseDocument } from 'htmlparser2'
import type { ChildNode, Element } from 'domhandler'
import {
  BOOL_MARK,
  HTML_BOOLEAN_ATTRS,
  URL_ATTRS,
  canonicalSvgTag,
  isDangerousUrl,
  isKnownHtmlTag,
  lookupAttribute,
} from './attributes'
import { parseStyleAttribute, styleToObjectLiteral } from './style'
import {
  escapeComment,
  escapeJsxText,
  isIdentifier,
  jsString,
  jsxAttrString,
  objectKey,
  templateLiteral,
  toComponentName,
} from './utils'

/* ────────────────────────────── Tipos públicos ────────────────────────────── */

/** Convierte un texto del HTML en una prop `string` editable. */
export interface TextPropBinding {
  kind?: 'text'
  /** nombre de la prop (identificador JS) */
  name: string
  /** texto a sustituir; si se omite se usa el "texto principal" detectado */
  match?: string
  /** valor por defecto (por defecto: el texto encontrado) */
  default?: string
  /** etiqueta legible para el editor de props */
  label?: string
  /** sustituir todas las apariciones de `match` (por defecto solo la primera) */
  all?: boolean
}

/** Convierte el valor de un atributo (placeholder, href, alt...) en prop `string`. */
export interface AttributePropBinding {
  kind: 'attribute'
  name: string
  /** atributo HTML original (p. ej. "placeholder") */
  attribute: string
  /** restringe a una etiqueta concreta */
  tag?: string
  /** valor actual a buscar; si se omite se toma el primer elemento con ese atributo */
  match?: string
  default?: string
  label?: string
}

export type PropBinding = TextPropBinding | AttributePropBinding

export interface HtmlToJsxOptions {
  /** Nombre del componente (se normaliza a PascalCase). */
  componentName: string
  /** Textos/atributos que pasan a ser props. */
  props?: PropBinding[]
  /** Atajo: convierte el texto principal en una prop (`true` → `text`, o el nombre dado). */
  textProp?: boolean | string
  /** Añade la prop `className` y la combina con la clase del elemento raíz. */
  classNameProp?: boolean
  /**
   * Envuelve el resultado en `<div className={scopeClass}>` para que el CSS pasado por
   * `scopeCss(css, scopeClass)` aplique. Por defecto el envoltorio usa `display: contents`.
   */
  scopeClass?: string
  scopeWrapper?: 'contents' | 'block'
  /** Qué hacer con las etiquetas `<style>`: mantener (inline), sacarlas a `css` (extract) o quitarlas. */
  styleTags?: 'inline' | 'extract' | 'remove'
  /** Convertir comentarios HTML en `{/* *\/}` (por defecto sí). */
  comments?: boolean
  /** Espacios por nivel de indentación (por defecto 2). */
  indent?: number
  /** Ancho de línea objetivo (por defecto 100). */
  printWidth?: number
  /** Añadir además `export default`. */
  exportDefault?: boolean
}

export interface GeneratedProp {
  name: string
  type: 'string'
  default: string
  label: string
  source: 'text' | 'attribute' | 'className'
}

export interface HtmlToJsxResult {
  /** Código TSX completo del módulo. */
  code: string
  /** Solo el JSX devuelto por el componente. */
  jsx: string
  componentName: string
  props: GeneratedProp[]
  /** CSS de las etiquetas `<style>` cuando `styleTags: 'extract'`. */
  css: string
  /** Avisos legibles (en español) sobre lo que se eliminó o no se pudo convertir. */
  warnings: string[]
}

/* ────────────────────────────── Árbol intermedio ────────────────────────────── */

type JValue = { kind: 'string'; v: string } | { kind: 'expr'; code: string } | { kind: 'true' }

interface JAttr {
  name: string
  value: JValue
  /** nombre original en el HTML (para bindings de atributo) */
  raw: string
}

interface JElement {
  type: 'element'
  tag: string
  attrs: JAttr[]
  /** atributos sin tipo en React: se emiten como `{...{ k: v }}` para no romper TS */
  spread: [string, string][]
  children: JNode[]
  /** hijos en contexto SVG (y no dentro de <text>) */
  svg: boolean
}
interface JText {
  type: 'text'
  value: string
  /** texto preformateado (pre/textarea): se emite como expresión */
  pre?: boolean
}
interface JExpr {
  type: 'expr'
  code: string
}
interface JComment {
  type: 'comment'
  value: string
}
type JNode = JElement | JText | JExpr | JComment

/* ────────────────────────────── Tablas ────────────────────────────── */

/** Elementos tras/antes de los cuales el espacio en blanco no se ve. */
const BLOCK_TAGS = new Set(
  (
    'address article aside blockquote body br caption center col colgroup dd details dialog dir div dl dt ' +
    'fieldset figcaption figure footer form frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html legend li ' +
    'link main menu meta nav noscript ol optgroup option p pre section script style summary table tbody td ' +
    'template tfoot th thead title tr ul'
  ).split(' '),
)

/** Elementos que se eliminan siempre (seguridad o sin sentido en un componente). */
const DROP_TAGS = new Set(['script', 'noscript', 'base', 'meta', 'link', 'frame', 'frameset'])

/** Tipos de input donde `value` no es el valor editable (React no avisa). */
const INPUT_VALUE_KEEP = new Set(['button', 'checkbox', 'image', 'hidden', 'radio', 'reset', 'submit'])

/** Etiquetas SVG cuyo contenido de texto es significativo. */
const SVG_TEXT_TAGS = new Set(['text', 'tspan', 'textPath', 'title', 'desc', 'style'])

/* ────────────────────────────── Conversor ────────────────────────────── */

class Converter {
  warnings: string[] = []
  css: string[] = []
  usesCssProperties = false
  private warned = new Set<string>()

  constructor(private opts: HtmlToJsxOptions) {}

  warn(msg: string): void {
    if (this.warned.has(msg)) return
    this.warned.add(msg)
    this.warnings.push(msg)
  }

  /** Convierte la lista de hijos de un nodo DOM. */
  convertChildren(nodes: ChildNode[], ctx: Ctx): JNode[] {
    const out: JNode[] = []
    for (const node of nodes) {
      const converted = this.convertNode(node, ctx)
      if (Array.isArray(converted)) out.push(...converted)
      else if (converted) out.push(converted)
    }
    return normalizeWhitespace(out, ctx)
  }

  convertNode(node: ChildNode, ctx: Ctx): JNode | JNode[] | null {
    switch (node.type) {
      case 'text':
        return { type: 'text', value: node.data, pre: ctx.pre || undefined }
      case 'comment': {
        if (this.opts.comments === false) return null
        const value = escapeComment(node.data)
        return value ? { type: 'comment', value } : null
      }
      case 'cdata':
        return this.convertChildren(node.children, ctx)
      case 'directive':
        return null
      case 'script':
      case 'style':
      case 'tag':
        return this.convertElement(node as Element, ctx)
      default:
        return null
    }
  }

  convertElement(el: Element, ctx: Ctx): JNode | JNode[] | null {
    const rawTag = el.name
    const lower = rawTag.toLowerCase()

    if (rawTag.includes(':')) {
      this.warn(`Se eliminó la etiqueta con espacio de nombres <${rawTag}>.`)
      return null
    }

    // Envoltorios de documento: se desenvuelven.
    if (!ctx.svg && (lower === 'html' || lower === 'body')) {
      if (lower === 'body' && (el.attribs.class || el.attribs.style)) {
        this.warn('Se ignoraron los atributos de <body> (clase/estilo); muévelos al CSS con scopeCss.')
      }
      return this.convertChildren(el.children, ctx)
    }
    if (!ctx.svg && lower === 'head') {
      // Solo interesan los <style> del head.
      return this.convertChildren(
        el.children.filter((c) => c.type === 'style' || (c.type === 'tag' && c.name.toLowerCase() === 'style')),
        ctx,
      )
    }
    if (!ctx.svg && lower === 'title') return null

    if (DROP_TAGS.has(lower)) {
      if (lower === 'script') this.warn('Se eliminó <script> (no se ejecuta código del HTML original).')
      else if (lower === 'link') this.warn('Se eliminó <link> (recursos externos como hojas de estilo o fuentes).')
      return null
    }

    if (lower === 'style') return this.convertStyleTag(el, ctx)

    // Etiqueta canónica y contexto.
    let tag: string
    let svgCtx = ctx.svg
    if (lower === 'svg') {
      tag = 'svg'
      svgCtx = true
    } else if (ctx.svg) {
      const canon = canonicalSvgTag(rawTag)
      tag = canon ?? lower
      if (!canon && !isKnownHtmlTag(lower)) this.warn(`Etiqueta SVG desconocida <${rawTag}>.`)
    } else {
      tag = lower
      if (!isKnownHtmlTag(tag)) {
        this.warn(
          tag.includes('-')
            ? `Elemento personalizado <${tag}>: TypeScript puede requerir declararlo en JSX.IntrinsicElements.`
            : `Etiqueta HTML desconocida <${tag}>.`,
        )
      }
    }
    // Las etiquetas SVG usan SVGAttributes; <a>/<title>/<style> dentro de SVG usan tipos HTML.
    const usesSvgTypes = svgCtx && canonicalSvgTag(tag) !== undefined

    const jel: JElement = { type: 'element', tag, attrs: [], spread: [], children: [], svg: false }
    this.convertAttributes(el, jel, usesSvgTypes)

    // Contexto de los hijos.
    const childCtx: Ctx = {
      svg: tag === 'foreignObject' ? false : svgCtx,
      svgText: svgCtx && (SVG_TEXT_TAGS.has(tag) || ctx.svgText),
      pre: ctx.pre || tag === 'pre' || tag === 'textarea' || tag === 'listing' || tag === 'xmp',
    }
    jel.svg = childCtx.svg && !childCtx.svgText

    // Casos especiales de formularios.
    if (tag === 'textarea') {
      const text = el.children.map((c) => (c.type === 'text' ? c.data : '')).join('').replace(/^\r?\n/, '')
      if (text && !jel.attrs.some((a) => a.name === 'defaultValue')) {
        jel.attrs.push({ name: 'defaultValue', value: { kind: 'string', v: text }, raw: 'value' })
      }
      return jel
    }

    jel.children = this.convertChildren(el.children, childCtx)

    if (tag === 'select') this.applySelectedOptions(jel)
    if (tag === 'table' && !childCtx.svg) jel.children = wrapLooseTableRows(jel.children)
    return jel
  }

  convertStyleTag(el: Element, ctx: Ctx): JNode | null {
    const css = el.children
      .map((c) => (c.type === 'text' ? c.data : ''))
      .join('')
      .trim()
    if (!css) return null
    const mode = this.opts.styleTags ?? 'inline'
    if (mode === 'remove') {
      this.warn('Se eliminaron etiquetas <style> (styleTags: "remove").')
      return null
    }
    if (mode === 'extract') {
      this.css.push(css)
      return null
    }
    void ctx
    return {
      type: 'element',
      tag: 'style',
      attrs: [],
      spread: [],
      children: [{ type: 'expr', code: templateLiteral(`\n${css}\n`) }],
      svg: false,
    }
  }

  convertAttributes(el: Element, jel: JElement, svgTypes: boolean): void {
    const tag = jel.tag
    const attribs = el.attribs
    const inputType = (attribs.type ?? attribs.TYPE ?? '').toLowerCase()

    for (const [rawName, value] of Object.entries(attribs)) {
      const lname = rawName.toLowerCase()

      // Eventos inline: fuera (seguridad; además serían strings, no funciones).
      if (/^on[a-z]/.test(lname)) {
        this.warn(`Se eliminó el manejador inline ${lname}="…" (seguridad).`)
        continue
      }
      if (URL_ATTRS.has(lname) && isDangerousUrl(value)) {
        this.warn(`Se eliminó ${rawName} con URL peligrosa (javascript:/vbscript:/data:text/html).`)
        continue
      }
      if (lname === 'srcdoc') {
        this.warn('Se eliminó srcdoc de <iframe> (HTML embebido arbitrario).')
        continue
      }
      if (lname === 'style') {
        const entries = parseStyleAttribute(value)
        if (entries.some((e) => e.important)) {
          this.warn('React no admite !important en style inline; se quitó.')
        }
        if (entries.length === 0) continue
        let code = styleToObjectLiteral(entries)
        if (entries.some((e) => e.key.startsWith('--'))) {
          code += ' as CSSProperties'
          this.usesCssProperties = true
        }
        jel.attrs.push({ name: 'style', value: { kind: 'expr', code }, raw: rawName })
        continue
      }
      if (lname.startsWith('data-') || lname.startsWith('aria-')) {
        if (/^[a-z][a-z0-9_.-]*$/.test(lname)) {
          jel.attrs.push({ name: lname, value: { kind: 'string', v: value }, raw: rawName })
        }
        continue
      }
      // xmlns / xmlns:xlink en HTML no tienen tipo: fuera (solo cuentan en SVG standalone).
      if (!svgTypes && (lname === 'xmlns' || lname.startsWith('xmlns:'))) continue

      // Conversión value/checked → defaultValue/defaultChecked (componentes no controlados).
      if (!svgTypes && tag === 'input' && lname === 'value' && !INPUT_VALUE_KEEP.has(inputType)) {
        jel.attrs.push({ name: 'defaultValue', value: { kind: 'string', v: value }, raw: rawName })
        continue
      }
      if (!svgTypes && tag === 'input' && lname === 'checked') {
        jel.attrs.push({ name: 'defaultChecked', value: { kind: 'true' }, raw: rawName })
        continue
      }
      if (!svgTypes && tag === 'select' && lname === 'value') {
        jel.attrs.push({ name: 'defaultValue', value: { kind: 'string', v: value }, raw: rawName })
        continue
      }
      if (!svgTypes && tag === 'option' && lname === 'selected') {
        // Se resuelve en applySelectedOptions (React prefiere defaultValue en <select>).
        jel.attrs.push({ name: '__selected', value: { kind: 'true' }, raw: rawName })
        continue
      }

      const info = lookupAttribute(tag, rawName, svgTypes)
      if (info) {
        const v = this.coerce(info.kind, lname, value, svgTypes)
        if (v === 'spread') {
          this.pushSpread(jel, rawName, value)
        } else {
          jel.attrs.push({ name: info.name, value: v, raw: rawName })
        }
        continue
      }

      if (svgTypes && rawName.includes(':')) {
        this.warn(`Se eliminó el atributo con espacio de nombres ${rawName}.`)
        continue
      }
      // Atributo con guion (x-data, hx-get, ...): TS no lo comprueba, se deja tal cual.
      if (/^[a-zA-Z][a-zA-Z0-9_.]*(-[a-zA-Z0-9_.]+)+$/.test(rawName)) {
        jel.attrs.push({ name: rawName, value: { kind: 'string', v: value }, raw: rawName })
        continue
      }
      if (/^[a-zA-Z][a-zA-Z0-9]*$/.test(rawName)) {
        this.pushSpread(jel, rawName, value)
        continue
      }
      this.warn(`Se eliminó el atributo no válido en JSX "${rawName}".`)
    }

    // target=_blank sin rel → seguridad.
    if (
      tag === 'a' &&
      jel.attrs.some((a) => a.name === 'target' && a.value.kind === 'string' && a.value.v === '_blank') &&
      !jel.attrs.some((a) => a.name === 'rel')
    ) {
      jel.attrs.push({ name: 'rel', value: { kind: 'string', v: 'noopener noreferrer' }, raw: 'rel' })
    }
  }

  /** Ajusta el valor al tipo que espera React; 'spread' si no encaja. */
  coerce(kind: AttrKindLike, lname: string, value: string, svg: boolean): JValue | 'spread' {
    if (!svg && HTML_BOOLEAN_ATTRS.has(lname)) {
      if (kind === 'boolean' || kind === 'booleanish') return { kind: 'true' }
      if (Array.isArray(kind) && kind.includes(BOOL_MARK) && (value === '' || value.toLowerCase() === lname)) {
        return { kind: 'true' }
      }
    }
    if (kind === 'boolean') {
      // Atributos booleanos fuera de la lista HTML (p. ej. frame en table): solo presencia.
      return value === 'false' ? 'spread' : { kind: 'true' }
    }
    if (kind === 'booleanish') {
      const v = value.toLowerCase()
      if (v === '') return { kind: 'true' }
      if (v === 'true' || v === 'false') return { kind: 'string', v }
      return 'spread'
    }
    if (kind === 'number') {
      const t = value.trim()
      if (/^-?\d+(\.\d+)?$/.test(t)) return { kind: 'expr', code: String(Number(t)) }
      return 'spread'
    }
    if (Array.isArray(kind)) {
      if (kind.includes(value)) return { kind: 'string', v: value }
      const lv = value.toLowerCase()
      if (kind.includes(lv)) return { kind: 'string', v: lv }
      if (value === '' && kind.includes(BOOL_MARK)) return { kind: 'true' }
      return 'spread'
    }
    return { kind: 'string', v: value }
  }

  pushSpread(jel: JElement, name: string, value: string): void {
    jel.spread.push([name.toLowerCase(), value])
  }

  /** <option selected> → <select defaultValue> */
  applySelectedOptions(select: JElement): void {
    const selected: string[] = []
    const multiple = select.attrs.some((a) => a.name === 'multiple')
    const visit = (nodes: JNode[]) => {
      for (const n of nodes) {
        if (n.type !== 'element') continue
        if (n.tag === 'option') {
          const idx = n.attrs.findIndex((a) => a.name === '__selected')
          if (idx >= 0) {
            n.attrs.splice(idx, 1)
            const valueAttr = n.attrs.find((a) => a.name === 'value')
            const v =
              valueAttr?.value.kind === 'string'
                ? valueAttr.value.v
                : n.children
                    .map((c) => (c.type === 'text' ? c.value : ''))
                    .join('')
                    .replace(/\s+/g, ' ')
                    .trim()
            selected.push(v)
          }
        } else visit(n.children)
      }
    }
    visit(select.children)
    if (selected.length === 0 || select.attrs.some((a) => a.name === 'defaultValue')) return
    const value: JValue = multiple
      ? { kind: 'expr', code: `[${selected.map(jsString).join(', ')}]` }
      : { kind: 'string', v: selected[selected.length - 1]! }
    select.attrs.push({ name: 'defaultValue', value, raw: 'value' })
  }
}

/**
 * `<tr>` directamente dentro de `<table>`: el navegador inserta `<tbody>` al parsear HTML,
 * pero React (DOM nesting) avisa y en SSR provoca errores de hidratación. Se agrupan
 * los `<tr>` consecutivos (y comentarios/espacios entre ellos) en un `<tbody>` explícito.
 */
function wrapLooseTableRows(children: JNode[]): JNode[] {
  if (!children.some((c) => c.type === 'element' && c.tag === 'tr')) return children
  const out: JNode[] = []
  let body: JElement | null = null
  for (const c of children) {
    const isRow = c.type === 'element' && c.tag === 'tr'
    const transparent = c.type === 'comment' || (c.type === 'text' && c.value.trim() === '')
    if (isRow) {
      if (!body) {
        body = { type: 'element', tag: 'tbody', attrs: [], spread: [], children: [], svg: false }
        out.push(body)
      }
      body.children.push(c)
    } else if (transparent && body) {
      body.children.push(c)
    } else {
      body = null
      out.push(c)
    }
  }
  return out
}

type AttrKindLike ='string' | 'number' | 'boolean' | 'booleanish' | readonly string[]

interface Ctx {
  svg: boolean
  svgText: boolean
  pre: boolean
}

/* ────────────────────────────── Espacios en blanco ────────────────────────────── */

function isInlineNode(n: JNode | undefined): boolean {
  if (!n) return false
  if (n.type === 'text' || n.type === 'expr') return true
  if (n.type === 'comment') return false
  return !BLOCK_TAGS.has(n.tag)
}

/** Vecino significativo (los comentarios son transparentes). */
function neighbor(nodes: JNode[], i: number, dir: -1 | 1): JNode | undefined {
  for (let j = i + dir; j >= 0 && j < nodes.length; j += dir) {
    if (nodes[j]!.type !== 'comment') return nodes[j]
  }
  return undefined
}

/**
 * Colapsa espacios como haría el navegador y decide qué espacios son visibles
 * (entre elementos en línea) para conservarlos.
 */
function normalizeWhitespace(nodes: JNode[], ctx: Ctx): JNode[] {
  // Une textos contiguos (pueden aparecer al desenvolver o eliminar nodos).
  const merged: JNode[] = []
  for (const n of nodes) {
    const prev = merged[merged.length - 1]
    if (n.type === 'text' && prev?.type === 'text' && !!prev.pre === !!n.pre) {
      merged[merged.length - 1] = { ...prev, value: prev.value + n.value }
    } else merged.push(n)
  }
  if (ctx.pre) return merged.filter((n) => n.type !== 'text' || n.value !== '')

  const svgNoText = ctx.svg && !ctx.svgText
  const out: JNode[] = []
  merged.forEach((n, i) => {
    if (n.type !== 'text') {
      out.push(n)
      return
    }
    let v = n.value.replace(/[ \t\n\r\f]+/g, ' ')
    if (v.trim() === '') {
      if (svgNoText) return
      const prev = neighbor(merged, i, -1)
      const next = neighbor(merged, i, 1)
      if (isInlineNode(prev) && isInlineNode(next)) out.push({ type: 'text', value: ' ' })
      return
    }
    if (v.startsWith(' ') && !isInlineNode(neighbor(merged, i, -1))) v = v.trimStart()
    if (v.endsWith(' ') && !isInlineNode(neighbor(merged, i, 1))) v = v.trimEnd()
    out.push({ type: 'text', value: v })
  })
  return out
}

/* ────────────────────────────── Props de texto ────────────────────────────── */

const MAIN_TEXT_PRIORITY: Record<string, number> = {
  button: 5,
  a: 4,
  summary: 4,
  h1: 4,
  h2: 4,
  h3: 3,
  h4: 3,
  h5: 3,
  h6: 3,
  label: 3,
  legend: 3,
  p: 2,
  span: 1,
  strong: 1,
  b: 1,
  em: 1,
}

interface TextRef {
  parent: JElement | null
  siblings: JNode[]
  index: number
  node: JText
  ancestors: string[]
}

function collectTexts(nodes: JNode[], parent: JElement | null, ancestors: string[], out: TextRef[]): void {
  nodes.forEach((n, index) => {
    if (n.type === 'text' && !n.pre && /[\p{L}\p{N}]/u.test(n.value)) {
      out.push({ parent, siblings: nodes, index, node: n, ancestors })
    } else if (n.type === 'element' && n.tag !== 'style' && n.tag !== 'option') {
      collectTexts(n.children, n, [...ancestors, n.tag], out)
    }
  })
}

function pickMainText(texts: TextRef[]): TextRef | undefined {
  const candidates = texts.filter((t) => !t.ancestors.includes('svg') || t.ancestors.includes('text'))
  if (candidates.length <= 1) return candidates[0]
  let best: TextRef | undefined
  let bestScore = -Infinity
  for (const t of candidates) {
    const priority = Math.max(0, ...t.ancestors.map((a) => MAIN_TEXT_PRIORITY[a] ?? 0))
    const score = priority * 1000 + Math.min(t.node.value.trim().length, 999)
    if (score > bestScore) {
      best = t
      bestScore = score
    }
  }
  return best
}

/** Sustituye `match` dentro del nodo de texto por la expresión `{name}`. */
function replaceInText(ref: TextRef, match: string, name: string): void {
  const value = ref.node.value
  const idx = value.indexOf(match)
  if (idx < 0) return
  const before = value.slice(0, idx)
  const after = value.slice(idx + match.length)
  const parts: JNode[] = []
  if (before) parts.push({ type: 'text', value: before })
  parts.push({ type: 'expr', code: name })
  if (after) parts.push({ type: 'text', value: after })
  ref.siblings.splice(ref.index, 1, ...parts)
}

function applyBindings(roots: JNode[], conv: Converter, opts: HtmlToJsxOptions): GeneratedProp[] {
  const bindings: PropBinding[] = [...(opts.props ?? [])]
  if (opts.textProp) {
    const name = typeof opts.textProp === 'string' ? opts.textProp : 'text'
    if (!bindings.some((b) => b.name === name)) bindings.unshift({ kind: 'text', name, label: 'Texto' })
  }
  const props: GeneratedProp[] = []
  const used = new Set<string>(['className'])

  for (const b of bindings) {
    if (!isIdentifier(b.name) || used.has(b.name)) {
      conv.warn(`Prop "${b.name}" ignorada: nombre inválido o repetido.`)
      continue
    }
    if (b.kind === 'attribute') {
      const found = findAttribute(roots, b)
      if (!found) {
        conv.warn(`Prop "${b.name}": no se encontró el atributo ${b.attribute}.`)
        continue
      }
      const current = found.value.kind === 'string' ? found.value.v : ''
      found.value = { kind: 'expr', code: b.name }
      used.add(b.name)
      props.push({
        name: b.name,
        type: 'string',
        default: b.default ?? current,
        label: b.label ?? b.name,
        source: 'attribute',
      })
      continue
    }
    // Texto: se recolecta de nuevo en cada binding porque las sustituciones cambian el árbol.
    const texts: TextRef[] = []
    collectTexts(roots, null, [], texts)
    let targets: TextRef[]
    let match: string
    if (b.match !== undefined) {
      const m = b.match
      targets = texts.filter((t) => t.node.value.includes(m))
      if (!b.all) targets = targets.slice(0, 1)
      match = m
    } else {
      const main = pickMainText(texts)
      targets = main ? [main] : []
      match = main ? main.node.value.trim() : ''
    }
    if (targets.length === 0 || !match) {
      conv.warn(`Prop "${b.name}": no se encontró texto que sustituir.`)
      continue
    }
    // De atrás hacia delante para no invalidar índices en el mismo array.
    for (const t of [...targets].reverse()) replaceInText(t, match, b.name)
    used.add(b.name)
    props.push({
      name: b.name,
      type: 'string',
      default: b.default ?? match,
      label: b.label ?? (b.name === 'text' ? 'Texto' : b.name),
      source: 'text',
    })
  }
  return props
}

function findAttribute(nodes: JNode[], b: AttributePropBinding): JAttr | undefined {
  for (const n of nodes) {
    if (n.type !== 'element') continue
    if (!b.tag || n.tag === b.tag.toLowerCase()) {
      const attr = n.attrs.find(
        (a) =>
          a.raw.toLowerCase() === b.attribute.toLowerCase() &&
          a.value.kind === 'string' &&
          (b.match === undefined || a.value.v === b.match),
      )
      if (attr) return attr
    }
    const inner = findAttribute(n.children, b)
    if (inner) return inner
  }
  return undefined
}

/* ────────────────────────────── Impresión ────────────────────────────── */

class Printer {
  constructor(
    private indentUnit: string,
    private width: number,
  ) {}

  attrsToStrings(el: JElement): string[] {
    const out = el.attrs.map((a) => {
      if (a.value.kind === 'true') return a.name
      if (a.value.kind === 'expr') return `${a.name}={${a.value.code}}`
      return `${a.name}=${jsxAttrString(a.value.v)}`
    })
    if (el.spread.length) {
      out.push(`{...{ ${el.spread.map(([k, v]) => `${objectKey(k)}: ${jsString(v)}`).join(', ')} }}`)
    }
    return out
  }

  /** Representación en una línea (o null si algún hijo exige varias). */
  inline(n: JNode): string {
    switch (n.type) {
      case 'text':
        return n.pre ? `{${jsString(n.value)}}` : escapeJsxText(n.value)
      case 'expr':
        return `{${n.code}}`
      case 'comment':
        return `{/* ${n.value} */}`
      case 'element': {
        const attrs = this.attrsToStrings(n)
        const open = `<${n.tag}${attrs.length ? ' ' + attrs.join(' ') : ''}`
        if (n.children.length === 0) return `${open} />`
        return `${open}>${n.children.map((c) => this.inline(c)).join('')}</${n.tag}>`
      }
    }
  }

  /** Imprime un nodo como líneas (sin indentación base). */
  block(n: JNode, depth: number): string[] {
    const pad = this.indentUnit.repeat(depth)
    if (n.type !== 'element') {
      if (n.type === 'expr' && n.code.includes('\n')) {
        // template literal multilínea (<style>): no se reindenta para no alterar el contenido
        return [pad + `{${n.code}}`]
      }
      return [pad + this.inline(n)]
    }
    const one = this.inline(n)
    const hasMultilineExpr = n.children.some((c) => c.type === 'expr' && c.code.includes('\n'))
    if (!hasMultilineExpr && pad.length + one.length <= this.width && !one.includes('\n')) return [pad + one]

    const attrs = this.attrsToStrings(n)
    const lines: string[] = []
    const openOneLine = `<${n.tag}${attrs.length ? ' ' + attrs.join(' ') : ''}`
    const selfClose = n.children.length === 0
    if (pad.length + openOneLine.length + 2 <= this.width || attrs.length <= 1) {
      lines.push(pad + openOneLine + (selfClose ? ' />' : '>'))
    } else {
      lines.push(pad + `<${n.tag}`)
      for (const a of attrs) lines.push(pad + this.indentUnit + a)
      lines.push(pad + (selfClose ? '/>' : '>'))
    }
    if (selfClose) return lines

    const kids = n.children
    const childPad = pad + this.indentUnit
    kids.forEach((c, i) => {
      if (c.type === 'text' && !c.pre) {
        // Cada línea JSX recorta los espacios iniciales/finales: se hacen explícitos.
        const lead = c.value.startsWith(' ') && i > 0
        const trail = c.value.endsWith(' ') && i < kids.length - 1
        const body = c.value.trim()
        if (!body) {
          if (i > 0 && i < kids.length - 1) lines.push(childPad + '{" "}')
          return
        }
        lines.push(childPad + (lead ? '{" "}' : '') + escapeJsxText(body) + (trail ? '{" "}' : ''))
        return
      }
      lines.push(...this.block(c, depth + 1))
    })
    lines.push(pad + `</${n.tag}>`)
    return lines
  }
}

/* ────────────────────────────── API ────────────────────────────── */

/**
 * Convierte un fragmento HTML en un componente React (TSX) con export nombrado.
 * Devuelve el código y metadatos (props generadas, CSS extraído, avisos).
 */
export function convertHtml(html: string, options: HtmlToJsxOptions): HtmlToJsxResult {
  const componentName = toComponentName(options.componentName)
  const conv = new Converter(options)
  const doc = parseDocument(html, {
    lowerCaseTags: false,
    lowerCaseAttributeNames: false,
    recognizeSelfClosing: true,
    decodeEntities: true,
  })
  let roots = conv.convertChildren(doc.children, { svg: false, svgText: false, pre: false })
  roots = roots.filter((n) => !(n.type === 'text' && n.value.trim() === ''))

  const props = applyBindings(roots, conv, options)

  // className + scope
  if (options.classNameProp) {
    const elements = roots.filter((n): n is JElement => n.type === 'element')
    const target = elements.length === 1 && !options.scopeClass ? elements[0] : undefined
    if (target || options.scopeClass) {
      if (target) mergeClassNameProp(target)
      props.push({ name: 'className', type: 'string', default: '', label: 'Clase CSS', source: 'className' })
    } else {
      conv.warn('classNameProp ignorado: hay varios elementos raíz (usa scopeClass para envolverlos).')
    }
  }
  if (options.scopeClass) {
    const scope = options.scopeClass.replace(/^\./, '')
    const wrapper: JElement = {
      type: 'element',
      tag: 'div',
      attrs: [{ name: 'className', value: { kind: 'string', v: scope }, raw: 'class' }],
      spread: [],
      children: roots,
      svg: false,
    }
    if ((options.scopeWrapper ?? 'contents') === 'contents') {
      wrapper.attrs.push({ name: 'style', value: { kind: 'expr', code: '{ display: "contents" }' }, raw: 'style' })
    }
    if (options.classNameProp) mergeClassNameProp(wrapper)
    roots = [wrapper]
  }

  // Comentarios raíz junto a un único elemento → comentarios JS antes del return.
  const elementRoots = roots.filter((n) => n.type !== 'comment')
  const leadingComments: string[] = []
  if (elementRoots.length === 1 && elementRoots[0]!.type === 'element' && roots.length > 1) {
    for (const n of roots) if (n.type === 'comment') leadingComments.push(n.value)
    roots = elementRoots
  }

  const unit = ' '.repeat(options.indent ?? 2)
  const printer = new Printer(unit, options.printWidth ?? 100)
  let body: JNode
  if (roots.length === 0) body = { type: 'expr', code: 'null' }
  else if (roots.length === 1 && roots[0]!.type === 'element') body = roots[0]!
  else body = { type: 'element', tag: '', attrs: [], spread: [], children: roots, svg: false }

  let jsxLines: string[]
  if (body.type === 'expr') jsxLines = ['null']
  else jsxLines = printer.block(body, 0)
  const jsx = jsxLines.join('\n')

  const code = emitModule({
    componentName,
    props,
    jsxLines,
    leadingComments,
    usesCssProperties: conv.usesCssProperties,
    unit,
    exportDefault: !!options.exportDefault,
  })

  return { code, jsx, componentName, props, css: conv.css.join('\n\n'), warnings: conv.warnings }
}

/** Igual que `convertHtml` pero devuelve solo el código TSX. */
export function htmlToJsx(html: string, options: HtmlToJsxOptions): string {
  return convertHtml(html, options).code
}

function mergeClassNameProp(el: JElement): void {
  const idx = el.attrs.findIndex((a) => a.name === 'className')
  const existing = idx >= 0 ? el.attrs[idx]!.value : undefined
  let code: string
  if (existing?.kind === 'string' && existing.v.trim()) {
    const base = existing.v.trim()
    code = `className ? ${jsString(base + ' ')} + className : ${jsString(base)}`
  } else code = 'className'
  const attr: JAttr = { name: 'className', value: { kind: 'expr', code }, raw: 'class' }
  if (idx >= 0) el.attrs[idx] = attr
  else el.attrs.unshift(attr)
}

function emitModule(p: {
  componentName: string
  props: GeneratedProp[]
  jsxLines: string[]
  leadingComments: string[]
  usesCssProperties: boolean
  unit: string
  exportDefault: boolean
}): string {
  const u = p.unit
  const out: string[] = []
  if (p.usesCssProperties) out.push(`import type { CSSProperties } from "react"`, '')
  // Los fragmentos se imprimen con tag vacío → `<>` … `</>`.
  const lines = p.jsxLines

  let signature = '()'
  if (p.props.length) {
    const ifaceName = `${p.componentName}Props`
    out.push(`export interface ${ifaceName} {`)
    for (const prop of p.props) {
      out.push(`${u}/** ${prop.label.replace(/\*\//g, '* /')} */`)
      out.push(`${u}${prop.name}?: string`)
    }
    out.push('}', '')
    const params = p.props
      .map((prop) => (prop.source === 'className' ? prop.name : `${prop.name} = ${jsString(prop.default)}`))
      .join(', ')
    signature = `({ ${params} }: ${ifaceName})`
  }
  out.push(`export function ${p.componentName}${signature} {`)
  for (const c of p.leadingComments) out.push(`${u}// ${c}`)
  if (lines.length === 1 && !lines[0]!.includes('\n')) {
    out.push(`${u}return ${lines[0]}`)
  } else {
    out.push(`${u}return (`)
    for (const l of lines) {
      // No se reindentan líneas internas de template literals multilínea.
      out.push(u + u + l)
    }
    out.push(`${u})`)
  }
  out.push('}')
  if (p.exportDefault) out.push('', `export default ${p.componentName}`)
  return out.join('\n') + '\n'
}
