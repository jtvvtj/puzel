import { objectKey, jsString } from './utils'

/** Declaración CSS ya normalizada para el objeto `style` de React. */
export interface StyleEntry {
  /** clave camelCase (o `--custom-prop` tal cual) */
  key: string
  value: string
  important: boolean
}

/** "background-color" → "backgroundColor", "-webkit-mask" → "WebkitMask", "-ms-x" → "msX". */
export function cssPropertyToCamel(prop: string): string {
  const p = prop.trim()
  if (p.startsWith('--')) return p
  const lower = p.toLowerCase()
  const withoutMs = lower.startsWith('-ms-') ? lower.slice(1) : lower
  return withoutMs.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase())
}

/** Divide por `sep` ignorando lo que haya entre paréntesis o comillas. */
export function splitTopLevel(input: string, sep: string): string[] {
  const out: string[] = []
  let depth = 0
  let quote: string | null = null
  let cur = ''
  for (let i = 0; i < input.length; i++) {
    const c = input[i]!
    if (quote) {
      cur += c
      if (c === '\\' && i + 1 < input.length) {
        cur += input[++i]
      } else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") quote = c
    else if (c === '(') depth++
    else if (c === ')') depth = Math.max(0, depth - 1)
    else if (c === sep && depth === 0) {
      out.push(cur)
      cur = ''
      continue
    }
    cur += c
  }
  out.push(cur)
  return out
}

/** Parsea el contenido de un atributo `style="..."`. */
export function parseStyleAttribute(style: string): StyleEntry[] {
  const clean = style.replace(/\/\*[\s\S]*?\*\//g, '')
  const entries: StyleEntry[] = []
  for (const decl of splitTopLevel(clean, ';')) {
    const idx = decl.indexOf(':')
    if (idx <= 0) continue
    const prop = decl.slice(0, idx).trim()
    let value = decl.slice(idx + 1).trim()
    if (!prop || !/^-{0,2}[A-Za-z_][\w-]*$/.test(prop)) continue
    let important = false
    const imp = /\s*!\s*important\s*$/i.exec(value)
    if (imp) {
      important = true
      value = value.slice(0, imp.index).trim()
    }
    if (value === '') continue
    entries.push({ key: cssPropertyToCamel(prop), value, important })
  }
  return entries
}

/** Convierte `style="a: b"` en el objeto literal JS `{ a: "b" }` (como código). */
export function styleToObjectLiteral(entries: StyleEntry[]): string {
  if (entries.length === 0) return '{}'
  return `{ ${entries.map((e) => `${objectKey(e.key)}: ${jsString(e.value)}`).join(', ')} }`
}

/** Atajo: string de estilo → objeto JS plano (útil fuera del generador). */
export function styleStringToObject(style: string): Record<string, string> {
  const obj: Record<string, string> = {}
  for (const e of parseStyleAttribute(style)) obj[e.key] = e.value
  return obj
}
