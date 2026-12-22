/**
 * Importer de Mamba UI (github.com/Microwawe/mamba-ui, MIT) — plantillas Angular + Tailwind v3.
 *
 * Sin clonar: árbol vía `gh api` + cada `*.component.html` por raw. Cada plantilla Angular se
 * "aplana" a HTML estático antes de pasar por `@puzel/html2jsx`:
 * - `[ngClass]="['bg' + default, 'hover:text' + primary]"` → clases del tema claro + `dark:` del
 *   tema oscuro (paleta de `ThemeService`, color primario violeta por defecto), así el item
 *   sigue el tema del libro.
 * - `*ngFor` sobre arrays literales (`[1, 2, 3]`) se expande, sustituyendo `{{ i }}`.
 * - `[routerLink]` → `href="#"`; se quitan `(eventos)`, `#refs`, `[attr]`.
 * - Imágenes de source.unsplash.com (servicio cerrado) → picsum.photos con el mismo tamaño.
 * - Clases Tailwind v3 → v4 (`upgradeTailwindClasses`) y `.container` centrado como en su config.
 * Se descartan las plantillas con datos dinámicos (`{{ x.y }}`, `*ngFor` sobre propiedades).
 *
 * Uso: tsx scripts/importers/mamba.ts [--dry] [--force]
 */
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import {
  assertDisk,
  fetchText,
  fixAriaNumbers,
  ghTree,
  makeTypechecker,
  pool,
  spanishDemo,
  textBindings,
  typecheckBuilds,
  upgradeTailwindClasses,
  writeBuilds,
  writeLibraryFiles,
} from './html-tw-common'

const LIB = 'mamba'
const REPO = 'Microwawe/mamba-ui'
const RAW = `https://raw.githubusercontent.com/${REPO}/master/`

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')

/** Variables del tema de Mamba: [claro, oscuro] (ThemeService.setNewTheme, primario violeta). */
const THEME: Record<string, [string, string]> = {
  plain: ['-gray-400', '-gray-600'],
  plainInv: ['-gray-600', '-gray-400'],
  neutral: ['-gray-300', '-gray-700'],
  neutralInv: ['-gray-700', '-gray-300'],
  default: ['-gray-100', '-gray-800'],
  defaultInv: ['-gray-800', '-gray-100'],
  contrast: ['-gray-50', '-gray-900'],
  contrastInv: ['-gray-900', '-gray-50'],
  primaryLight: ['-violet-500', '-violet-300'],
  primary: ['-violet-600', '-violet-400'],
  primaryAlt: ['-violet-400', '-violet-600'],
  primaryDark: ['-violet-700', '-violet-500'],
}

/** grupo → [etiqueta, categorías, fill] */
const GROUPS: Record<string, [string, string[], boolean?]> = {
  article: ['Artículo', ['layout'], true],
  avatar: ['Avatar', ['avatar']],
  banner: ['Banner', ['cta'], true],
  blog: ['Blog', ['card', 'list'], true],
  breadcrumb: ['Migas de pan', ['navigation']],
  button: ['Botón', ['button']],
  'call-to-action': ['CTA', ['cta'], true],
  card: ['Tarjeta', ['card']],
  carousel: ['Carrusel', ['carousel', 'media'], true],
  contact: ['Contacto', ['form'], true],
  error: ['Página de error', ['feedback'], true],
  faq: ['FAQ', ['faq'], true],
  feature: ['Características', ['feature'], true],
  footer: ['Footer', ['footer'], true],
  form: ['Formulario', ['form'], true],
  gallery: ['Galería', ['media'], true],
  header: ['Header', ['navigation'], true],
  hero: ['Hero', ['hero'], true],
  input: ['Campo', ['input']],
  loading: ['Carga', ['loader']],
  login: ['Login', ['auth', 'form']],
  modal: ['Modal', ['dialog']],
  news: ['Noticias', ['list', 'card'], true],
  pagination: ['Paginación', ['navigation']],
  pricing: ['Precios', ['pricing'], true],
  profile: ['Perfil', ['card', 'avatar']],
  review: ['Reseña', ['testimonial', 'card']],
  'shopping-cart': ['Carrito', ['card', 'list']],
  sidebar: ['Barra lateral', ['navigation', 'menu']],
  'skeleton-loader': ['Skeleton', ['loader']],
  slider: ['Slider', ['input']],
  snackbar: ['Snackbar', ['feedback']],
  stats: ['Estadísticas', ['feature', 'dashboard'], true],
  steps: ['Pasos', ['navigation']],
  table: ['Tabla', ['table']],
  tabs: ['Pestañas', ['tabs']],
  team: ['Equipo', ['feature'], true],
  testimonial: ['Testimonios', ['testimonial'], true],
  timeline: ['Línea de tiempo', ['list']],
  toggle: ['Interruptor', ['toggle']],
  weather: ['Clima', ['card']],
  business: ['Plantilla de negocio', ['layout', 'hero'], true],
  portfolio: ['Plantilla de portfolio', ['layout', 'hero'], true],
}

