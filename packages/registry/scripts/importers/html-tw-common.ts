/**
 * Utilidades compartidas por los importers de librerías HTML + Tailwind
 * (HyperUI, Mamba UI, Tailblocks).
 *
 * - Bajada de archivos individuales (raw.githubusercontent.com) con caché temporal en
 *   $TGH_IMPORT_CACHE/html o <carpeta temporal del sistema>/tgh-html-cache (sin clonar repos).
 * - `upgradeTailwindClasses`: porta clases de Tailwind v1–v3 a v4 (renombres, opacidades,
 *   color de borde por defecto, container centrado).
 * - Typecheck en memoria del TSX generado y escritura con `writeRegistryItem`.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { HtmlItemBuild, PropBinding } from '@tgh/html2jsx'
import { writeRegistryItem } from '@tgh/html2jsx/node'
import type ts from 'typescript'

const require = createRequire(import.meta.url)
export const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CACHE_DIR = process.env.TGH_IMPORT_CACHE ? join(process.env.TGH_IMPORT_CACHE, 'html') : join(tmpdir(), 'tgh-html-cache')

export const kebab = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')

export const hash = (s: string) => createHash('sha1').update(s).digest('hex')

export function ghTree(repo: string, branch: string): string[] {
  const out = execFileSync('gh', ['api', `repos/${repo}/git/trees/${branch}?recursive=1`, '--jq', '.tree[] | select(.type=="blob") | .path'], {
    maxBuffer: 32 << 20,
  }).toString()
  return out.split('\n').filter(Boolean)
}

/** Baja un archivo de texto (con caché temporal opcional para re-ejecuciones). */
export async function fetchText(url: string, opts: { cache?: boolean; tries?: number } = {}): Promise<string | null> {
  const cacheFile = join(CACHE_DIR, hash(url))
  if (opts.cache !== false && existsSync(cacheFile)) return readFileSync(cacheFile, 'utf8')
  const tries = opts.tries ?? 3
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url)
      if (r.status === 404) return null
      if (r.ok) {
        const t = await r.text()
        if (opts.cache !== false && t.length < 200_000) {
          mkdirSync(CACHE_DIR, { recursive: true })
          writeFileSync(cacheFile, t)
        }
        return t
      }
    } catch {
      /* reintenta */
    }
    await new Promise((res) => setTimeout(res, 500 * (i + 1)))
  }
  return null
}

export async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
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

export function diskFreeMb(): number {
  try {
    const out = execFileSync('df', ['-BM', '--output=avail', '/mnt/c']).toString().trim().split('\n').pop() ?? ''
    return Number.parseInt(out, 10)
  } catch {
    return Number.POSITIVE_INFINITY
  }
}

export function assertDisk(minMb = 600) {
  const free = diskFreeMb()
  if (free < minMb) throw new Error(`Quedan ${free} MB libres en /mnt/c (< ${minMb} MB): me detengo sin escribir más.`)
}

/* ───────────────────────── Tailwind v1–v3 → v4 ───────────────────────── */

const EXACT_RENAMES: Record<string, string> = {
  shadow: 'shadow-sm',
  'shadow-sm': 'shadow-xs',
  'drop-shadow': 'drop-shadow-sm',
  'drop-shadow-sm': 'drop-shadow-xs',
  blur: 'blur-sm',
  'blur-sm': 'blur-xs',
  'backdrop-blur': 'backdrop-blur-sm',
  'backdrop-blur-sm': 'backdrop-blur-xs',
  'outline-none': 'outline-hidden',
  ring: 'ring-3',
  'flex-shrink': 'shrink',
  'flex-shrink-0': 'shrink-0',
  'flex-grow': 'grow',
  'flex-grow-0': 'grow-0',
  'overflow-ellipsis': 'text-ellipsis',
  'decoration-slice': 'box-decoration-slice',
  'decoration-clone': 'box-decoration-clone',
  'max-h-half-screen': 'max-h-[50vh]',
  'whitespace-no-wrap': 'whitespace-nowrap',
  'clearfix': '',
}

const ROUNDED_SIDES = ['', 't', 'b', 'l', 'r', 'tl', 'tr', 'bl', 'br', 's', 'e', 'ss', 'se', 'es', 'ee']

