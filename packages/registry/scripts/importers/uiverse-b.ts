/**
 * Importer de Uiverse (github.com/uiverse-io/galaxy, MIT) — PARTE B:
 * Cards, Inputs, Forms, Patterns, Tooltips y Notifications.
 * (Buttons/loaders/Toggle-switches/Checkboxes/Radio-buttons los importa `uiverse.ts`.)
 * Misma tubería que la parte A; no reescribe `library.json` ni `LICENSE` si ya existen.
 *
 * No clona el repo: lista el árbol con `gh api …/git/trees/main?recursive=1` y baja cada
 * `.html` por raw.githubusercontent.com, todo en memoria. Cada snippet pasa por
 * `@puzel/html2jsx` (`buildHtmlItem`): HTML → TSX, `<style>` → `styles.css` aislado con
 * `scopeCss` (o Tailwind puro sin styles.css).
 *
 * Filtros de calidad: sin <script>, sin manejadores inline, sin recursos externos
 * (imágenes/CSS remotos salvo Google Fonts), tamaño razonable, CSS válido, y el TSX
 * generado debe compilar en TypeScript estricto. Variedad: máx. N por autor y categoría.
 *
 * Uso:
 *   tsx scripts/importers/uiverse-b.ts [--dry] [--force] [--only card,input] [--limit-scale 1]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildHtmlItem, type HtmlItemBuild } from '@puzel/html2jsx'
import { writeRegistryItem } from '@puzel/html2jsx/node'
import type ts from 'typescript'

const require = createRequire(import.meta.url)
const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LIB = 'uiverse'
const LIB_DIR = join(REG_ROOT, 'items', LIB)
const REPO = 'uiverse-io/galaxy'
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`

type Cat = {
  dir: string
  prefix: string
  label: string
  categories: string[]
  target: number
  perAuthor: number
  height: number
  layout: 'centered' | 'fill'
}

export const CATS: Cat[] = [
  { dir: 'Cards', prefix: 'card', label: 'Tarjeta', categories: ['card'], target: 260, perAuthor: 3, height: 420, layout: 'centered' },
  { dir: 'Inputs', prefix: 'input', label: 'Campo', categories: ['input'], target: 120, perAuthor: 3, height: 260, layout: 'centered' },
  { dir: 'Forms', prefix: 'form', label: 'Formulario', categories: ['form'], target: 75, perAuthor: 3, height: 520, layout: 'centered' },
  { dir: 'Patterns', prefix: 'pattern', label: 'Patrón', categories: ['background'], target: 55, perAuthor: 3, height: 360, layout: 'fill' },
  { dir: 'Tooltips', prefix: 'tooltip', label: 'Tooltip', categories: ['feedback'], target: 35, perAuthor: 3, height: 280, layout: 'centered' },
  { dir: 'Notifications', prefix: 'notification', label: 'Notificación', categories: ['feedback'], target: 15, perAuthor: 3, height: 300, layout: 'centered' },
]

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')
const onlyArg = args[args.indexOf('--only') + 1]
const ONLY = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null
const SCALE = args.includes('--limit-scale') ? Number(args[args.indexOf('--limit-scale') + 1]) || 1 : 1

// ───────────────────────── utilidades ─────────────────────────

const kebab = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')

const titleCase = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => (a === '-' ? ' ' : a) + b.toUpperCase())

const hash = (s: string) => createHash('sha1').update(s).digest('hex')

async function fetchText(url: string, tries = 3): Promise<string | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url)
      if (r.status === 404) return null
      if (r.ok) return await r.text()
    } catch {
      /* reintenta */
    }
    await new Promise((res) => setTimeout(res, 500 * (i + 1)))
  }
  return null
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++
        out[k] = await fn(items[k]!)
      }
    }),
  )
  return out
}

// ───────────────────────── parseo de un snippet ─────────────────────────

interface Snippet {
  cat: Cat
  path: string
  author: string
  slug: string
  html: string
  css: string
  tags: string[]
}

/** `Buttons/0xnihilism_fast-cat-82.html` → autor + slug. El autor puede contener `_`. */
function parsePath(path: string): { author: string; slug: string } | null {
  const file = path.split('/').pop()!.replace(/\.html$/, '')
  const m = /^(.*)_([a-z]+(?:-[a-z]+)*-\d+)$/.exec(file)
  if (!m) return null
  return { author: m[1]!, slug: m[2]! }
}

