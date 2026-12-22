/**
 * Data de Puck → `page.tsx`.
 * - registry: `import { X } from '@/components/<lib>/<name>/<archivo>'`, props como atributos JSX,
 *   slots `children` como hijos anidados y otros slots como props JSX (`icon={<>…</>}`).
 * - primitivas: JSX + Tailwind plano (sin dependencias), a partir del mismo `ElementSpec` del canvas.
 * - Custom JSX: archivo propio en `src/components/custom/<Nombre>.tsx`.
 */
import { jsxAttr, jsxElement, jsxText, isVoidTag } from './jsx'
import { PRIMITIVES_BY_NAME, pascalCase, type ElementSpec, type SpecChild } from './primitives'
import { exclusionMessage, type ExclusionInfo, fillWrapperClass, INTERNAL_PROPS, migrarPuckData, resolveView, slotKeys } from './registry-node'
import type { ManifestEntry, ManifestLike, PuckData, PuckNode } from './types'

export interface CustomComponentFile {
  name: string
  /** ruta dentro del proyecto exportado */
  path: string
  code: string
}

export interface PageSource {
  /** TSX sin formatear */
  code: string
  /** items del registry usados directamente, con la vista usada */
  items: { item: ManifestEntry; view: 'component' | 'demo' }[]
  customComponents: CustomComponentFile[]
  usesIconify: boolean
  /** íconos Iconify usados (`set:nombre`), ordenados */
  icons: string[]
  /** ids de items del canvas excluidos por licencia (opción `exclude`), sin repetir */
  excluded: string[]
  warnings: string[]
}

export const PAGE_IMPORT_ROOT = '@/components'
const stripExt = (f: string) => f.replace(/\.(tsx|ts|jsx|js)$/, '')
export const componentImportPath = (item: ManifestEntry, file: string) => `${PAGE_IMPORT_ROOT}/${item.library}/${item.name}/${stripExt(file)}`

/** Normaliza el código de un bloque Custom JSX: acepta un módulo con `export default` o una expresión JSX suelta. */
export function normalizeCustomCode(code: string, name: string): string {
  const src = code.trim()
  if (/export\s+default\b/.test(src)) return src + '\n'
  if (!src) return `export default function ${name}() {\n  return null\n}\n`
  return `export default function ${name}() {\n  return (\n    <>\n${src}\n    </>\n  )\n}\n`
}

type ImportEntry = { def?: string; named: Map<string, string> }

class Imports {
  private mods = new Map<string, ImportEntry>()
  private used = new Set<string>(['Page', 'React'])

  /** Reserva un identificador local libre a partir de candidatos. */
  alloc(...candidates: string[]): string {
    for (const c of candidates) if (!this.used.has(c)) return this.used.add(c), c
    const base = candidates[candidates.length - 1]!
    for (let i = 2; ; i++) if (!this.used.has(`${base}${i}`)) return this.used.add(`${base}${i}`), `${base}${i}`
  }
  named(mod: string, imported: string, local: string) {
    const m: ImportEntry = this.mods.get(mod) ?? { named: new Map() }
    m.named.set(local, imported)
    this.mods.set(mod, m)
  }
  default(mod: string, local: string) {
    const m: ImportEntry = this.mods.get(mod) ?? { named: new Map() }
    m.def = local
    this.mods.set(mod, m)
  }
  render(): string {
    const entries = [...this.mods.entries()]
    const ext = entries.filter(([m]) => !m.startsWith('@/') && !m.startsWith('.')).sort(([a], [b]) => a.localeCompare(b))
    const local = entries.filter(([m]) => m.startsWith('@/') || m.startsWith('.')).sort(([a], [b]) => a.localeCompare(b))
    const line = ([mod, { def, named }]: (typeof entries)[number]) => {
      const n = [...named.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([loc, imp]) => (loc === imp ? loc : `${imp} as ${loc}`))
      const parts = [def, n.length ? `{ ${n.join(', ')} }` : null].filter(Boolean).join(', ')
      return `import ${parts} from "${mod}"`
    }
    return [ext.map(line).join('\n'), local.map(line).join('\n')].filter(Boolean).join('\n\n')
  }
}

export interface PageOptions {
  componentName?: string
  /** items a omitir (p. ej. `restrictedClosure(manifest)`): se reemplazan por un comentario y un aviso */
  exclude?: Map<string, ExclusionInfo>
}