/* ───────────────────────── aplanado de la plantilla Angular ───────────────────────── */

function resolveNgClass(expr: string): string | null {
  const e = expr.trim()
  const items = e.startsWith('[') ? e.slice(1, -1).split(',') : [e]
  const classes: string[] = []
  for (const raw of items) {
    const it = raw.trim()
    if (!it) continue
    const m = /^'([^']*)'\s*\+\s*([A-Za-z]+)$/.exec(it)
    if (m) {
      const vals = THEME[m[2]!]
      if (!vals) return null
      const prefix = m[1]!
      const idx = prefix.lastIndexOf(':')
      const variant = idx >= 0 ? prefix.slice(0, idx + 1) : ''
      classes.push(prefix + vals[0], `dark:${variant}${prefix.slice(variant.length)}${vals[1]}`)
      continue
    }
    const lit = /^'([^']*)'$/.exec(it)
    if (lit) {
      classes.push(lit[1]!)
      continue
    }
    if (it === 'prose') {
      classes.push('prose', 'dark:prose-invert')
      continue
    }
    return null
  }
  return classes.join(' ')
}

/** Une `[ngClass]` con el `class` del mismo tag. Devuelve null si alguna expresión no se puede resolver. */
function flattenNgClass(html: string): string | null {
  let failed = false
  const out = html.replace(/<([a-zA-Z][\w-]*)(\s[^<>]*?)?(\/?)>/g, (tag, name: string, attrs: string | undefined, selfClose: string) => {
    if (!attrs || !attrs.includes('[ngClass]')) return tag
    let extra = ''
    let a = attrs.replace(/\s\[ngClass\]="([^"]*)"/g, (_, expr: string) => {
      if (expr.trim().startsWith('{')) return '' // condicional ({'x': i == 2}): se omite
      const r = resolveNgClass(expr)
      if (r === null) failed = true
      else extra += ' ' + r
      return ''
    })
    if (/\sclass="/.test(a)) a = a.replace(/\sclass="([^"]*)"/, (_, c: string) => ` class="${(c + extra).trim()}"`)
    else if (extra.trim()) a = ` class="${extra.trim()}"` + a
    return `<${name}${a}${selfClose}>`
  })
  return failed ? null : out
}