function splitSnippet(text: string): { html: string; css: string; tags: string[]; byline?: string } {
  const styles: string[] = []
  const html = text.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, css: string) => {
    styles.push(css)
    return ''
  })
  let css = styles.join('\n\n')
  let tags: string[] = []
  let byline: string | undefined
  const head = /\/\*\s*From Uiverse\.io by\s+([^*]*?)\s*(?:-\s*Tags:\s*([^*]*))?\*\//i.exec(css)
  if (head) {
    byline = head[1]!.trim()
    tags = (head[2] ?? '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t && t.length <= 30)
    css = css.replace(head[0], '').trim()
  }
  // Tailwind: Uiverse a veces deja el byline como comentario HTML.
  const htmlHead = /<!--\s*From Uiverse\.io by\s+([^-]*?)\s*(?:-\s*Tags:\s*([\s\S]*?))?-->/i.exec(html)
  let cleanHtml = html
  if (htmlHead) {
    byline ??= htmlHead[1]!.trim()
    if (!tags.length && htmlHead[2])
      tags = htmlHead[2]
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t && t.length <= 30)
    cleanHtml = html.replace(htmlHead[0], '')
  }
  return { html: cleanHtml.trim(), css, tags, byline }
}

/** Motivo de rechazo o null si pasa los filtros de calidad. */
function reject(s: { html: string; css: string }): string | null {
  const { html, css } = s
  if (!html.trim()) return 'html vacío'
  if (/<script/i.test(html)) return 'script'
  if (/\son[a-z]+\s*=/i.test(html)) return 'manejador inline'
  if (/<(iframe|video|audio|object|embed|link|form\b[^>]*action)/i.test(html)) return 'elemento externo'
  if (/\b(src|href|xlink:href)\s*=\s*["']?\s*(https?:)?\/\//i.test(html.replace(/<a\b[^>]*>/gi, ''))) return 'recurso remoto en html'
  if (/url\(\s*["']?\s*(https?:)?\/\//i.test(css)) return 'recurso remoto en css'
  if (/@import(?![^;]*fonts\.googleapis\.com)/i.test(css)) return '@import externo'
  if (/data:image\/(png|jpe?g|gif|webp)/i.test(html + css)) return 'imagen base64'
  if (html.length > 14000) return 'html grande'
  if (css.length > 16000) return 'css grande'
  if (html.length + css.length < 120) return 'demasiado simple'
  if (/position\s*:\s*fixed/i.test(css)) return 'position fixed'
  if (/\{\{|\}\}|<%|x-data|v-if|@click/.test(html)) return 'plantilla'
  return null
}

/** Puntaje de "interés" visual: animación, interacción, tamaño moderado. */
function score(s: Snippet): number {
  const { html, css } = s
  let p = 0
  if (/@keyframes/.test(css)) p += 3
  if (/transition/.test(css)) p += 2
  if (/:hover|:active|:focus|:checked/.test(css)) p += 2
  if (/gradient/.test(css)) p += 1
  if (/box-shadow|filter|backdrop-filter/.test(css)) p += 1
  if (/<svg/i.test(html)) p += 1
  if (!css.trim()) p += 1 // Tailwind puro: muy reutilizable
  const size = html.length + css.length
  if (size > 400 && size < 6000) p += 2
  else if (size > 10000) p -= 2
  if (s.tags.length >= 3) p += 1
  return p
}

// ───────────────────────── typecheck en memoria ─────────────────────────

function makeTypechecker(): ((files: Map<string, string>) => Set<string>) | null {
  let tsm: typeof ts
  try {
    tsm = require('typescript')
  } catch {
    return null
  }
  const reactDir = [join(REG_ROOT, 'node_modules/@types/react'), join(REG_ROOT, '../../apps/studio/node_modules/@types/react')].find((d) =>
    existsSync(join(d, 'index.d.ts')),
  )
  if (!reactDir) return null
  const options: ts.CompilerOptions = {
    target: tsm.ScriptTarget.ES2022,
    module: tsm.ModuleKind.ESNext,
    moduleResolution: tsm.ModuleResolutionKind.Bundler,
    jsx: tsm.JsxEmit.ReactJSX,
    strict: true,
    noUncheckedIndexedAccess: true,
    isolatedModules: true,
    skipLibCheck: true,
    noEmit: true,
    lib: ['lib.es2023.d.ts', 'lib.dom.d.ts'],
    types: [],
    paths: { react: [join(reactDir, 'index.d.ts')], 'react/jsx-runtime': [join(reactDir, 'jsx-runtime.d.ts')] },
  }
  return (files) => {
    const host = tsm.createCompilerHost(options)
    const read = host.readFile.bind(host)
    const exists = host.fileExists.bind(host)
    const getSrc = host.getSourceFile.bind(host)
    const dirExists = host.directoryExists?.bind(host)
    host.readFile = (f) => files.get(f) ?? read(f)
    host.fileExists = (f) => files.has(f) || exists(f)
    host.directoryExists = (d) => d === '/virtual' || (dirExists ? dirExists(d) : true)
    host.getSourceFile = (f, lang, ...rest) => {
      const text = files.get(f)
      if (text !== undefined) return tsm.createSourceFile(f, text, lang, true, tsm.ScriptKind.TSX)
      return getSrc(f, lang, ...rest)
    }
    const program = tsm.createProgram([...files.keys()], options, host)
    const bad = new Set<string>()
    for (const d of tsm.getPreEmitDiagnostics(program)) if (d.file && files.has(d.file.fileName)) bad.add(d.file.fileName)
    return bad
  }
}

// ───────────────────────── main ─────────────────────────

function writeLibraryFiles() {
  mkdirSync(LIB_DIR, { recursive: true })
  writeFileSync(
    join(LIB_DIR, 'library.json'),
    JSON.stringify(
      {
        library: LIB,
        title: 'Uiverse',
        url: 'https://uiverse.io',
        repo: 'https://github.com/uiverse-io/galaxy',
        license: 'MIT',
        licenseKind: 'permissive',
        notes:
          'Elementos HTML/CSS de la comunidad de Uiverse.io (repo galaxy, MIT), convertidos a JSX con @puzel/html2jsx. Cada item acredita a su autor original.',
      },
      null,
      2,
    ) + '\n',
  )
}

async function main() {
  console.log('Listando el árbol de uiverse-io/galaxy…')
  const tree = JSON.parse(execFileSync('gh', ['api', `repos/${REPO}/git/trees/main?recursive=1`], { maxBuffer: 64 << 20 }).toString()) as {
    tree: { path: string; type: string }[]
  }
  if (!existsSync(join(LIB_DIR, 'LICENSE'))) {
    const lic = await fetchText(RAW + 'LICENSE')
    if (!lic || !/MIT License/.test(lic)) throw new Error('No se pudo verificar la licencia MIT de galaxy')
    if (!DRY) {
      mkdirSync(LIB_DIR, { recursive: true })
      writeFileSync(join(LIB_DIR, 'LICENSE'), lic)
    }
  }
  if (!DRY && !existsSync(join(LIB_DIR, 'library.json'))) writeLibraryFiles()

  const existing = new Set(existsSync(LIB_DIR) ? readdirSync(LIB_DIR) : [])
  const check = makeTypechecker()
  if (!check) console.warn('⚠ sin typecheck (no se encontró typescript o @types/react)')
  const today = new Date().toISOString().slice(0, 10)
  const totals: Record<string, { candidates: number; rejected: Record<string, number>; written: number; skipped: number }> = {}

  for (const cat of CATS) {
    if (ONLY && !ONLY.has(cat.prefix)) continue
    const target = Math.round(cat.target * SCALE)
    const paths = tree.tree.filter((t) => t.type === 'blob' && t.path.startsWith(cat.dir + '/') && t.path.endsWith('.html')).map((t) => t.path)
    const stat = (totals[cat.prefix] = { candidates: paths.length, rejected: {} as Record<string, number>, written: 0, skipped: 0 })
    const bump = (why: string) => (stat.rejected[why] = (stat.rejected[why] ?? 0) + 1)
    console.log(`\n[${cat.dir}] ${paths.length} archivos; bajando…`)

    const snippets: Snippet[] = []
    await pool(paths, 16, async (path) => {
      const meta = parsePath(path)
      if (!meta) return bump('nombre raro')
      const text = await fetchText(RAW + path.split('/').map(encodeURIComponent).join('/'))
      if (!text) return bump('descarga')
      const parts = splitSnippet(text)
      const why = reject(parts)
      if (why) return bump(why)
      snippets.push({ cat, path, author: meta.author, slug: meta.slug, html: parts.html, css: parts.css, tags: parts.tags })
    })

    // Orden: puntaje desc, luego hash estable (mezcla autores de forma determinista).
    snippets.sort((a, b) => score(b) - score(a) || (hash(a.path) < hash(b.path) ? -1 : 1))
    // Cupo de Tailwind puro (sin CSS propio): ~20% del objetivo, intercalado 1 de cada 5.
    {
      const tw = snippets.filter((s) => !s.css.trim())
      const rest = snippets.filter((s) => s.css.trim())
      const quota = Math.min(tw.length, Math.round(target * 0.2))
      const mixed: Snippet[] = []
      let t = 0
      while (rest.length || t < tw.length) {
        if (t < quota && (mixed.length % 5 === 4 || !rest.length)) mixed.push(tw[t++]!)
        else if (rest.length) mixed.push(rest.shift()!)
        else mixed.push(tw[t++]!)
      }
      snippets.splice(0, snippets.length, ...mixed)
    }

    // Construcción + filtro de typecheck en lotes.
    const perAuthor = new Map<string, number>()
    const chosen: { s: Snippet; build: HtmlItemBuild }[] = []
    const usedNames = new Set<string>()
    let idx = 0
    while (chosen.length < target && idx < snippets.length) {
      const batch: { s: Snippet; build: HtmlItemBuild; vfile: string }[] = []
      while (batch.length < 60 && idx < snippets.length && chosen.length + batch.length < target) {
        const s = snippets[idx++]!
        const ak = s.author.toLowerCase()
        if ((perAuthor.get(ak) ?? 0) >= cat.perAuthor) {
          bump('cupo por autor')
          continue
        }
        let name = `${cat.prefix}-${kebab(s.author) || 'anon'}-${s.slug}`.slice(0, 80).replace(/-+$/, '')
        if (usedNames.has(name)) name = `${name}-${hash(s.path).slice(0, 4)}`
        const adjAnimal = titleCase(s.slug.replace(/-\d+$/, ''))
        const tagList = s.tags.slice(0, 8)
        let build: HtmlItemBuild
        try {
          build = buildHtmlItem({
            library: LIB,
            name,
            title: `${cat.label} ${adjAnimal}`,
            description: `${cat.label} de Uiverse.io creado por ${s.author}${tagList.length ? `. Etiquetas: ${tagList.join(', ')}` : ''}.`,
            categories: cat.categories,
            tags: ['uiverse', ...tagList.filter((t) => t !== 'uiverse')].slice(0, 10),
            html: s.html,
            css: s.css,
            fileName: `${name}.tsx`,
            source: {
              url: `https://uiverse.io/${encodeURIComponent(s.author)}/${s.slug}`,
              repo: 'https://github.com/uiverse-io/galaxy',
              license: 'MIT',
              licenseKind: 'permissive',
              author: s.author,
              attribution: `From Uiverse.io by ${s.author}`,
            },
            preview: { height: cat.height, layout: cat.layout, theme: 'both' },
            addedAt: today,
          })
        } catch {
          bump('conversión')
          continue
        }
        if (build.warnings.some((w) => /espacio de nombres|manejador|peligrosa|<script>|<link>/.test(w))) {
          bump('aviso html2jsx')
          continue
        }
        // Los <form> no deben navegar el iframe del preview al enviarse.
        {
          const f = build.item.files[0]!
          const code = build.files[f]
          if (code && /<form[\s>]/.test(code))
            build.files[f] = code.replace(/<form(?=[\s>])/g, '<form onSubmit={(e) => e.preventDefault()}')
        }
        const css = build.files['styles.css'] ?? ''
        if (/@import(?![^;]*fonts\.googleapis\.com)/i.test(css)) {
          bump('@import externo')
          continue
        }
        perAuthor.set(ak, (perAuthor.get(ak) ?? 0) + 1)
        usedNames.add(name)
        batch.push({ s, build, vfile: `/virtual/${name}.tsx` })
      }
      if (!batch.length) break
      let bad = new Set<string>()
      if (check) {
        const files = new Map<string, string>()
        for (const b of batch) {
          files.set(b.vfile, b.build.files[b.build.item.files[0]!]!)
          const props = b.build.props.map((p) => `${p.name}="v"`).join(' ')
          files.set(b.vfile.replace(/\.tsx$/, '.uso.tsx'), `import { ${b.build.item.exportName} } from "./${b.build.item.name}"\nexport const u = <${b.build.item.exportName} ${props} />\n`)
        }
        const errs = check(files)
        bad = new Set([...errs].map((f) => f.replace(/\.uso\.tsx$/, '.tsx')))
      }
      for (const b of batch) {
        if (bad.has(b.vfile)) {
          bump('typecheck')
          const ak = b.s.author.toLowerCase()
          perAuthor.set(ak, (perAuthor.get(ak) ?? 1) - 1)
          continue
        }
        chosen.push(b)
      }
    }

    for (const { build } of chosen) {
      if (DRY) continue
      if (existing.has(build.item.name) && !FORCE) {
        stat.skipped++
        continue
      }
      const r = writeRegistryItem(REG_ROOT, build, { overwrite: FORCE })
      if (r.status === 'written') stat.written++
      else stat.skipped++
    }
    console.log(`[${cat.dir}] elegidos ${chosen.length}/${target} · escritos ${stat.written} · ya existían ${stat.skipped}`)
    console.log('  rechazos:', JSON.stringify(stat.rejected))
  }
  console.log('\nResumen:', JSON.stringify(totals, null, 2))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