function renameUtility(u: string): string {
  if (u in EXACT_RENAMES) return EXACT_RENAMES[u]!
  for (const side of ROUNDED_SIDES) {
    const base = side ? `rounded-${side}` : 'rounded'
    if (u === base) return `${base}-sm`
    if (u === `${base}-sm`) return `${base}-xs`
  }
  // placeholder-gray-500 → placeholder:text-gray-500 (se trata aparte por llevar variante)
  return u
}

const BORDER_WIDTH = /^border(-[xytblrse])?(-(2|4|8))?$/
const BORDER_COLOR = /^border(-[xytblrse])?-(inherit|current|transparent|black|white|[a-z]+-\d{2,3}(\/\d+)?|\[.+\])$/

/**
 * Porta la lista de clases de un elemento. `opts.container`: añade `mx-auto` a `.container`
 * (en v3 algunas librerías lo tenían centrado por config). `opts.defaultBorder`: color a
 * añadir cuando hay `border` sin color (v4 usa currentColor).
 */
export function upgradeClassList(cls: string, opts: { container?: boolean; defaultBorder?: string } = {}): string {
  let tokens = cls.split(/\s+/).filter(Boolean)
  const opacities: Record<string, string> = {}
  const out: string[] = []
  for (const tok of tokens) {
    const idx = tok.lastIndexOf(':')
    const variant = idx >= 0 ? tok.slice(0, idx + 1) : ''
    let util = idx >= 0 ? tok.slice(idx + 1) : tok
    const important = util.startsWith('!') ? '!' : ''
    if (important) util = util.slice(1)
    const op = /^(bg|text|border|divide|ring|placeholder)-opacity-(\d+)$/.exec(util)
    if (op) {
      opacities[variant + op[1]!] = op[2]!
      continue
    }
    const ph = /^placeholder-([a-z]+-\d{2,3}|white|black)$/.exec(util)
    if (ph) {
      out.push(`${variant}placeholder:${important}text-${ph[1]}`)
      continue
    }
    const renamed = renameUtility(util)
    if (!renamed) continue
    out.push(variant + important + renamed)
  }
  // Opacidades separadas → sufijo /N en el color del mismo variante.
  for (const [key, val] of Object.entries(opacities)) {
    const idx = key.lastIndexOf(':')
    const variant = idx >= 0 ? key.slice(0, idx + 1) : ''
    const kind = idx >= 0 ? key.slice(idx + 1) : key
    const re = new RegExp(`^${variant.replace(/[[\]().*+?^$|\\]/g, '\\$&')}${kind === 'placeholder' ? 'placeholder:text' : kind}-([a-z]+-\\d{2,3}|white|black)$`)
    const at = out.findIndex((t) => re.test(t))
    if (at >= 0) out[at] = `${out[at]}/${val}`
  }
  tokens = out
  if (opts.defaultBorder) {
    const plain = tokens.filter((t) => !t.includes(':'))
    const hasWidth = plain.some((t) => BORDER_WIDTH.test(t))
    const hasColor = tokens.some((t) => BORDER_COLOR.test(t.slice(t.lastIndexOf(':') + 1)))
    if (hasWidth && !hasColor) tokens.push(opts.defaultBorder)
    const hasDivide = plain.some((t) => /^divide-[xy](-\d)?$/.test(t))
    const hasDivideColor = tokens.some((t) => /divide-([a-z]+-\d{2,3}|white|black|transparent|current)/.test(t))
    if (hasDivide && !hasDivideColor) tokens.push(opts.defaultBorder.replace(/^border-/, 'divide-'))
  }
  if (opts.container && tokens.includes('container') && !tokens.includes('mx-auto')) tokens.push('mx-auto')
  return [...new Set(tokens)].join(' ')
}

