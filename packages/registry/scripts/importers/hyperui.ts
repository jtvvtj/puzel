/**
 * Importer de HyperUI (github.com/markmead/hyperui, MIT) — componentes HTML + Tailwind v4.
 *
 * Sin clonar: lista el árbol con `gh api …/git/trees/main?recursive=1` y baja cada
 * `public/examples/<colección>/<grupo>/<n>(-dark).html` por raw. Si existe la variante
 * `-dark` se usa esa (es la misma pieza con clases `dark:` extra, así el item sigue el tema
 * del libro). Los títulos salen del frontmatter de `src/content/collection/**.mdx`.
 *
 * Se descartan los ejemplos con `<script>` propio (charts con Chart.js, etc.). Cada snippet
 * pasa por `@puzel/html2jsx` (`buildHtmlItem`) y el TSX se typechequea en memoria.
 *
 * Uso: tsx scripts/importers/hyperui.ts [--dry] [--force] [--only application/accordions,…]
 */
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import {
  assertDisk,
  fetchText,
  fixAriaNumbers,
  spanishDemo,
  textBindings,
  ghTree,
  makeTypechecker,
  pool,
  typecheckBuilds,
  writeBuilds,
  writeLibraryFiles,
} from './html-tw-common'

const LIB = 'hyperui'
const REPO = 'markmead/hyperui'
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')
const onlyArg = args[args.indexOf('--only') + 1]
const ONLY = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null

/** grupo → [etiqueta en español, categorías] */
const GROUPS: Record<string, [string, string[]]> = {
  'application/accordions': ['Acordeón', ['faq', 'list']],
  'application/badges': ['Badge', ['badge']],
  'application/breadcrumbs': ['Migas de pan', ['navigation']],
  'application/button-groups': ['Grupo de botones', ['button']],
  'application/checkboxes': ['Checkbox', ['input', 'toggle']],
  'application/details-list': ['Lista de detalles', ['list']],
  'application/dividers': ['Divisor', ['layout']],
  'application/dropdown': ['Desplegable', ['menu']],
  'application/empty-states': ['Estado vacío', ['feedback']],
  'application/file-uploaders': ['Subida de archivos', ['input', 'form']],
  'application/filters': ['Filtros', ['form', 'input']],
  'application/grids': ['Grid', ['layout']],
  'application/inputs': ['Campo de texto', ['input']],
  'application/loaders': ['Loader', ['loader']],
  'application/media': ['Media', ['media']],
  'application/modals': ['Modal', ['dialog']],
  'application/pagination': ['Paginación', ['navigation']],
  'application/progress-bars': ['Barra de progreso', ['feedback']],
  'application/quantity-inputs': ['Selector de cantidad', ['input']],
  'application/radio-groups': ['Grupo de radios', ['input', 'form']],
  'application/range-inputs': ['Rango', ['input']],
  'application/selects': ['Select', ['input']],
  'application/side-menu': ['Menú lateral', ['navigation', 'menu']],
  'application/skip-links': ['Enlace de salto', ['navigation']],
  'application/stats': ['Estadísticas', ['dashboard', 'card']],
  'application/steps': ['Pasos', ['navigation']],
  'application/tables': ['Tabla', ['table']],
  'application/tabs': ['Pestañas', ['tabs']],
  'application/textareas': ['Área de texto', ['input']],
  'application/timelines': ['Línea de tiempo', ['list']],
  'application/toasts': ['Toast', ['feedback']],
  'application/toggles': ['Interruptor', ['toggle']],
  'application/vertical-menu': ['Menú vertical', ['navigation', 'menu']],
  'marketing/announcements': ['Anuncio', ['cta']],
  'marketing/banners': ['Banner', ['hero']],
  'marketing/blog-cards': ['Tarjeta de blog', ['card']],
  'marketing/buttons': ['Botón', ['button']],
  'marketing/cards': ['Tarjeta', ['card']],
  'marketing/carts': ['Carrito', ['card', 'list']],
  'marketing/contact-forms': ['Formulario de contacto', ['form']],
  'marketing/ctas': ['CTA', ['cta']],
  'marketing/empty-content': ['Contenido vacío', ['feedback']],
  'marketing/faqs': ['FAQ', ['faq']],
  'marketing/feature-grids': ['Grid de características', ['feature']],
  'marketing/footers': ['Footer', ['footer']],
  'marketing/headers': ['Header', ['navigation']],
  'marketing/logo-clouds': ['Nube de logos', ['feature']],
  'marketing/newsletter-signup': ['Newsletter', ['form', 'cta']],
  'marketing/polls': ['Encuesta', ['form']],
  'marketing/pricing': ['Precios', ['pricing']],
  'marketing/product-cards': ['Tarjeta de producto', ['card']],
  'marketing/product-collections': ['Colección de productos', ['list', 'card']],
  'marketing/sections': ['Sección', ['feature', 'layout']],
  'marketing/stats': ['Estadísticas', ['feature']],
  'marketing/team-sections': ['Equipo', ['feature']],
  'marketing/testimonials': ['Testimonios', ['testimonial']],
  'neobrutalism/accordions': ['Acordeón neobrutalista', ['faq']],
  'neobrutalism/alerts': ['Alerta neobrutalista', ['feedback']],
  'neobrutalism/badges': ['Badge neobrutalista', ['badge']],
  'neobrutalism/buttons': ['Botón neobrutalista', ['button']],
  'neobrutalism/cards': ['Tarjeta neobrutalista', ['card']],
  'neobrutalism/checkboxes': ['Checkbox neobrutalista', ['input', 'toggle']],
  'neobrutalism/inputs': ['Campo neobrutalista', ['input']],
  'neobrutalism/progress-bars': ['Progreso neobrutalista', ['feedback']],
  'neobrutalism/selects': ['Select neobrutalista', ['input']],
  'neobrutalism/tabs': ['Pestañas neobrutalistas', ['tabs']],
  'neobrutalism/textareas': ['Área de texto neobrutalista', ['input']],
  'templates/analytics-dashboard': ['Plantilla dashboard', ['dashboard']],
  'templates/portfolio': ['Plantilla portfolio', ['layout']],
  'templates/saas-landing-page': ['Plantilla landing SaaS', ['layout', 'hero']],
  'templates/storefront': ['Plantilla tienda', ['layout']],
  'templates/support-inbox': ['Plantilla bandeja de soporte', ['dashboard']],
}

