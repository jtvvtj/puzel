/**
 * Importer de daisyUI 5 (github.com/saadeghi/daisyui, MIT) — componentes HTML + clases daisyUI.
 *
 * Fuente: las páginas de la documentación `packages/docs/src/routes/(routes)/components/<c>/+page.md`.
 * Cada sección `### ~Título` trae un bloque ```html con el snippet (las clases de daisyUI van
 * marcadas con `$$`, que se quitan). Se toman las primeras MAX variantes válidas de cada componente
 * (la doc las ordena de la más básica a la más avanzada) y se descartan las que necesitan JS propio
 * (`onclick`, `showModal()`, `<script>`), el theme-controller (cambia el tema de la página) y
 * calendar (necesita el web component `cally`). Cada snippet pasa por `@puzel/html2jsx`
 * (`buildHtmlItem`) y el TSX se typechequea en memoria.
 *
 * ── CSS: por qué `styles.css` (campo `css`) y no `theme.css` ──────────────────────────────────
 * `theme.css` (campo `tailwindCss`) se importa en `dist/registry.css`, que se compila UNA vez para
 * todas las librerías: un `@plugin "daisyui"` ahí metería en todos los iframes su base (temas en
 * `:root`, reset, scrollbar) y redefiniría `bg-primary`/`bg-accent`/`text-secondary` (que el Studio
 * ya mapea a los tokens shadcn), contaminando las otras librerías. En cambio `styles.css` es CSS
 * crudo que el preview (y el canvas) inyecta solo para ese item. Así que el importer COMPILA aquí,
 * por item, el CSS de daisyUI que ese snippet usa:
 *   1. `compile()` de `@tailwindcss/node` (el de la app studio) con
 *      `@layer utilities { @tailwind utilities } @plugin "daisyui" { themes: false; exclude: … }`
 *      y como candidatos las clases del snippet → solo los componentes/utilidades de daisyUI usados,
 *      con su anidado de capas original (`utilities.daisyui.l1…`, que pierden contra las utilidades).
 *   2. Se quitan las utilidades "core" de Tailwind (las que genera un Tailwind sin daisyUI: `flex`,
 *      `p-4`, `md:hidden`…): ya están en `registry.css` y repetirlas más tarde rompería los variantes
 *      responsive. También los `@property --tw-*` y la capa `properties`.
 *   3. Se excluyen las bases de daisyUI que tocan la página (`reset`, `rootcolor`, `rootscrolllock`,
 *      `rootscrollgutter`, `scrollbar`, `svg`); el Studio ya trae preflight.
 *   4. `buildHtmlItem` aísla todo bajo `.puzel-daisyui` (envoltorio `display: contents`), y se añaden
 *      los temas `light`/`dark` de daisyUI como variables en `.puzel-daisyui` y `.dark .puzel-daisyui`
 *      (el preview pone `.dark` en <html>), más `color: var(--color-base-content)`.
 *   Resultado: los estilos de daisyUI solo existen dentro de los items de daisyui; en el canvas no
 *   alteran los tokens ni la base de los demás componentes.
 *
 * Uso: tsx scripts/importers/daisyui.ts [--dry] [--force] [--only button,card] [--max 6]
 */
import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import type * as PostcssNs from 'postcss'
import {
  REG_ROOT,
  assertDisk,
  fetchText,
  fixAriaNumbers,
  ghTree,
  kebab,
  makeTypechecker,
  pool,
  spanishDemo,
  textBindings,
  typecheckBuilds,
  writeBuilds,
  writeLibraryFiles,
} from './html-tw-common'

