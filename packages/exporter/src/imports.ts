/** Análisis y reescritura de imports del código vendorizado del registry. */

const SPEC_RE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*|\bexport\s+\*\s+from\s*)(['"])([^'"\n]+)\2/g

/** Todos los especificadores importados por un módulo (static, dynamic, export-from, require). */
export function importSpecifiers(code: string): string[] {
  const out = new Set<string>()
  for (const m of code.matchAll(SPEC_RE)) out.add(m[3]!)
  return [...out]
}

/** Nombre del paquete npm de un import "bare" (`@scope/pkg/sub` → `@scope/pkg`), o null si no es bare. */
export function packageName(spec: string): string | null {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('@/') || spec.startsWith('@reg/')) return null
  if (spec.startsWith('node:') || /^[a-z]+:/i.test(spec)) return null
  const parts = spec.split('/')
  if (spec.startsWith('@')) return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null
  return parts[0] || null
}

/** Nombre de paquete de una entrada de `dependencies` estilo shadcn (`motion@^12` → `motion`). */
export function depName(dep: string): string {
  const at = dep.lastIndexOf('@')
  return at > 0 ? dep.slice(0, at) : dep
}

export type RegRef = { kind: 'lib'; path: string } | { kind: 'item'; id: string; file: string }

/** Interpreta `@reg/lib/utils` y `@reg/<lib>/<name>/<archivo>`. */
export function parseRegSpecifier(spec: string): RegRef | null {
  if (spec.startsWith('@reg/lib/')) return { kind: 'lib', path: spec.slice('@reg/lib/'.length) }
  const m = /^@reg\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\/(.+))?$/.exec(spec)
  if (!m) return null
  return { kind: 'item', id: `${m[1]}/${m[2]}`, file: m[3] ?? 'index' }
}

/**
 * Reescribe los alias del registry a los del proyecto exportado:
 *   @reg/lib/utils                       → @/lib/utils
 *   @reg/<lib>/<name>/<archivo>          → @/components/<lib>/<name>/<archivo>
 */
export function rewriteRegistryImports(code: string): string {
  return code.replace(SPEC_RE, (full, pre: string, q: string, spec: string) => {
    if (spec.startsWith('@reg/lib/')) return `${pre}${q}@/lib/${spec.slice(9)}${q}`
    if (spec.startsWith('@reg/')) return `${pre}${q}@/components/${spec.slice(5)}${q}`
    return full
  })
}
