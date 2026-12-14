import { z } from 'zod'

/**
 * Contrato de cada componente del libro.
 * Se guarda en `items/<library>/<name>/item.json`. Inspirado en shadcn `registry-item.json`
 * (https://ui.shadcn.com/schema/registry-item.json) + bloque `meta` propio.
 */

export const CATEGORIES = [
  'button',
  'card',
  'text-animation',
  'background',
  'effect',
  'loader',
  'input',
  'form',
  'toggle',
  'navigation',
  'hero',
  'feature',
  'pricing',
  'testimonial',
  'footer',
  'cta',
  'faq',
  'dialog',
  'menu',
  'tabs',
  'table',
  'chart',
  'dashboard',
  'auth',
  'layout',
  'list',
  'media',
  'carousel',
  'badge',
  'avatar',
  'feedback',
  'cursor',
  'scroll',
  '3d',
  'icon',
  'mobile-screen',
  'misc',
] as const
export type Category = (typeof CATEGORIES)[number]

export const LICENSE_KINDS = ['permissive', 'attribution', 'restricted'] as const

/** Campo editable (playground del libro + panel del canvas). Mapea 1:1 a campos de Puck. */
export const propFieldSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), label: z.string().optional(), default: z.string().optional() }),
  z.object({ type: z.literal('textarea'), label: z.string().optional(), default: z.string().optional() }),
  z.object({ type: z.literal('number'), label: z.string().optional(), default: z.number().optional(), min: z.number().optional(), max: z.number().optional(), step: z.number().optional() }),
  z.object({ type: z.literal('boolean'), label: z.string().optional(), default: z.boolean().optional() }),
  z.object({ type: z.literal('color'), label: z.string().optional(), default: z.string().optional() }),
  z.object({
    type: z.literal('select'),
    label: z.string().optional(),
    options: z.array(z.union([z.string(), z.object({ label: z.string(), value: z.union([z.string(), z.number()]) })])).min(1),
    default: z.union([z.string(), z.number()]).optional(),
  }),
  /** Zona donde se pueden soltar otros componentes en el canvas (children u otra prop ReactNode). */
  z.object({ type: z.literal('slot'), label: z.string().optional() }),
])
export type PropField = z.infer<typeof propFieldSchema>

export const itemSchema = z.object({
  /** kebab-case, único dentro de la librería */
  name: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(1),
  description: z.string().default(''),
  library: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  categories: z.array(z.enum(CATEGORIES)).min(1),
  tags: z.array(z.string()).default([]),
  platforms: z.array(z.enum(['web', 'mobile'])).default(['web']),
  /**
   * react       → `component.tsx` (export nombrado = exportName) estilado con Tailwind v4 / CSS propio.
   * html-css    → convertido a JSX igual, pero su CSS vive en `styles.css` y se inyecta aislado.
   * react-native→ se renderiza vía react-native-web.
   */
  runtime: z.enum(['react', 'html-css', 'react-native']).default('react'),
  exportName: z.string().min(1),
  /** Archivos del componente, relativos a la carpeta del item. El primero es el principal. */
  files: z.array(z.string()).min(1),
  /** `demo.tsx` opcional: export default que muestra el componente con contenido de ejemplo. */
  demo: z.string().optional(),
  /** CSS crudo aislado (solo se inyecta en el iframe de este componente y en el export). Típico de html-css. */
  css: z.string().optional(),
  /**
   * CSS con directivas Tailwind v4 (@theme inline, @keyframes, @utility) que se compila
   * globalmente junto al resto (ej. animaciones de Magic UI). Archivo relativo, ej. "theme.css".
   */
  tailwindCss: z.string().optional(),
  /** npm deps que necesita (para el package.json exportado). */
  dependencies: z.array(z.string()).default([]),
  /** otros items del registry que importa, como "<library>/<name>" */
  registryDependencies: z.array(z.string()).default([]),
  /** Props editables. */
  props: z.record(z.string(), propFieldSchema).default({}),
  /** Props por defecto al soltarlo en el canvas (se mezclan con los `default` de props). */
  defaultProps: z.record(z.string(), z.unknown()).default({}),
  preview: z
    .object({
      height: z.number().default(320),
      /** centered: centrado con padding · fill: ocupa todo (backgrounds, heros) */
      layout: z.enum(['centered', 'fill', 'padded']).default('centered'),
      theme: z.enum(['light', 'dark', 'both']).default('both'),
      background: z.string().optional(),
    })
    .default({ height: 320, layout: 'centered', theme: 'both' }),
  source: z.object({
    url: z.string().url(),
    repo: z.string().url().optional(),
    license: z.string(), // SPDX o nombre ("MIT", "MIT+Commons-Clause", "Aceternity")
    licenseKind: z.enum(LICENSE_KINDS),
    author: z.string().optional(),
    attribution: z.string().optional(),
  }),
  /** smoke test: ok | broken (oculto del libro) | untested */
  status: z.enum(['ok', 'broken', 'untested']).default('untested'),
  smokeError: z.string().optional(),
  addedAt: z.string().optional(),
})
export type Item = z.infer<typeof itemSchema>
export type ItemInput = z.input<typeof itemSchema>