const LIB = 'daisyui'
const REPO = 'saadeghi/daisyui'
const BRANCH = 'master'
const RAW = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`
const DOCS = 'packages/docs/src/routes/(routes)/components/'
const SCOPE = 'puzel-daisyui'
const STUDIO = join(REG_ROOT, '..', '..', 'apps', 'studio')

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')
const onlyArg = args[args.indexOf('--only') + 1]
const ONLY = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null
const MAX = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : 6

/** página de la doc → [etiqueta en español, categorías, fill?] */
const PAGES: Record<string, [string, string[], boolean?]> = {
  accordion: ['Acordeón', ['faq', 'list']],
  alert: ['Alerta', ['feedback']],
  aura: ['Aura', ['effect']],
  avatar: ['Avatar', ['avatar']],
  badge: ['Badge', ['badge']],
  breadcrumbs: ['Migas de pan', ['navigation']],
  button: ['Botón', ['button']],
  card: ['Tarjeta', ['card']],
  carousel: ['Carrusel', ['carousel']],
  chat: ['Burbuja de chat', ['list']],
  checkbox: ['Checkbox', ['input', 'toggle']],
  collapse: ['Colapsable', ['faq', 'list']],
  countdown: ['Cuenta regresiva', ['misc']],
  diff: ['Comparador', ['media']],
  divider: ['Divisor', ['layout']],
  dock: ['Dock', ['navigation']],
  drawer: ['Panel lateral', ['navigation', 'layout'], true],
  dropdown: ['Desplegable', ['menu']],
  fab: ['Botón flotante', ['button']],
  fieldset: ['Fieldset', ['form']],
  'file-input': ['Selector de archivo', ['input']],
  filter: ['Filtro', ['input', 'form']],
  footer: ['Footer', ['footer']],
  hero: ['Hero', ['hero'], true],
  'hover-3d': ['Hover 3D', ['effect', '3d']],
  'hover-gallery': ['Galería hover', ['media']],
  indicator: ['Indicador', ['badge']],
  input: ['Campo de texto', ['input']],
  join: ['Grupo unido', ['button', 'layout']],
  kbd: ['Tecla', ['misc']],
  label: ['Etiqueta', ['input', 'form']],
  link: ['Enlace', ['navigation']],
  list: ['Lista', ['list']],
  loading: ['Loader', ['loader']],
  mask: ['Máscara', ['media']],
  megamenu: ['Megamenú', ['menu', 'navigation']],
  menu: ['Menú', ['menu', 'navigation']],
  'mockup-browser': ['Maqueta de navegador', ['media']],
  'mockup-code': ['Maqueta de código', ['media']],
  'mockup-phone': ['Maqueta de teléfono', ['media', 'mobile-screen']],
  'mockup-window': ['Maqueta de ventana', ['media']],
  modal: ['Modal', ['dialog']],
  navbar: ['Navbar', ['navigation']],
  otp: ['Código OTP', ['input', 'auth']],
  pagination: ['Paginación', ['navigation']],
  progress: ['Barra de progreso', ['feedback']],
  'radial-progress': ['Progreso radial', ['feedback']],
  radio: ['Radio', ['input']],
  range: ['Rango', ['input']],
  rating: ['Valoración', ['input']],
  select: ['Select', ['input']],
  skeleton: ['Skeleton', ['loader']],
  stack: ['Pila', ['layout', 'card']],
  stat: ['Estadística', ['dashboard', 'card']],
  status: ['Estado', ['badge', 'feedback']],
  steps: ['Pasos', ['navigation']],
  swap: ['Swap', ['toggle']],
  tab: ['Pestañas', ['tabs']],
  table: ['Tabla', ['table']],
  'text-rotate': ['Texto rotativo', ['text-animation']],
  textarea: ['Área de texto', ['input']],
  timeline: ['Línea de tiempo', ['list']],
  toast: ['Toast', ['feedback']],
  toggle: ['Interruptor', ['toggle']],
  tooltip: ['Tooltip', ['feedback']],
  validator: ['Validador', ['form', 'input']],
}
/** Páginas que no se importan (y por qué). */
const SKIP_PAGES: Record<string, string> = {
  'theme-controller': 'cambia el tema de toda la página',
  calendar: 'necesita el web component cally (JS)',
}

/* ───────────────────────── parseo de la doc ───────────────────────── */

interface Section {
  title: string
  subtitle?: string
  html: string
}

function parsePage(md: string): { title: string; desc: string; sections: Section[] } {
  const fm = /^---\n([\s\S]*?)\n---/.exec(md)?.[1] ?? ''
  const unq = (s: string) => s.trim().replace(/^['"]|['"]$/g, '')
  const title = unq(/^title:\s*(.+)$/m.exec(fm)?.[1] ?? '')
  const desc = unq(/^desc:\s*(.+)$/m.exec(fm)?.[1] ?? '')
  const sections: Section[] = []
  for (const chunk of md.split(/^### ~/m).slice(1)) {
    const t = chunk.split('\n')[0]!.trim()
    const sub = /^#### (?:~)?(.+)$/m.exec(chunk.split(/^```/m)[0] ?? '')?.[1]?.trim()
    const code = /^```html\n([\s\S]*?)^```/m.exec(chunk)?.[1]
    if (!code) continue
    sections.push({ title: t, subtitle: sub, html: code.replace(/\$\$/g, '').trim() })
  }
  return { title, desc, sections }
}