/** Grupos que son secciones de página completa → preview `fill`. */
const FILL = /^(marketing\/(announcements|banners|ctas|feature-grids|footers|headers|logo-clouds|sections|stats|team-sections|testimonials|pricing|faqs|contact-forms|newsletter-signup|product-collections)|templates\/)/

interface MdxEntry {
  title: string
  description?: string
}

/** Frontmatter `components:` → lista ordenada de títulos (acepta `- title:` y `- { title: … }`). */
function parseMdx(text: string): { title: string; description: string; components: MdxEntry[] } {
  const fm = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? ''
  const unq = (s: string) => s.trim().replace(/^['"]|['"]$/g, '').replace(/\\'/g, "'")
  const title = unq(/^title:\s*(.+)$/m.exec(fm)?.[1] ?? '')
  const description = unq(/^description:\s*(.+)$/m.exec(fm)?.[1] ?? '')
  const comps: MdxEntry[] = []
  const block = fm.split(/^components:\s*$/m)[1] ?? ''
  for (const line of block.split('\n')) {
    if (/^\S/.test(line)) break
    const inline = /^\s*-\s*\{(.*)\}\s*$/.exec(line)
    if (inline) {
      const t = /title:\s*('(?:[^'\\]|\\.)*'|"[^"]*"|[^,}]+)/.exec(inline[1]!)?.[1]
      const d = /description:\s*('(?:[^'\\]|\\.)*'|"[^"]*"|[^,}]+)/.exec(inline[1]!)?.[1]
      comps.push({ title: t ? unq(t) : '', description: d ? unq(d) : undefined })
      continue
    }
    const t = /^\s*-\s*title:\s*(.+)$/.exec(line)
    if (t) {
      comps.push({ title: unq(t[1]!) })
      continue
    }
    const d = /^\s+description:\s*(.+)$/.exec(line)
    if (d && comps.length) comps[comps.length - 1]!.description = unq(d[1]!)
  }
  return { title, description, components: comps }
}

/** Extrae el `<body>` como un `<div>` envoltorio con las clases de ancho del body. */
function extractBody(doc: string): { html: string; bodyClass: string } | null {
  const m = /<body([^>]*)>([\s\S]*?)<\/body>/i.exec(doc)
  if (!m) return null
  const bodyClass = /class\s*=\s*"([^"]*)"/.exec(m[1]!)?.[1] ?? ''
  return { html: m[2]!.trim(), bodyClass }
}