export function generatePageSource(data: PuckData, manifest: ManifestLike, opts: PageOptions = {}): PageSource {
  data = migrarPuckData(data)
  const itemsById = new Map(manifest.items.map((i) => [i.id, i]))
  const imports = new Imports()
  const warnings: string[] = []
  const usedItems = new Map<string, { item: ManifestEntry; view: 'component' | 'demo' }>()
  const customComponents: CustomComponentFile[] = []
  const compNames = new Map<string, string>() // `${id}#${view}` → identificador local
  let iconName: string | null = null
  const icons = new Set<string>()
  const excluded = new Set<string>()

  const iconLocal = () => {
    if (!iconName) {
      iconName = imports.alloc('Icon', 'Iconify')
      imports.named('@iconify/react', 'Icon', iconName)
    }
    return iconName
  }

  const registryLocal = (item: ManifestEntry, view: 'component' | 'demo') => {
    const key = `${item.id}#${view}`
    const cached = compNames.get(key)
    if (cached) return cached
    const libP = pascalCase(item.library)
    const nameP = pascalCase(item.name)
    let local: string
    if (view === 'demo') {
      local = imports.alloc(`${nameP}Demo`, `${libP}${nameP}Demo`)
      imports.default(componentImportPath(item, item.demo!), local)
    } else {
      const exp = item.exportName === 'default' ? null : item.exportName
      local = imports.alloc(exp ?? nameP, `${libP}${exp ?? nameP}`)
      if (exp) imports.named(componentImportPath(item, item.files[0]!), exp, local)
      else imports.default(componentImportPath(item, item.files[0]!), local)
    }
    compNames.set(key, local)
    const prev = usedItems.get(`${item.id}#${view}`)
    if (!prev) usedItems.set(`${item.id}#${view}`, { item, view })
    return local
  }

  const nodesOf = (v: unknown): PuckNode[] =>
    Array.isArray(v) ? (v.filter((n) => n && typeof n === 'object' && typeof (n as PuckNode).type === 'string') as PuckNode[]) : []

  const emitNodes = (nodes: PuckNode[]): string[] => nodes.map(emitNode).filter((s) => s !== '')

  const emitSpec = (spec: SpecChild, props: Record<string, unknown>): string => {
    if (typeof spec === 'string') return jsxText(spec)
    if ('iconify' in spec) {
      const { icon, width, height, color, className } = spec.iconify
      icons.add(icon)
      return jsxElement(iconLocal(), [jsxAttr('icon', icon), jsxAttr('width', width), jsxAttr('height', height), jsxAttr('color', color), jsxAttr('className', className)], [])
    }
    const el = spec as ElementSpec
    const attrs = [
      ...Object.entries(el.attrs ?? {}).map(([k, v]) => jsxAttr(k, v)),
      jsxAttr('className', el.className),
      el.style && Object.keys(el.style).length ? `style={${JSON.stringify(el.style)}}` : null,
    ]
    const children = isVoidTag(el.tag) ? [] : el.slot ? emitNodes(nodesOf(props[el.slot])) : (el.children ?? []).map((c) => emitSpec(c, props))
    return jsxElement(el.tag, attrs, children)
  }

  const emitNode = (node: PuckNode): string => {
    const props = node.props ?? {}
    if (node.type === 'CustomJSX') {
      const name = imports.alloc(pascalCase(String(props.componentName || 'BloquePersonalizado')))
      const path = `src/components/custom/${name}.tsx`
      customComponents.push({ name, path, code: normalizeCustomCode(String(props.code ?? ''), name) })
      imports.default(`@/components/custom/${name}`, name)
      return `<${name} />`
    }
    const prim = PRIMITIVES_BY_NAME.get(node.type)
    if (prim?.spec) return emitSpec(prim.spec(props), props)

    const item = itemsById.get(node.type)
    if (!item) {
      warnings.push(`Componente desconocido "${node.type}": se omitió del código exportado.`)
      return `{/* Componente no disponible: ${node.type.replace(/\*\//g, '')} */}`
    }
    const ex = opts.exclude?.get(item.id)
    if (ex) {
      if (!excluded.has(item.id)) warnings.push(exclusionMessage(item.id, ex))
      excluded.add(item.id)
      return `{/* Componente omitido (licencia restringida): ${item.id.replace(/\*\//g, '')} */}`
    }
    if (item.status === 'broken') warnings.push(`${item.id} está marcado como "broken" en el registry; revisa que compile.`)
    const view = resolveView(item, props)
    const local = registryLocal(item, view)
    const wrap = fillWrapperClass(item, props)
    const out = view === 'demo' ? `<${local} />` : emitRegistryElement(item, local, props)
    return wrap ? jsxElement('div', [jsxAttr('className', wrap)], [out]) : out
  }

  const emitRegistryElement = (item: ManifestEntry, local: string, props: Record<string, unknown>): string => {
    const slots = new Set(slotKeys(item))
    const keys = [...new Set([...Object.keys(item.props), ...Object.keys(props)])]
    const attrs: (string | null)[] = []
    let children: string[] = []
    for (const k of keys) {
      if (INTERNAL_PROPS.has(k) || !(k in props)) continue
      const v = props[k]
      if (slots.has(k)) {
        const inner = emitNodes(nodesOf(v))
        if (k === 'children') children = inner
        else if (inner.length === 1 && inner[0]!.startsWith('<')) attrs.push(`${k}={${inner[0]}}`)
        else if (inner.length) attrs.push(`${k}={<>${inner.join('\n')}</>}`)
        continue
      }
      if (k === 'children') {
        if (typeof v === 'string') children = [jsxText(v)]
        continue
      }
      attrs.push(jsxAttr(k, v))
    }
    return jsxElement(local, attrs, children)
  }

  const content = [...nodesOf(data.content)]
  if (data.zones && Object.keys(data.zones).length) warnings.push('El proyecto usa zonas legacy (DropZone); solo se exporta el contenido principal y los slots.')
  const body = emitNodes(content)
  const name = opts.componentName ?? 'Page'
  const main = jsxElement('main', ['className="min-h-screen bg-background text-foreground"'], body)
  const head = imports.render()
  const code = `${head ? head + '\n\n' : ''}export default function ${name}() {\n  return (\n${main}\n  )\n}\n`
  return { code, items: [...usedItems.values()], customComponents, usesIconify: iconName !== null, icons: [...icons].sort(), excluded: [...excluded], warnings }
}