export const libraryLicenseSchema = z.object({
  library: z.string(),
  title: z.string(),
  url: z.string().url(),
  repo: z.string().url().optional(),
  license: z.string(),
  licenseKind: z.enum(LICENSE_KINDS),
  notes: z.string().optional(),
  /**
   * `vendored` (por defecto): el código vive en el repo. `download`: la licencia prohíbe redistribuirlo; el repo
   * lleva solo las fichas (item.json) y cada usuario baja el código desde la fuente oficial del autor
   * (`pnpm registry:fetch <librería>` o el botón «Descargar librería» del Studio).
   */
  distribution: z.enum(['vendored', 'download']).optional(),
  /** invitación a descargarla en el Studio (solo `download`) */
  download: z
    .object({
      /** importer que baja y adapta el código (scripts/importers/<importer>.ts) */
      importer: z.string(),
      /** fuente oficial de la que se descarga */
      registry: z.string().url(),
      /** frase corta para la tarjeta */
      tagline: z.string(),
      /** qué trae (animaciones, fondos, texto animado…) */
      highlights: z.array(z.string()).optional(),
      /** página del autor para la vista previa en vivo */
      showcase: z.string().url(),
    })
    .optional(),
})
export type LibraryInfo = z.infer<typeof libraryLicenseSchema>

/** Entrada del manifest compilado (sin código, liviano para el libro). */
export type ManifestEntry = Item & {
  id: string // "<library>/<name>"
  dir: string // "items/<library>/<name>"
  /** librería `download` sin descargar: hay ficha pero no código (oculta del libro hasta descargarla) */
  remote?: true
}

/** Se puede mostrar y usar: no está rota y su código está en la máquina. */
export const isUsable = (i: { status: string; remote?: true }) => i.status !== 'broken' && !i.remote
export type Manifest = {
  generatedAt: string
  libraries: LibraryInfo[]
  items: ManifestEntry[]
}

/**
 * Entrada del índice liviano del libro (`dist/manifest-index.json`): solo lo que necesitan la grilla,
 * la búsqueda y ⌘K. El detalle completo va por librería en `dist/manifest/<library>.json`.
 */
export type ManifestIndexEntry = Pick<
  ManifestEntry,
  'id' | 'library' | 'name' | 'title' | 'description' | 'tags' | 'categories' | 'status' | 'platforms' | 'addedAt' | 'remote'
> & {
  source: Pick<ManifestEntry['source'], 'license' | 'licenseKind'>
  hasDemo: boolean
  hasProps: boolean
}
export type ManifestIndex = {
  generatedAt: string
  libraries: LibraryInfo[]
  items: ManifestIndexEntry[]
}

export const INDEX_DESCRIPTION_MAX = 120

export function toIndexEntry(e: ManifestEntry): ManifestIndexEntry {
  const desc = e.description ?? ''
  return {
    id: e.id,
    library: e.library,
    name: e.name,
    title: e.title,
    description: desc.length > INDEX_DESCRIPTION_MAX ? `${desc.slice(0, INDEX_DESCRIPTION_MAX - 1).trimEnd()}…` : desc,
    tags: e.tags,
    categories: e.categories,
    status: e.status,
    platforms: e.platforms,
    addedAt: e.addedAt,
    ...(e.remote && { remote: true as const }),
    source: { license: e.source.license, licenseKind: e.source.licenseKind },
    hasDemo: !!e.demo,
    hasProps: Object.keys(e.props ?? {}).length > 0,
  }
}

/** Separa el manifest en índice liviano + detalle por librería. */
export function splitManifest(m: Manifest): { index: ManifestIndex; byLibrary: Map<string, ManifestEntry[]> } {
  const byLibrary = new Map<string, ManifestEntry[]>()
  for (const i of m.items) {
    const list = byLibrary.get(i.library) ?? []
    list.push(i)
    byLibrary.set(i.library, list)
  }
  return { index: { generatedAt: m.generatedAt, libraries: m.libraries, items: m.items.map(toIndexEntry) }, byLibrary }
}
