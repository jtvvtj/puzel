/** Utilidades compartidas de escape y nombres. */

const RESERVED = new Set(
  (
    'break case catch class const continue debugger default delete do else enum export extends false finally for ' +
    'function if import in instanceof new null return super switch this throw true try typeof var void while with ' +
    'yield let static implements interface package private protected public await as async of undefined NaN Infinity'
  ).split(' '),
)

/** ¿Es un identificador JS válido (y no reservado)? */
export function isIdentifier(name: string): boolean {
  return /^[A-Za-z_$][\w$]*$/.test(name) && !RESERVED.has(name)
}

/** Clave de objeto: identificador tal cual o cadena entre comillas. */
export function objectKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)
}

const LS = String.fromCharCode(0x2028)
const LINE_SEPARATORS = new RegExp('[\\u2028\\u2029]', 'g')
const NBSP = String.fromCharCode(0xa0)
/** En un atributo JSX entre comillas solo molestan `"`, saltos de línea, nbsp y lo que parezca una entidad. */
const UNSAFE_ATTR = new RegExp('["\\n\\r\\t\\u00a0\\u2028\\u2029]|&(#\\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);', 'i')

/** Cadena JS con comillas dobles (sin caracteres de control sin escapar). */
export function jsString(value: string): string {
  return JSON.stringify(value).replace(LINE_SEPARATORS, (c) => (c === LS ? '\\u2028' : '\\u2029'))
}

/**
 * Convierte cualquier texto ("my cool-button", "3d card") en un nombre de componente
 * PascalCase válido ("MyCoolButton", "Component3dCard").
 */
export function toComponentName(input: string, fallback = 'Component'): string {
  const words = input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  let name = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')
  if (!name) return fallback
  if (/^[0-9]/.test(name)) name = fallback + name
  return name
}

/** "stroke-width" → "strokeWidth" */
export function camelize(name: string): string {
  return name.replace(/[-:]+([a-zA-Z0-9])/g, (_, c: string) => c.toUpperCase())
}

/**
 * Escapa texto para usarlo como hijo JSX literal (en una sola línea):
 * `{` `}` → `{"{"}`, `<` `>` → entidades, `&` solo si formaría una entidad.
 */
export function escapeJsxText(text: string): string {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    switch (c) {
      case '{':
        out += '{"{"}'
        break
      case '}':
        out += '{"}"}'
        break
      case '<':
        out += '&lt;'
        break
      case '>':
        out += '&gt;'
        break
      case '&':
        out += /^&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/i.test(text.slice(i)) ? '&amp;' : '&'
        break
      default:
        out += c === NBSP ? '&nbsp;' : c
    }
  }
  return out
}

/** Valor de atributo JSX: `"valor"` cuando es seguro, `{"..."}` en otro caso. */
export function jsxAttrString(value: string): string {
  if (!UNSAFE_ATTR.test(value)) return `"${value}"`
  return `{${jsString(value)}}`
}

/** Texto como template literal (para CSS en <style>), escapando \ ` y ${. */
export function templateLiteral(text: string): string {
  return '`' + text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`'
}

/** Contenido seguro dentro de un comentario JSX. */
export function escapeComment(text: string): string {
  return text.replace(/\*\//g, '* /').replace(/\s+/g, ' ').trim()
}
