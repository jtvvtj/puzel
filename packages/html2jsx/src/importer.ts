/**
 * Helper para importers HTML/CSS → item del registry (`items/<lib>/<name>`).
 *
 * Es TS puro (sin `node:fs`): construye el contenido de `item.json`, el `.tsx` y el
 * `styles.css`. Para escribirlo a disco usa `writeRegistryItem` de `@puzel/html2jsx/node`.
 */
import { convertHtml, type GeneratedProp, type PropBinding } from './html-to-jsx'
import { toRegistryProps } from './registry'
import { scopeCssDetailed } from './scope-css'
import { isPureTailwind } from './tailwind'
import { toComponentName } from './utils'

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/

export type LicenseKind = 'permissive' | 'attribution' | 'restricted'

export interface HtmlItemSource {
  url: string
  repo?: string
  license: string
  licenseKind: LicenseKind
  author?: string
  attribution?: string
}

export interface HtmlItemInput {
  /** kebab-case */
  library: string
  /** kebab-case, único dentro de la librería */
  name: string
  title: string
  description?: string
  /** Debe ser una categoría válida de `@puzel/registry` (`CATEGORIES`). */
  categories: string[]
  tags?: string[]
  html: string
  /** CSS externo (p. ej. el panel CSS de Uiverse). */
  css?: string
  source: HtmlItemSource
  /** Por defecto: PascalCase de `name`. */
  componentName?: string
  /** Nombre del archivo del componente (por defecto `component.tsx`). */
  fileName?: string
  /** Convierte el texto principal en prop (`true` → `text`). Por defecto `true`. */
  textProp?: boolean | string
  /** Bindings explícitos (texto/atributos) → props. */
  props?: PropBinding[]
  /** Añadir prop `className` (por defecto `true`). No se expone en `item.json`. */
  classNameProp?: boolean
  /** Clase de aislamiento; por defecto `puzel-<library>-<name>`. Solo se usa si hay CSS propio. */
  scopeClass?: string
  /** Forzar runtime; si no, se decide con `isPureTailwind`. */
  runtime?: 'react' | 'html-css'
  preview?: {
    height?: number
    layout?: 'centered' | 'fill' | 'padded'
    theme?: 'light' | 'dark' | 'both'
    background?: string
  }
  /** Generar `demo.tsx` (export default con el componente). Por defecto `false`. */
  demo?: boolean
  /** Fecha `YYYY-MM-DD`; por defecto hoy. */
  addedAt?: string
}

/** Forma (subconjunto) de `itemSchema` de @puzel/registry. */
export interface HtmlRegistryItemJson {
  name: string
  title: string
  description: string
  library: string
  categories: string[]
  tags: string[]
  platforms: ['web']
  runtime: 'react' | 'html-css'
  exportName: string
  files: string[]
  demo?: string
  css?: string
  dependencies: string[]
  registryDependencies: string[]
  props: Record<string, { type: 'text'; label: string; default: string }>
  defaultProps: Record<string, unknown>
  preview: { height: number; layout: 'centered' | 'fill' | 'padded'; theme: 'light' | 'dark' | 'both'; background?: string }
  source: HtmlItemSource
  status: 'untested'
  addedAt: string
}

export interface HtmlItemBuild {
  /** Carpeta relativa a `packages/registry`: `items/<library>/<name>`. */
  dir: string
  item: HtmlRegistryItemJson
  /** nombre de archivo → contenido (incluye `item.json`). */
  files: Record<string, string>
  props: GeneratedProp[]
  warnings: string[]
}

/** ¿El CSS tiene reglas sobre html/body/:root? (entonces el envoltorio necesita caja propia). */
export function cssTargetsRoot(css: string): boolean {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return /(^|[\s,{}>+~(])(html|body|:root|:host)(?![\w-])[^{};]*\{/i.test(noComments)
}

/** Construye (sin tocar disco) los archivos de un item del registry a partir de un snippet HTML/CSS. */
export function buildHtmlItem(input: HtmlItemInput): HtmlItemBuild {
  if (!KEBAB.test(input.library)) throw new Error(`library inválida (kebab-case): ${input.library}`)
  if (!KEBAB.test(input.name)) throw new Error(`name inválido (kebab-case): ${input.name}`)
  if (!input.categories.length) throw new Error(`${input.library}/${input.name}: falta al menos una categoría`)

  const warnings: string[] = []
  const componentName = toComponentName(input.componentName ?? input.name)
  const fileName = input.fileName ?? 'component.tsx'
  const externalCss = input.css ?? ''

  // 1ª pasada: extraer <style> embebidos para decidir el runtime con todo el CSS.
  const probe = convertHtml(input.html, { componentName, styleTags: 'extract' })
  const rawCss = [externalCss.trim(), probe.css.trim()].filter(Boolean).join('\n\n')
  const runtime = input.runtime ?? (rawCss.trim() ? 'html-css' : isPureTailwind(input.html) ? 'react' : 'html-css')

  const scopeClass = rawCss.trim() ? (input.scopeClass ?? `puzel-${input.library}-${input.name}`).replace(/^\./, '') : undefined
  const result = convertHtml(input.html, {
    componentName,
    styleTags: 'extract',
    textProp: input.props?.length ? false : (input.textProp ?? true),
    props: input.props,
    classNameProp: input.classNameProp ?? true,
    scopeClass,
    scopeWrapper: scopeClass && cssTargetsRoot(rawCss) ? 'block' : 'contents',
  })
  warnings.push(...result.warnings)

  let css = ''
  if (scopeClass) {
    try {
      css = scopeCssDetailed(rawCss, scopeClass, { renameKeyframes: true }).css.trim()
    } catch (e) {
      throw new Error(`${input.library}/${input.name}: CSS inválido (${(e as Error).message})`)
    }
  }

  const files: Record<string, string> = { [fileName]: result.code }
  if (css) files['styles.css'] = css + '\n'
  if (input.demo) {
    const mod = './' + fileName.replace(/\.(tsx|ts|jsx|js)$/, '')
    files['demo.tsx'] =
      `import { ${componentName} } from "${mod}"\n\n` +
      `export default function Demo() {\n  return <${componentName} />\n}\n`
  }

  const item: HtmlRegistryItemJson = {
    name: input.name,
    title: input.title,
    description: input.description ?? '',
    library: input.library,
    categories: [...input.categories],
    tags: input.tags ?? [],
    platforms: ['web'],
    runtime,
    exportName: componentName,
    files: [fileName],
    ...(input.demo ? { demo: 'demo.tsx' } : {}),
    ...(css ? { css: 'styles.css' } : {}),
    dependencies: [],
    registryDependencies: [],
    props: toRegistryProps(result.props),
    defaultProps: {},
    preview: {
      height: input.preview?.height ?? 320,
      layout: input.preview?.layout ?? 'centered',
      theme: input.preview?.theme ?? 'both',
      ...(input.preview?.background ? { background: input.preview.background } : {}),
    },
    source: { ...input.source },
    status: 'untested',
    addedAt: input.addedAt ?? new Date().toISOString().slice(0, 10),
  }
  files['item.json'] = JSON.stringify(item, null, 2) + '\n'

  return { dir: `items/${input.library}/${input.name}`, item, files, props: result.props, warnings }
}
