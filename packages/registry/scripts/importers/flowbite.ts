/**
 * Importer de Flowbite (github.com/themesberg/flowbite, MIT) — versión libre v3.1.2.
 *
 * Se usa v3.1.2 (no v4) porque sus ejemplos usan la paleta estándar de Tailwind v4
 * (`bg-blue-700 dark:bg-blue-600`); v4 introduce tokens globales (`bg-brand`, `text-body`,
 * `--radius-*`) que chocarían con otras librerías del registry.
 *
 * No clona: lista el árbol con `gh api`, baja cada `content/{components,forms,typography}/*.md`
 * por raw y extrae los bloques `{{< example >}}…{{< /example >}}` en memoria. Cada ejemplo pasa
 * por `@puzel/html2jsx` (`buildHtmlItem`). Los ejemplos con atributos `data-*` interactivos se
 * envuelven en `FlowbiteScope` (items/flowbite/flowbite-scope), que reimplementa el JS de
 * Flowbite con React + DOM (sin el paquete flowbite).
 *
 * Uso: tsx scripts/importers/flowbite.ts [--dry] [--force] [--only buttons,modal]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import { writeRegistryItem } from '@puzel/html2jsx/node'
import { REG_ROOT, fetchText, kebab, listTree, makeTypechecker, pool, replaceWrapper } from './html-kits-common'

const LIB = 'flowbite'
const LIB_DIR = join(REG_ROOT, 'items', LIB)
const REPO = 'themesberg/flowbite'
const REF = 'v3.1.2'
const RAW = `https://raw.githubusercontent.com/${REPO}/${REF}/`
const SITE = 'https://flowbite.com'
const SCOPE_IMPORT = 'import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"'
const SCOPE_FILE = join(LIB_DIR, 'flowbite-scope', 'flowbite-scope.tsx')

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')
const onlyArg = args[args.indexOf('--only') + 1]
const ONLY = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null

type Meta = { label: string; categories: string[]; fill?: boolean }
const META: Record<string, Meta> = {
  accordion: { label: 'Acordeón', categories: ['faq', 'list'] },
  alerts: { label: 'Alerta', categories: ['feedback'] },
  avatar: { label: 'Avatar', categories: ['avatar'] },
  badge: { label: 'Insignia', categories: ['badge'] },
  banner: { label: 'Banner', categories: ['cta'], fill: true },
  'bottom-navigation': { label: 'Navegación inferior', categories: ['navigation'], fill: true },
  breadcrumb: { label: 'Migas de pan', categories: ['navigation'] },
  'button-group': { label: 'Grupo de botones', categories: ['button'] },
  buttons: { label: 'Botón', categories: ['button'] },
  card: { label: 'Tarjeta', categories: ['card'] },
  carousel: { label: 'Carrusel', categories: ['carousel'] },
  'chat-bubble': { label: 'Burbuja de chat', categories: ['card', 'list'] },
  clipboard: { label: 'Portapapeles', categories: ['input'] },
  datepicker: { label: 'Selector de fecha', categories: ['input'] },
  'device-mockups': { label: 'Maqueta de dispositivo', categories: ['media'] },
  drawer: { label: 'Panel lateral', categories: ['dialog'] },
  dropdowns: { label: 'Menú desplegable', categories: ['menu'] },
  footer: { label: 'Pie de página', categories: ['footer'], fill: true },
  forms: { label: 'Formulario', categories: ['form'] },
  gallery: { label: 'Galería', categories: ['media'] },
  indicators: { label: 'Indicador', categories: ['badge'] },
  jumbotron: { label: 'Jumbotron', categories: ['hero'], fill: true },
  kbd: { label: 'Tecla', categories: ['misc'] },
  'list-group': { label: 'Grupo de lista', categories: ['list'] },
  'mega-menu': { label: 'Mega menú', categories: ['navigation', 'menu'], fill: true },
  modal: { label: 'Modal', categories: ['dialog'] },
  navbar: { label: 'Barra de navegación', categories: ['navigation'], fill: true },
  pagination: { label: 'Paginación', categories: ['navigation'] },
  popover: { label: 'Popover', categories: ['dialog'] },
  progress: { label: 'Barra de progreso', categories: ['feedback'] },
  rating: { label: 'Valoración', categories: ['feedback'] },
  sidebar: { label: 'Barra lateral', categories: ['navigation', 'layout'], fill: true },
  skeleton: { label: 'Esqueleto', categories: ['loader'] },
  'speed-dial': { label: 'Speed dial', categories: ['menu', 'button'] },
  spinner: { label: 'Spinner', categories: ['loader'] },
  stepper: { label: 'Pasos', categories: ['navigation'] },
  tables: { label: 'Tabla', categories: ['table'] },
  tabs: { label: 'Pestañas', categories: ['tabs'] },
  timeline: { label: 'Línea de tiempo', categories: ['list'] },
  toast: { label: 'Toast', categories: ['feedback'] },
  tooltips: { label: 'Tooltip', categories: ['feedback'] },
  typography: { label: 'Tipografía', categories: ['misc'] },
  video: { label: 'Video', categories: ['media'] },
  // forms/
  checkbox: { label: 'Checkbox', categories: ['toggle', 'input'] },
  'file-input': { label: 'Campo de archivo', categories: ['input'] },
  'floating-label': { label: 'Etiqueta flotante', categories: ['input'] },
  'input-field': { label: 'Campo de texto', categories: ['input'] },
  'number-input': { label: 'Campo numérico', categories: ['input'] },
  'phone-input': { label: 'Campo de teléfono', categories: ['input'] },
  radio: { label: 'Radio', categories: ['input'] },
  range: { label: 'Deslizador', categories: ['input'] },
  'search-input': { label: 'Buscador', categories: ['input'] },
  select: { label: 'Select', categories: ['input'] },
  textarea: { label: 'Área de texto', categories: ['input'] },
  timepicker: { label: 'Selector de hora', categories: ['input'] },
  toggle: { label: 'Interruptor', categories: ['toggle'] },
  // typography/
  blockquote: { label: 'Cita', categories: ['misc'] },
  headings: { label: 'Encabezado', categories: ['misc'] },
  hr: { label: 'Separador', categories: ['misc'] },
  images: { label: 'Imagen', categories: ['media'] },
  links: { label: 'Enlace', categories: ['misc'] },
  lists: { label: 'Lista', categories: ['list'] },
  paragraphs: { label: 'Párrafo', categories: ['misc'] },
  'text-decoration': { label: 'Decoración de texto', categories: ['misc'] },
  text: { label: 'Texto', categories: ['misc'] },
}

const INTERACTIVE =
  /data-(dropdown-toggle|collapse-toggle|modal-(toggle|target|show|hide)|drawer-(target|show|toggle|hide)|accordion|tabs-toggle|carousel|tooltip-target|popover-target|dial-toggle|dismiss-target|copy-to-clipboard-target|input-counter-(increment|decrement))\b/

interface Example {
  group: string
  base: string
  id: string
  heading: string
  attrs: Record<string, string>
  html: string
}

function parseAttrs(s: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of s.matchAll(/([A-Za-z_]+)=("([^"]*)"|(\S+))/g)) out[m[1]!] = m[3] ?? m[4] ?? ''
  return out
}

function extractExamples(group: string, base: string, md: string): Example[] {
  const out: Example[] = []
  const re = /\{\{<\s*example\b([^>]*?)>\}\}([\s\S]*?)\{\{<\s*\/example\s*>\}\}/g
  for (const m of md.matchAll(re)) {
    const before = md.slice(0, m.index)
    const hm = [...before.matchAll(/^#{2,3}\s+(.+)$/gm)].pop()
    const sectionText = hm ? before.slice(hm.index!) : before
    if (/requires_tw3/.test(sectionText)) continue
    const attrs = parseAttrs(m[1]!)
    out.push({ group, base, id: attrs.id ?? '', heading: hm ? hm[1]!.trim() : base, attrs, html: m[2]! })
  }
  return out
}

function cleanHtml(html: string): string | null {
  let h = html
    .replace(/\{\{<\s*param\s+homepage\s*>\}\}/g, SITE)
    .replace(/\{\{<\s*current_version\s*>\}\}/g, '3.1.2')
    .replace(/\{\{<\s*ref\s+[^>]*>\}\}/g, '#')
  if (/\{\{|\}\}/.test(h)) return null
  h = h.replace(/(=\s*["'])\/(docs|images)\//g, `$1${SITE}/$2/`).replace(/url\((['"]?)\/docs\//g, `url($1${SITE}/docs/`)
  return h.trim()
}

function reject(html: string): string | null {
  if (!html) return 'vacío'
  if (/<script/i.test(html)) return 'script'
  if (/\son[a-z]+\s*=/i.test(html)) return 'manejador inline'
  if (/datepicker|data-qr|apexcharts|<iframe|<form[^>]*action/i.test(html)) return 'requiere JS externo'
  if (html.length > 40000) return 'demasiado grande'
  return null
}

function stem(base: string) {
  return base.replace(/s$/, '')
}

async function main() {
  const paths = listTree(REPO, REF).filter((p) => /^content\/(components|forms|typography)\/[^/]+\.md$/.test(p))
  console.log(`Flowbite ${REF}: ${paths.length} archivos .md`)
  const lic = await fetchText(RAW + 'LICENSE.md')
  if (!lic || !/MIT License/.test(lic)) throw new Error('No se pudo verificar la licencia MIT de Flowbite')
  if (!DRY) {
    mkdirSync(LIB_DIR, { recursive: true })
    writeFileSync(join(LIB_DIR, 'LICENSE'), lic)
  }

  const examples: Example[] = []
  await pool(paths, 8, async (p) => {
    const [, group, file] = /^content\/([^/]+)\/([^/]+)\.md$/.exec(p)!
    const base = file!
    if (ONLY && !ONLY.has(base)) return
    const md = await fetchText(RAW + p)
    if (md) examples.push(...extractExamples(group!, base, md))
  })
  examples.sort((a, b) => (a.base + a.id).localeCompare(b.base + b.id))
  console.log(`${examples.length} ejemplos encontrados`)

  const rejected: Record<string, number> = {}
  const bump = (w: string) => (rejected[w] = (rejected[w] ?? 0) + 1)
  const used = new Set<string>(['flowbite-scope'])
  const today = new Date().toISOString().slice(0, 10)
  const builds: { build: HtmlItemBuild; vfile: string }[] = []

  for (const ex of examples) {
    const meta = META[ex.base] ?? { label: ex.base, categories: ['misc'] }
    const html = cleanHtml(ex.html)
    if (!html) {
      bump('shortcode')
      continue
    }
    const why = reject(html)
    if (why) {
      bump(why)
      continue
    }
    let name = kebab((ex.id || ex.heading).replace(/-example$/, ''))
    const st = stem(ex.base)
    if (!name.includes(st.split('-')[0]!)) name = `${st}-${name}`
    name = name.slice(0, 70).replace(/-+$/, '')
    if (used.has(name)) {
      let k = 2
      while (used.has(`${name}-${k}`)) k++
      name = `${name}-${k}`
    }

    const interactive = INTERACTIVE.test(html)
    const exClass = (ex.attrs.class ?? '').trim()
    const fileName = `${name}.tsx`
    const common = {
      library: LIB,
      name,
      title: `${meta.label} · ${ex.heading}`,
      description: `Ejemplo «${ex.heading}» del componente ${meta.label.toLowerCase()} de Flowbite (HTML + Tailwind), convertido a React${interactive ? '; la interactividad la aporta FlowbiteScope' : ''}.`,
      categories: meta.categories,
      tags: ['flowbite', ex.base, ...(interactive ? ['interactivo'] : [])],
      fileName,
      runtime: 'react' as const,
      source: {
        url: `${SITE}/docs/${ex.group}/${ex.base}/${ex.id ? '#' + ex.id.replace(/-example$/, '') : ''}`,
        repo: `https://github.com/${REPO}`,
        license: 'MIT',
        licenseKind: 'permissive' as const,
        author: 'Themesberg (Bergside Inc.)',
      },
      preview: {
        height: Math.max(220, Math.min(900, Number(ex.attrs.iframeHeight) || (meta.fill ? 480 : 320))),
        layout: (meta.fill ? 'fill' : 'centered') as 'fill' | 'centered',
        theme: 'both' as const,
      },
      addedAt: today,
    }

    let build: HtmlItemBuild
    try {
      if (interactive) {
        build = buildHtmlItem({ ...common, html: `<div data-flowbite-scope class="${exClass || 'contents'}">\n${html}\n</div>` })
        const code = replaceWrapper(build.files[fileName]!, 'flowbite-scope', 'FlowbiteScope', SCOPE_IMPORT)
        if (!code) {
          bump('envoltorio')
          continue
        }
        build.files[fileName] = code
        build.item.registryDependencies = ['flowbite/flowbite-scope']
      } else {
        build = buildHtmlItem({ ...common, html })
        if (/return \(\n\s*<>/.test(build.files[fileName]!)) build = buildHtmlItem({ ...common, html: `<div class="${exClass || 'contents'}">\n${html}\n</div>` })
      }
    } catch {
      bump('conversión')
      continue
    }
    if (build.files['styles.css']) {
      bump('css propio')
      continue
    }
    if (build.warnings.some((w) => /espacio de nombres|manejador|peligrosa|<script>|<link>/.test(w))) {
      bump('aviso html2jsx')
      continue
    }
    build.files['item.json'] = JSON.stringify(build.item, null, 2) + '\n'
    used.add(name)
    builds.push({ build, vfile: `/virtual/${name}.tsx` })
  }

  const check = makeTypechecker({ '@reg/flowbite/flowbite-scope/flowbite-scope': [SCOPE_FILE] })
  const chosen: HtmlItemBuild[] = []
  if (check) {
    for (let i = 0; i < builds.length; i += 150) {
      const batch = builds.slice(i, i + 150)
      const files = new Map<string, string>()
      for (const b of batch) {
        files.set(b.vfile, b.build.files[b.build.item.files[0]!]!)
        files.set(b.vfile.replace(/\.tsx$/, '.uso.tsx'), `import { ${b.build.item.exportName} } from "./${b.build.item.name}"\nexport const u = <${b.build.item.exportName} />\n`)
      }
      const bad = check(files)
      for (const b of batch) {
        const err = bad.get(b.vfile) ?? bad.get(b.vfile.replace(/\.tsx$/, '.uso.tsx'))
        if (err) {
          bump('typecheck')
          console.warn(`  ✖ ${b.build.item.name}: ${err}`)
        } else chosen.push(b.build)
      }
    }
  } else {
    console.warn('⚠ sin typecheck')
    chosen.push(...builds.map((b) => b.build))
  }

  let written = 0
  let skipped = 0
  if (!DRY)
    for (const b of chosen) {
      const r = writeRegistryItem(REG_ROOT, b, { overwrite: FORCE })
      if (r.status === 'written') written++
      else skipped++
    }
  const interactive = chosen.filter((b) => b.item.registryDependencies.length).length
  console.log(`\n✔ ${chosen.length} items válidos (${interactive} interactivos) · escritos ${written} · existentes ${skipped}${DRY ? ' (dry)' : ''}`)
  console.log('rechazados:', rejected)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