/** Aplica `upgradeClassList` a cada atributo `class="…"` de un HTML. */
export function upgradeTailwindClasses(html: string, opts: { container?: boolean; defaultBorder?: string } = {}): string {
  return html.replace(/(\sclass\s*=\s*)(["'])([\s\S]*?)\2/g, (_, pre: string, q: string, cls: string) => `${pre}${q}${upgradeClassList(cls, opts)}${q}`)
}

/* ───────────────────────── typecheck en memoria ───────────────────────── */

export type Typechecker = (files: Map<string, string>) => Set<string>

export function makeTypechecker(): Typechecker | null {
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
    for (const d of tsm.getPreEmitDiagnostics(program)) {
      if (d.file && files.has(d.file.fileName)) {
        bad.add(d.file.fileName)
        if (process.env.TGH_DEBUG) console.warn(d.file.fileName, tsm.flattenDiagnosticMessageText(d.messageText, '\n'))
      }
    }
    return bad
  }
}

const ARIA_NUMERIC = /(\saria-(?:valuenow|valuemin|valuemax|level|colcount|colindex|colspan|rowcount|rowindex|rowspan|setsize|posinset))="(-?\d+(?:\.\d+)?)"/g

/** html2jsx emite los aria numéricos como string; React los tipa como number. */
export function fixAriaNumbers(build: HtmlItemBuild): HtmlItemBuild {
  const main = build.item.files[0]!
  const code = build.files[main]
  if (code) build.files[main] = code.replace(ARIA_NUMERIC, (_, a: string, n: string) => `${a}={${n}}`)
  return build
}

/** Typechequea (en lotes) los builds y devuelve los que compilan; los demás van a `rejected`. */
export function typecheckBuilds(builds: HtmlItemBuild[], check: Typechecker | null, rejected: string[] = []): HtmlItemBuild[] {
  if (!check) return builds
  const ok: HtmlItemBuild[] = []
  for (let i = 0; i < builds.length; i += 60) {
    const batch = builds.slice(i, i + 60)
    const files = new Map<string, string>()
    for (const b of batch) {
      const main = b.item.files[0]!
      const v = `/virtual/${b.item.name}.tsx`
      files.set(v, b.files[main]!)
      if (b.files['demo.tsx']) files.set(`/virtual/${b.item.name}.demo.tsx`, b.files['demo.tsx'].replace(/from "\.\/[^"]+"/, `from "./${b.item.name}"`))
    }
    const bad = check(files)
    for (const b of batch) {
      if (bad.has(`/virtual/${b.item.name}.tsx`) || bad.has(`/virtual/${b.item.name}.demo.tsx`)) rejected.push(b.item.name)
      else ok.push(b)
    }
  }
  return ok
}

export interface LibraryMeta {
  library: string
  title: string
  url: string
  repo: string
  license: string
  licenseKind: 'permissive' | 'attribution' | 'restricted'
  notes: string
}

/** Escribe `library.json` y `LICENSE` (verificando el texto real de la licencia). */
export async function writeLibraryFiles(meta: LibraryMeta, licenseUrl: string, licenseCheck: RegExp, dry = false) {
  const dir = join(REG_ROOT, 'items', meta.library)
  const lic = await fetchText(licenseUrl, { cache: false })
  if (!lic || !licenseCheck.test(lic)) throw new Error(`No se pudo verificar la licencia de ${meta.library} (${licenseUrl})`)
  if (dry) return
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'LICENSE'), lic.endsWith('\n') ? lic : lic + '\n')
  writeFileSync(join(dir, 'library.json'), JSON.stringify(meta, null, 2) + '\n')
}

export function writeBuilds(builds: HtmlItemBuild[], opts: { force?: boolean; dry?: boolean }) {
  let written = 0
  let skipped = 0
  for (const b of builds) {
    if (opts.dry) continue
    assertDisk()
    const r = writeRegistryItem(REG_ROOT, b, { overwrite: opts.force })
    if (r.status === 'written') written++
    else skipped++
  }
  return { written, skipped }
}

/* ───────────────────────── demo en español ───────────────────────── */

const ES_TEXT: Record<string, string> = {
  cta: 'Empieza hoy mismo con tu próximo proyecto',
  hero: 'Diseña experiencias que tus usuarios recuerden',
  feature: 'Todo lo que necesitas para hacer crecer tu negocio',
  faq: '¿Cómo empiezo a usar la plataforma?',
  card: 'Una tarjeta con contenido de ejemplo',
  footer: 'Hecho con cariño para la comunidad',
  testimonial: 'Cambió por completo nuestra forma de trabajar',
  pricing: 'Planes simples y transparentes',
  form: 'Cuéntanos en qué podemos ayudarte',
  feedback: 'Tus cambios se guardaron correctamente',
  dialog: '¿Seguro que quieres continuar?',
  list: 'Detalles del pedido',
  navigation: 'Inicio',
  dashboard: 'Resumen del mes',
  layout: 'Contenido de ejemplo',
}

const isFiller = (s: string) => /lorem|ipsum|dolor sit|consectetur|adipisicing|slow-carb|kickstarter|meggings|pitchfork|sriracha|shabby chic|kale chips|vegan|tumeric|truffaut|chillwave|letterpress|portland|gastropub|interdum|malesuada|quisque|pellentesque/i.test(s)

const ES_DESCRIPTION = 'Componentes listos para usar que puedes adaptar a tu marca en minutos.'

const ES_BUTTONS: Record<string, string> = {
  button: 'Botón',
  'get started': 'Empezar',
  'get started today': 'Empieza hoy',
  'learn more': 'Saber más',
  'read more': 'Leer más',
  'sign up': 'Regístrate',
  'sign in': 'Iniciar sesión',
  login: 'Entrar',
  'log in': 'Entrar',
  subscribe: 'Suscribirse',
  submit: 'Enviar',
  send: 'Enviar',
  'contact us': 'Contáctanos',
  'buy now': 'Comprar ahora',
  'add to cart': 'Añadir al carrito',
  'view all': 'Ver todo',
  'see more': 'Ver más',
  download: 'Descargar',
  'try for free': 'Pruébalo gratis',
  'start free trial': 'Prueba gratis',
  cancel: 'Cancelar',
  confirm: 'Confirmar',
  continue: 'Continuar',
  save: 'Guardar',
  delete: 'Eliminar',
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

/**
 * Bindings de texto "principales" para html2jsx: título (h1/h2/h3), descripción (primer párrafo
 * largo) y texto del botón. Devuelve [] si no encuentra ninguno (se usa entonces `textProp`).
 */
export function textBindings(html: string): PropBinding[] {
  const out: PropBinding[] = []
  const used = new Set<string>()
  const add = (name: string, label: string, raw: string | undefined) => {
    if (!raw) return
    const match = norm(raw)
    if (!match || match.includes('&') || !/[\p{L}]/u.test(match) || used.has(match)) return
    used.add(match)
    out.push({ kind: 'text', name, label, match, default: norm(match) })
  }
  const heading = /<(h1|h2)\b[^>]*>([^<]+)<\/\1>/i.exec(html) ?? /<(h3)\b[^>]*>([^<]+)<\/\1>/i.exec(html)
  add('title', 'Título', heading?.[2])
  const para = /<p\b[^>]*>([^<]{40,})<\/p>/i.exec(html)
  add('description', 'Descripción', para?.[1])
  const button = /<button\b[^>]*>([^<]{2,40})<\/button>/i.exec(html) ?? /<a\b[^>]*class="[^"]*\bbg-[^"]*"[^>]*>([^<]{2,40})<\/a>/i.exec(html)
  add('buttonText', 'Texto del botón', button?.[1])
  return out
}

/**
 * La demo pasa textos propios en español cuando el texto del item es relleno (lorem ipsum y
 * similares) o un botón genérico. Los `default` del item se conservan como en el original.
 */
export function spanishDemo(build: HtmlItemBuild): HtmlItemBuild {
  const demo = build.files['demo.tsx']
  if (!demo) return build
  const cat = build.item.categories.find((c) => ES_TEXT[c]) ?? 'layout'
  const attrs: string[] = []
  for (const [name, field] of Object.entries(build.item.props)) {
    const def = field.default
    let es: string | undefined
    if (name === 'buttonText') es = ES_BUTTONS[def.toLowerCase()]
    else if (isFiller(def)) es = name === 'description' ? ES_DESCRIPTION : ES_TEXT[cat]
    if (es) attrs.push(`${name}=${JSON.stringify(es)}`)
  }
  if (!attrs.length) return build
  build.files['demo.tsx'] = demo.replace(`<${build.item.exportName} />`, `<${build.item.exportName} ${attrs.join(' ')} />`)
  return build
}