/** Encuentra el elemento completo que empieza en `start` (posición de `<`). */
function elementEnd(html: string, start: number, tag: string): number {
  const re = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*?(/?)>`, 'gi')
  re.lastIndex = start
  let depth = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    if (m[1]) depth--
    else if (!m[2]) depth++
    if (depth === 0) return m.index + m[0].length
  }
  return -1
}

/** Expande `*ngFor="let x of [1, 2, 3]; let i = index"` repitiendo el elemento. */
function expandNgFor(html: string): string | null {
  for (let guard = 0; guard < 50; guard++) {
    const m = /\s\*ngFor="let (\w+) of \[([\d,\s]+)\](?:;\s*let (\w+) = index)?"/.exec(html)
    if (!m) break
    const open = html.lastIndexOf('<', m.index)
    const tag = /^<([a-zA-Z][\w-]*)/.exec(html.slice(open))?.[1]
    if (!tag) return null
    const end = elementEnd(html, open, tag)
    if (end < 0) return null
    const el = html.slice(open, end).replace(m[0], '')
    const values = m[2]!.split(',').map((v) => v.trim())
    const copies = values.map((v, i) => {
      let c = el.replace(new RegExp(`\\{\\{\\s*${m[1]}\\s*\\}\\}`, 'g'), v)
      if (m[3]) c = c.replace(new RegExp(`\\{\\{\\s*${m[3]}\\s*\\}\\}`, 'g'), String(i))
      return c
    })
    html = html.slice(0, open) + copies.join('\n') + html.slice(end)
  }
  return html
}

let imgSeed = 0
function fixImages(html: string): string {
  return html.replace(/https?:\/\/source\.unsplash\.com\/(?:random\/)?(?:(\d+)x(\d+))?[^"')\s]*/g, (_, w?: string, h?: string) => {
    imgSeed++
    return `https://picsum.photos/seed/mamba${imgSeed}/${w ?? 640}/${h ?? 480}`
  }).replace(/(src=")(assets\/[^"]+)"/g, (_, a: string, p: string) => `${a}https://cdn.jsdelivr.net/gh/${REPO}@master/src/${p}"`)
}

function flatten(tpl: string): { html?: string; why?: string } {
  let html = tpl.replace(/<!--[\s\S]*?-->/g, '')
  if (/<(router-outlet|custom-|ng-template|ng-content)/.test(html)) return { why: 'componente angular' }
  const exp = expandNgFor(html)
  if (exp === null) return { why: 'ngFor' }
  html = exp
  if (/\*ng(For|If|Switch)/.test(html)) return { why: 'ngFor/ngIf dinámico' }
  if (/\{\{/.test(html)) return { why: 'interpolación' }
  const flat = flattenNgClass(html)
  if (flat === null) return { why: 'ngClass no resuelto' }
  let leftover = false
  html = flat.replace(/<([a-zA-Z][\w-]*)(\s[^<>]*?)?(\/?)>/g, (tag, name: string, attrs: string | undefined, sc: string) => {
    if (!attrs) return tag
    const a = attrs
      .replace(/\s\[routerLink\]="[^"]*"/g, ' href="#"')
      .replace(/\s\[routerLinkActive(Options)?\]="[^"]*"/g, '')
      .replace(/\srouterLinkActive="[^"]*"/g, '')
      .replace(/\s\([\w.]+\)="[^"]*"/g, '')
      .replace(/\s#\w+(="[^"]*")?/g, '')
      .replace(/\s\[[\w.]+\]="[^"]*"/g, '')
    if (/\s[[(*#]/.test(a.replace(/"[^"]*"/g, '""'))) leftover = true
    return `<${name}${a}${sc}>`
  })
  if (leftover) return { why: 'binding restante' }
  html = fixImages(html).replace(/enable-background\s*:[^;"]*;?/g, "")
  html = upgradeTailwindClasses(html, { container: true, defaultBorder: 'border-gray-200 dark:border-gray-700' })
  return { html: html.trim() }
}

/* ───────────────────────── main ───────────────────────── */

async function main() {
  assertDisk()
  await writeLibraryFiles(
    {
      library: LIB,
      title: 'Mamba UI',
      url: 'https://mambaui.com',
      repo: 'https://github.com/Microwawe/mamba-ui',
      license: 'MIT',
      licenseKind: 'permissive',
      notes:
        'Componentes y plantillas de Mamba UI (Angular + Tailwind v3) aplanados a HTML estático y convertidos a JSX con @puzel/html2jsx. Tema claro/oscuro con la paleta original (primario violeta) vía clases dark:, clases portadas a Tailwind v4.',
    },
    RAW + 'LICENSE.md',
    /MIT License[\s\S]*Mamba UI/,
    DRY,
  )

  console.log('Listando el árbol de Microwawe/mamba-ui…')
  const files = ghTree(REPO, 'master').filter((p) =>
    /^src\/app\/(components|templates)\/[^/]+\/[^/]+\/[^/]+\.component\.html$/.test(p),
  )
  const today = new Date().toISOString().slice(0, 10)
  const rejects: Record<string, number> = {}
  const bump = (w: string) => (rejects[w] = (rejects[w] ?? 0) + 1)
  const builds: HtmlItemBuild[] = []

  // Orden estable para que las semillas de imagen sean deterministas.
  files.sort()
  const tpls = await pool(files, 8, (p) => fetchText(RAW + p))
  files.forEach((path, k) => {
    const tpl = tpls[k]
    if (!tpl) return bump('descarga')
    const [, kind, group, leaf] = /^src\/app\/(components|templates)\/([^/]+)\/([^/]+)\//.exec(path)!
    const meta = GROUPS[group!]
    if (!meta) {
      console.warn(`⚠ grupo sin mapear: ${group}`)
      return bump('grupo')
    }
    const [label, categories, fill] = meta
    const num = /(\d+)$/.exec(leaf!)?.[1] ?? '1'
    const name = `${group}-${num}`
    const flat = flatten(tpl)
    if (!flat.html) return bump(flat.why!)
    try {
      const build = buildHtmlItem({
        library: LIB,
        name,
        title: `${label} ${num}`,
        description: `${label} de Mamba UI (${kind === 'templates' ? 'plantilla' : 'componente'} ${leaf}), con tema claro y oscuro.`,
        categories,
        tags: ['mamba-ui', 'tailwind', group!],
        html: flat.html,
        fileName: `${name}.tsx`,
        runtime: 'react',
        props: textBindings(flat.html),
        demo: true,
        source: {
          url: `https://mambaui.com/${kind}/${group}`,
          repo: 'https://github.com/Microwawe/mamba-ui',
          license: 'MIT',
          licenseKind: 'permissive',
          author: 'Mamba UI',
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

  const tcRejected: string[] = []
  const ok = typecheckBuilds(builds, makeTypechecker(), tcRejected)
  if (tcRejected.length) rejects['typecheck'] = tcRejected.length
  const { written, skipped } = writeBuilds(ok, { force: FORCE, dry: DRY })
  console.log(`Mamba UI: ${ok.length} válidos · escritos ${written} · ya existían ${skipped}`)
  console.log('Rechazos:', JSON.stringify(rejects), tcRejected.length ? `typecheck: ${tcRejected.join(', ')}` : '')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
