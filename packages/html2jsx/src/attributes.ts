import {
  HTML_ELEMENT_ATTRS,
  HTML_GLOBAL_ATTRS,
  HTML_TAGS,
  SVG_ATTRS,
  SVG_TAGS,
  type AttrKind,
} from './generated/react-attributes'
import { camelize } from './utils'

export type { AttrKind }

/** Marcador dentro de un AttrKind de unión que indica que también acepta `true`. */
export const BOOL_MARK = '{boolean}'

export interface AttrInfo {
  /** nombre JSX canónico (className, strokeWidth, ...) */
  name: string
  kind: AttrKind
}

const lowerMap = (rec: Readonly<Record<string, AttrKind>>): Map<string, AttrInfo> => {
  const m = new Map<string, AttrInfo>()
  for (const [name, kind] of Object.entries(rec)) m.set(name.toLowerCase(), { name, kind })
  return m
}

const HTML_GLOBAL = lowerMap(HTML_GLOBAL_ATTRS)
const HTML_BY_TAG = new Map<string, Map<string, AttrInfo>>(
  Object.entries(HTML_ELEMENT_ATTRS).map(([tag, rec]) => [tag, lowerMap(rec)]),
)
const SVG = lowerMap(SVG_ATTRS)

/** Alias HTML → nombre React (además de la coincidencia insensible a mayúsculas). */
const HTML_ALIASES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  'accept-charset': 'acceptCharset',
  'http-equiv': 'httpEquiv',
}

const HTML_TAG_SET = new Set(HTML_TAGS)
const SVG_TAG_MAP = new Map(SVG_TAGS.map((t) => [t.toLowerCase(), t]))

/** Etiquetas cuyo contenido es SVG (los hijos pasan a contexto SVG). */
export function canonicalSvgTag(tag: string): string | undefined {
  return SVG_TAG_MAP.get(tag.toLowerCase())
}

export function isKnownHtmlTag(tag: string): boolean {
  return HTML_TAG_SET.has(tag)
}

/**
 * Busca el atributo React equivalente a un atributo HTML/SVG.
 * `svg` = el elemento usa los tipos SVGAttributes.
 */
export function lookupAttribute(tag: string, rawName: string, svg: boolean): AttrInfo | undefined {
  const lname = rawName.toLowerCase()
  if (svg) {
    if (lname === 'class') return { name: 'className', kind: 'string' }
    return SVG.get(camelize(rawName).toLowerCase()) ?? SVG.get(lname)
  }
  const aliased = HTML_ALIASES[lname]
  const key = (aliased ?? lname).toLowerCase()
  return HTML_BY_TAG.get(tag)?.get(key) ?? HTML_GLOBAL.get(key)
}

/** Atributos que en HTML son booleanos por presencia (aunque React los tipifique distinto). */
export const HTML_BOOLEAN_ATTRS = new Set([
  'allowfullscreen',
  'async',
  'autofocus',
  'autoplay',
  'checked',
  'controls',
  'default',
  'defer',
  'disabled',
  'disablepictureinpicture',
  'disableremoteplayback',
  'formnovalidate',
  'hidden',
  'inert',
  'itemscope',
  'loop',
  'multiple',
  'muted',
  'nomodule',
  'novalidate',
  'open',
  'playsinline',
  'readonly',
  'required',
  'reversed',
  'selected',
])

/** Atributos que pueden ejecutar URLs `javascript:` y por tanto se sanean. */
export const URL_ATTRS = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'data',
  'poster',
  'background',
  'cite',
  'ping',
  'xlink:href',
  'codebase',
  'manifest',
  'longdesc',
  'lowsrc',
  'dynsrc',
])

/** ¿El valor es una URL peligrosa (javascript:, vbscript:, data:text/html)? */
export function isDangerousUrl(value: string): boolean {
  // Los navegadores ignoran espacios/controles dentro del esquema.
  const v = value.replace(/[\u0000- \u007f-\u009f]/g, '').toLowerCase()
  return v.startsWith('javascript:') || v.startsWith('vbscript:') || v.startsWith('data:text/html')
}