function reject(html: string): string | null {
  if (!html.trim()) return 'html vacío'
  if (/<script/i.test(html)) return 'script'
  if (/\son[a-z]+\s*=/i.test(html)) return 'manejador inline'
  if (/<(iframe|object|embed|link)\b/i.test(html)) return 'elemento externo'
  if (/x-data|v-if|@click|\{\{/.test(html)) return 'plantilla'
  if (html.length > 120000) return 'html grande'
  return null
}

async function main() {
  assertDisk()
  await writeLibraryFiles(
    {
      library: LIB,
      title: 'HyperUI',
      url: 'https://www.hyperui.dev',
      repo: 'https://github.com/markmead/hyperui',
      license: 'MIT',
      licenseKind: 'permissive',
      notes:
        'Componentes HTML + Tailwind CSS v4 de HyperUI (aplicación, marketing, neobrutalismo y plantillas), convertidos a JSX con @puzel/html2jsx. Se omiten los ejemplos que dependen de JavaScript propio (gráficos con Chart.js).',
    },
    RAW + 'LICENSE',
    /MIT License[\s\S]*Mark Mead/,
    DRY,
  )

  console.log('Listando el árbol de markmead/hyperui…')
  const tree = ghTree(REPO, 'main')
  const htmlFiles = new Set(tree.filter((p) => p.startsWith('public/examples/') && p.endsWith('.html')))
  const today = new Date().toISOString().slice(0, 10)
  const rejects: Record<string, number> = {}
  const bump = (w: string) => (rejects[w] = (rejects[w] ?? 0) + 1)
  const builds: HtmlItemBuild[] = []

  const groups = Object.keys(GROUPS).filter((g) => !ONLY || ONLY.has(g))
  for (const g of new Set([...htmlFiles].map((p) => p.split('/').slice(2, 4).join('/')))) {
    if (!GROUPS[g] && !g.startsWith('blog/')) console.warn(`⚠ grupo sin mapear: ${g}`)
  }

  await pool(groups, 4, async (group) => {
    const [label, categories] = GROUPS[group]!
    const mdx = await fetchText(`${RAW}src/content/collection/${group}.mdx`)
    const meta = mdx ? parseMdx(mdx) : { title: group, description: '', components: [] }
    const nums = [...htmlFiles]
      .filter((p) => p.startsWith(`public/examples/${group}/`))
      .map((p) => /\/(\d+)(-dark)?\.html$/.exec(p)?.[1])
      .filter((n): n is string => !!n)
    const uniq = [...new Set(nums)].map(Number).sort((a, b) => a - b)
    await pool(uniq, 6, async (n) => {
      const darkPath = `public/examples/${group}/${n}-dark.html`
      const path = htmlFiles.has(darkPath) ? darkPath : `public/examples/${group}/${n}.html`
      const doc = await fetchText(RAW + path)
      if (!doc) return bump('descarga')
      const body = extractBody(doc)
      if (!body) return bump('sin body')
      const why = reject(body.html)
      if (why) return bump(why)
      const entry = meta.components[n - 1]
      const groupSlug = group.split('/')[1]!
      const prefix = group.startsWith('neobrutalism/')
        ? `neo-${groupSlug}`
        : group.startsWith('templates/')
          ? `template-${groupSlug}`
          : group === 'marketing/stats'
            ? 'marketing-stats'
            : groupSlug
      const name = `${prefix}-${n}`
      // Envoltorio: conserva el ancho máximo / centrado del body (sin padding ni fondo de página).
      const wrapClass = body.bodyClass
        .split(/\s+/)
        .filter((c) => /^(mx-auto|max-w-|w-|grid|flex|space-|gap-|items-|justify-)/.test(c))
        .concat('w-full')
        .join(' ')
      const html = `<div class="${wrapClass}">\n${body.html}\n</div>`
      const fill = FILL.test(group) || !/max-w-/.test(body.bodyClass)
      const compTitle = entry?.title?.trim()
      try {
        const build = buildHtmlItem({
          library: LIB,
          name,
          title: compTitle ? `${label}: ${compTitle}` : `${label} ${n}`,
          description: `${label} de HyperUI (${meta.title}). ${entry?.description ?? compTitle ?? meta.description}`.trim(),
          categories,
          tags: ['hyperui', 'tailwind', group.split('/')[0]!, groupSlug],
          html,
          fileName: `${name}.tsx`,
          runtime: 'react',
          props: textBindings(html),
          demo: true,
          source: {
            url: `https://www.hyperui.dev/components/${group}`,
            repo: 'https://github.com/markmead/hyperui',
            license: 'MIT',
            licenseKind: 'permissive',
            author: 'Mark Mead',
          },
          preview: { height: fill ? 560 : 360, layout: fill ? 'fill' : 'centered', theme: 'both' },
          addedAt: today,
        })
        if (build.warnings.some((w) => /manejador|peligrosa|<script>|<link>/.test(w))) return bump('aviso html2jsx')
        builds.push(spanishDemo(fixAriaNumbers(build)))
      } catch (e) {
        bump('conversión')
        if (process.env.PUZEL_DEBUG || process.env.TGH_DEBUG) console.warn(name, (e as Error).message)
      }
    })
  })

  builds.sort((a, b) => a.item.name.localeCompare(b.item.name))
  const tcRejected: string[] = []
  const ok = typecheckBuilds(builds, makeTypechecker(), tcRejected)
  if (tcRejected.length) rejects['typecheck'] = tcRejected.length
  const { written, skipped } = writeBuilds(ok, { force: FORCE, dry: DRY })
  console.log(`HyperUI: ${ok.length} válidos · escritos ${written} · ya existían ${skipped}`)
  console.log('Rechazos:', JSON.stringify(rejects), tcRejected.length ? `typecheck: ${tcRejected.join(', ')}` : '')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
