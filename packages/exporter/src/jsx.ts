/** Helpers para emitir JSX como texto (luego Prettier lo formatea). */

const ATTR_NAME = /^[A-Za-z_$][\w$]*(-[\w$]+)*$/
const SAFE_ATTR_STRING = /^[^"&{}<>\\\n\r]*$/
const SAFE_TEXT = /^[^{}<>&\n\r]+$/
const VOID_TAGS = new Set(['img', 'br', 'hr', 'input', 'meta', 'link', 'source', 'area', 'col', 'embed', 'track', 'wbr'])

export const isVoidTag = (tag: string) => VOID_TAGS.has(tag)

/** Serializa una prop como atributo JSX. Devuelve null si no hay que emitirla. */
export function jsxAttr(name: string, value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'function' || typeof value === 'symbol') return null
  const key = ATTR_NAME.test(name) ? name : null
  let expr: string
  if (typeof value === 'string') {
    if (value === '') return null
    if (key && SAFE_ATTR_STRING.test(value)) return `${key}="${value}"`
    expr = JSON.stringify(value)
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null
    expr = String(value)
  } else if (typeof value === 'boolean') {
    if (key && value) return key
    expr = String(value)
  } else {
    try {
      expr = JSON.stringify(value)
    } catch {
      return null
    }
    if (expr === undefined) return null
  }
  return key ? `${key}={${expr}}` : `{...{ ${JSON.stringify(name)}: ${expr} }}`
}

/** Texto como hijo JSX: plano si es seguro, si no como expresión string. */
export function jsxText(text: string): string {
  if (text === '') return ''
  if (SAFE_TEXT.test(text) && text.trim() === text) return text
  return `{${JSON.stringify(text)}}`
}

export function jsxElement(tag: string, attrs: (string | null)[], children: string[]): string {
  const a = attrs.filter(Boolean).join(' ')
  const open = a ? `${tag} ${a}` : tag
  const inner = children.filter((c) => c !== '')
  if (inner.length === 0) return `<${open} />`
  return `<${open}>${inner.join('\n')}</${tag}>`
}