function reject(html: string): string | null {
  if (!html.trim()) return 'html vacío'
  if (/<script/i.test(html)) return 'script'
  if (/\son[a-z]+\s*=/i.test(html)) return 'manejador inline'
  if (/<(iframe|object|embed|link)\b/i.test(html)) return 'elemento externo'
  if (/theme-controller/.test(html)) return 'theme-controller'
  if (/x-data|v-if|@click|\{\{|\{#|\{@/.test(html)) return 'plantilla'
  if (html.length > 60000) return 'html grande'
  return null
}

const classesOf = (html: string) => {
  const set = new Set<string>()
  for (const m of html.matchAll(/\sclass\s*=\s*(["'])([\s\S]*?)\1/g)) for (const c of m[2]!.split(/\s+/)) if (c) set.add(c)
  return [...set]
}

/* ───────────────────────── CSS de daisyUI por item ───────────────────────── */

type TwNode = {
  compile: (css: string, opts: { base: string; onDependency: (p: string) => void }) => Promise<{ build: (c: string[]) => string }>
  optimize: (css: string, opts?: { minify?: boolean }) => string | { code: string }
}

async function loadTailwind(): Promise<TwNode> {
  const vite = realpathSync(join(STUDIO, 'node_modules', '@tailwindcss', 'vite', 'package.json'))
  const p = createRequire(vite).resolve('@tailwindcss/node')
  return (await import(pathToFileURL(p.replace(/index\.js$/, 'index.mjs')).href)) as TwNode
}

function loadPostcss(): typeof PostcssNs.default {
  return createRequire(join(REG_ROOT, '..', 'html2jsx', 'package.json'))('postcss')
}

const PLUGIN_CSS =
  '@layer utilities { @tailwind utilities; }\n' +
  '@plugin "daisyui" { themes: false; logs: false; exclude: reset, rootcolor, rootscrolllock, rootscrollgutter, scrollbar, svg; }\n'
const PLAIN_CSS = '@import "tailwindcss/theme.css" layer(theme);\n@layer utilities { @tailwind utilities; }\n'

const isUtilLayer = (n: PostcssNs.Container | undefined) =>
  !!n && n.type === 'atrule' && (n as PostcssNs.AtRule).name === 'layer' && (n as PostcssNs.AtRule).params.trim() === 'utilities'

async function makeDaisyCss() {
  const tw = await loadTailwind()
  const postcss = loadPostcss()
  const opt = (css: string) => {
    const r = tw.optimize(css, { minify: true })
    return typeof r === 'string' ? r : r.code
  }
  return async (candidates: string[]): Promise<string> => {
    // compiladores nuevos por item: build() acumula candidatos
    const withDaisy = await tw.compile(PLUGIN_CSS, { base: REG_ROOT, onDependency() {} })
    const plain = await tw.compile(PLAIN_CSS, { base: STUDIO, onDependency() {} })
    const core = new Set<string>()
    postcss
      .parse(plain.build(candidates))
      .walkRules((r) => void (isUtilLayer(r.parent as PostcssNs.Container) && core.add(r.selector)))
    const root = postcss.parse(withDaisy.build(candidates))
    root.walkComments((c) => void c.remove())
    root.walkRules((r) => void (isUtilLayer(r.parent as PostcssNs.Container) && core.has(r.selector) && r.remove()))
    root.walkAtRules((a) => {
      if (a.name === 'property' && a.params.trim().startsWith('--tw-')) a.remove()
      else if (a.name === 'layer' && a.params.trim() === 'properties') a.remove()
    })
    root.walkAtRules((a) => void (a.name === 'layer' && a.nodes && a.nodes.length === 0 && a.remove()))
    return opt(root.toString()).trim()
  }
}

async function themeCss(): Promise<string> {
  const themes = (await import('daisyui/theme/object.js')).default as unknown as Record<string, Record<string, string>>
  const svg = readFileSync(join(REG_ROOT, 'node_modules', 'daisyui', 'base', 'svg.css'), 'utf8')
  const noise = /--fx-noise:(url\("[^"]*"\))/.exec(svg)?.[1]
  const decls = (t: Record<string, string>) =>
    Object.entries(t)
      .map(([k, v]) => `${k}:${v}`)
      .join(';')
  const light = themes.light!
  const dark = themes.dark!
  return (
    `/* temas light/dark de daisyUI ${'5'} (MIT), aislados bajo .${SCOPE} */\n` +
    `@layer base{.${SCOPE}{${decls(light)};${noise ? `--fx-noise:${noise};` : ''}color:var(--color-base-content)}` +
    `.dark .${SCOPE}{${decls(dark)}}}\n`
  )
}

/* ───────────────────────── main ───────────────────────── */

async function main() {
  assertDisk()
  await writeLibraryFiles(
    {
      library: LIB,
      title: 'daisyUI',
      url: 'https://daisyui.com',
      repo: 'https://github.com/saadeghi/daisyui',
      license: 'MIT',
      licenseKind: 'permissive',
      notes:
        'Ejemplos HTML de la documentación de daisyUI 5 convertidos a JSX con @puzel/html2jsx. Cada item lleva en styles.css el CSS de daisyUI que usa (compilado con el plugin de daisyUI y aislado bajo .puzel-daisyui, temas light/dark incluidos). Se omiten los ejemplos que dependen de JavaScript propio, el theme-controller y calendar (cally).',
    },
    RAW + 'LICENSE',
    /MIT License[\s\S]*Pouya Saadeghi/,
    DRY,
  )

  console.log(`Listando el árbol de ${REPO}…`)
  const tree = ghTree(REPO, BRANCH)
  const pages = tree
    .map((p) => (p.startsWith(DOCS) ? /^([^/]+)\/\+page\.md$/.exec(p.slice(DOCS.length))?.[1] : undefined))
    .filter((p): p is string => !!p)
  for (const p of pages) if (!PAGES[p] && !SKIP_PAGES[p]) console.warn(`⚠ página sin mapear: ${p}`)

  const daisyCss = await makeDaisyCss()
  const themes = await themeCss()
  const today = new Date().toISOString().slice(0, 10)
  const rejects: Record<string, number> = {}
  const bump = (w: string) => (rejects[w] = (rejects[w] ?? 0) + 1)
  const builds: HtmlItemBuild[] = []

  const targets = pages.filter((p) => PAGES[p] && (!ONLY || ONLY.has(p)))
  await pool(targets, 4, async (page) => {
    const [label, categories, fill] = PAGES[page]!
    const md = await fetchText(`${RAW}${DOCS}${page}/+page.md`)
    if (!md) return bump('descarga')
    const meta = parsePage(md)
    const used = new Set<string>()
    let taken = 0
    for (const sec of meta.sections) {
      if (taken >= MAX) break
      const why = reject(sec.html)
      if (why) {
        bump(why)
        continue
      }
      // kebab del título, cortado en límite de palabra (≤ 40 caracteres)
      let name = ''
      for (const w of kebab(sec.title.replace(/^(a|an|the)\s+/i, '')).split('-')) {
        if (name && name.length + w.length >= 40) break
        name = name ? `${name}-${w}` : w
      }
      if (name === page) name = `${page}-basico`
      else if (!name.startsWith(page)) name = `${page}-${name}`
      while (used.has(name)) name = `${name}-2`
      used.add(name)
      const html = sec.html
      let css: string
      try {
        css = await daisyCss(classesOf(html))
      } catch (e) {
        bump('css')
        if (process.env.PUZEL_DEBUG || process.env.TGH_DEBUG) console.warn(name, (e as Error).message)
        continue
      }
      try {
        const build = buildHtmlItem({
          library: LIB,
          name,
          title: `${label}: ${sec.title}`,
          description: `${label} de daisyUI (${meta.title}). ${sec.subtitle ? sec.subtitle.replace(/^./, (c) => c.toUpperCase()) + '. ' : ''}${meta.desc}`.trim(),
          categories,
          tags: ['daisyui', 'tailwind', page],
          html,
          css,
          scopeClass: SCOPE,
          fileName: `${name}.tsx`,
          props: textBindings(html),
          demo: true,
          source: {
            url: `https://daisyui.com/components/${page}/`,
            repo: 'https://github.com/saadeghi/daisyui',
            license: 'MIT',
            licenseKind: 'permissive',
            author: 'Pouya Saadeghi',
          },
          preview: { height: fill ? 520 : 360, layout: fill ? 'fill' : 'centered', theme: 'both' },
          addedAt: today,
        })
        if (build.warnings.some((w) => /manejador|peligrosa|<script>|<link>/.test(w))) {
          bump('aviso html2jsx')
          continue
        }
        if (!build.files['styles.css']) {
          bump('sin css')
          continue
        }
        build.files['styles.css'] = themes + build.files['styles.css']
        builds.push(spanishDemo(fixAriaNumbers(build)))
        taken++
      } catch (e) {
        bump('conversión')
        if (process.env.PUZEL_DEBUG || process.env.TGH_DEBUG) console.warn(name, (e as Error).message)
      }
    }
  })

  builds.sort((a, b) => a.item.name.localeCompare(b.item.name))
  const tcRejected: string[] = []
  const ok = typecheckBuilds(builds, makeTypechecker(), tcRejected)
  if (tcRejected.length) rejects['typecheck'] = tcRejected.length
  const { written, skipped } = writeBuilds(ok, { force: FORCE, dry: DRY })
  const kb = Math.round(ok.reduce((s, b) => s + (b.files['styles.css']?.length ?? 0), 0) / 1024)
  console.log(`daisyUI: ${ok.length} válidos · escritos ${written} · ya existían ${skipped} · styles.css total ${kb} KB`)
  console.log('Rechazos:', JSON.stringify(rejects), tcRejected.length ? `typecheck: ${tcRejected.join(', ')}` : '')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
