/**
 * Importer de Animata (https://animata.design · github.com/codse/animata · MIT, verificado en LICENSE.md).
 *
 *   tsx scripts/importers/animata.ts [--only typing-text,ai-button]
 *
 * Fuente: el árbol del repo vía `gh api` (sin clonar) + cada archivo suelto por raw.githubusercontent.com,
 * con caché en $TGH_IMPORT_CACHE/animata o <carpeta temporal del sistema>/animata-cache.
 *
 * Qué se importa: cada `animata/<categoría>/<nombre>.tsx` que tiene historia de Storybook
 * (`<nombre>.stories.tsx`) es un item; `text-animator` también (lo usan ~20 presets). Los archivos sin historia
 * (category-glyphs, card-stack-profile, shared.ts, split-reveal/*, hooks, components/*) se vendorizan dentro
 * del item que los usa.
 *
 * Reescrituras:
 *  - @/lib/utils → @reg/lib/utils · @/animata/<cat>/<x> (si es item) → @reg/animata/<x>/<x>
 *  - @/components/ui/<x> → @reg/shadcn/<x>/<x> · @/hooks, @/components/* y relativos → copiados al item
 *  - @/public/<img> → objeto { src } con URL absoluta a raw.githubusercontent.com (mismo repo MIT)
 *  - next/font/google → stub local (sin fuentes de Google) · next/link, next/image → shims (postProcessItem)
 *  - íconos de marca que lucide-react 1.x ya no trae (Github, Twitter…) y @radix-ui/react-icons /
 *    @phosphor-icons/react → `brand-icons.tsx` local (SVG originales de lucide 0.475 [ISC] y Radix Icons [MIT])
 *    o equivalentes de lucide.
 *  - tokens del `@theme` de styles/globals.css (animate-*, shadow-glow, ease-glide…) → `theme.css` del item,
 *    con prefijo `anm-` en animaciones/keyframes para no chocar con otras librerías (registry.css es global).
 *  - CSS propio del componente: si usa @apply va a `theme.css` (Tailwind); si no, a `styles.css` aislado.
 *    El CSS aislado de los items de los que depende se agrega también al dependiente.
 *  - hsl(var(--x)) → var(--x) (nuestros tokens están en oklch).
 *
 * Demo: se genera desde la historia de Storybook (Primary o la primera): args + render + decorators.
 * Props: args literales de la historia + valores por defecto del componente (+ unions de strings → select).
 * Textos: se traducen al español con el diccionario de `animata.es.ts` (args y defaults).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import ts from 'typescript'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'
import { finalizeLibrary, guessCategories, kebab, postProcessItem, readItem, writeItem } from './more-libs-common'
import { CUSTOM_DEMOS, ES, LABELS } from './animata.es'

const LIB = 'animata'
const REPO = 'codse/animata'
const REF = 'main'
const RAW = `https://raw.githubusercontent.com/${REPO}/${REF}`
const CACHE = process.env.TGH_IMPORT_CACHE ? join(process.env.TGH_IMPORT_CACHE, 'animata') : join(tmpdir(), 'animata-cache')
const LIB_DIR = join(ITEMS_DIR, LIB)
const TODAY = new Date().toISOString().slice(0, 10)

const argv = process.argv.slice(2)
const oi = argv.indexOf('--only')
const ONLY = oi >= 0 ? new Set(argv[oi + 1]!.split(',')) : null

// ───────────────────────── fuente ─────────────────────────
mkdirSync(CACHE, { recursive: true })
const treeFile = join(CACHE, 'tree.json')
if (!existsSync(treeFile)) writeFileSync(treeFile, execFileSync('gh', ['api', `repos/${REPO}/git/trees/${REF}?recursive=1`], { maxBuffer: 64 << 20 }))
const tree = (JSON.parse(readFileSync(treeFile, 'utf8')) as { tree: { path: string; type: string }[] }).tree
const ALL = new Set(tree.filter((t) => t.type === 'blob').map((t) => t.path))

async function src(path: string): Promise<string> {
  const p = join(CACHE, path)
  if (existsSync(p)) return readFileSync(p, 'utf8')
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${RAW}/${path}`)
      if (!r.ok) throw new Error(`HTTP ${r.status} ${path}`)
      const t = await r.text()
      mkdirSync(dirname(p), { recursive: true })
      writeFileSync(p, t)
      return t
    } catch (e) {
      if (i === 3) throw e
      await new Promise((res) => setTimeout(res, 800 * (i + 1)))
    }
  }
  throw new Error('inalcanzable')
}

function resolveRepo(base: string): string | null {
  for (const ext of ['', '.tsx', '.ts', '/index.tsx', '/index.ts']) if (ALL.has(base + ext) && /\.tsx?$/.test(base + ext)) return base + ext
  return null
}

// ───────────────────────── componentes ─────────────────────────
type Comp = { cat: string; name: string; path: string; base: string; story: string | null }
const COMPS = new Map<string, Comp>() // ruta repo → comp
const BY_NAME = new Map<string, Comp>()
const lowerAll = new Map([...ALL].map((p) => [p.toLowerCase(), p]))
for (const p of ALL) {
  const m = p.match(/^animata\/([\w-]+)\/([\w-]+)\.tsx$/)
  if (!m || p.endsWith('.stories.tsx')) continue
  const [, cat, base] = m as unknown as [string, string, string]
  const name = base.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const story = lowerAll.get(`animata/${cat}/${base}.stories.tsx`.toLowerCase()) ?? null
  if (!story && name !== 'text-animator') continue // helpers: se vendorizan
  const c: Comp = { cat, name, path: p, base, story }
  COMPS.set(p, c)
  BY_NAME.set(name, c)
}

const CAT_MAP: Record<string, Category[]> = {
  accordion: ['faq'],
  background: ['background'],
  'bento-grid': ['layout', 'card'],
  button: ['button'],
  card: ['card'],
  carousel: ['carousel'],
  container: ['layout'],
  fabs: ['button', 'menu'],
  'feature-cards': ['feature', 'card'],
  graphs: ['chart'],
  hero: ['hero'],
  icon: ['icon'],
  image: ['media'],
  list: ['list'],
  overlay: ['effect'],
  preloader: ['loader'],
  progress: ['feedback'],
  scroll: ['scroll'],
  section: ['layout'],
  skeleton: ['loader'],
  tabs: ['tabs'],
  text: ['text-animation'],
  widget: ['dashboard', 'card'],
}
const FILL_CATS = new Set(['background', 'hero', 'scroll', 'preloader', 'section'])

// ───────────────────────── tokens de styles/globals.css ─────────────────────────
type Theme = { vars: Map<string, string>; keyframes: Map<string, string> }
function parseGlobals(css: string): Theme {
  const vars = new Map<string, string>()
  const keyframes = new Map<string, string>()
  // keyframes (en cualquier parte del archivo) con llaves balanceadas
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let depth = 0
    let i = m.index! + m[0].length - 1
    for (; i < css.length; i++) {
      if (css[i] === '{') depth++
      else if (css[i] === '}' && --depth === 0) break
    }
    keyframes.set(m[1]!, css.slice(m.index!, i + 1))
  }
  // variables de los bloques @theme (multilínea hasta ';')
  for (const block of css.matchAll(/@theme\s*\{/g)) {
    let depth = 0
    let i = block.index! + block[0].length - 1
    const start = i
    for (; i < css.length; i++) {
      if (css[i] === '{') depth++
      else if (css[i] === '}' && --depth === 0) break
    }
    const body = css.slice(start + 1, i).replace(/@keyframes[\s\S]*$/m, (s) => s) // las keyframes ya se tomaron
    for (const v of body.matchAll(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm)) vars.set(v[1]!, v[2]!.replace(/\s+/g, ' ').trim())
  }
  return { vars, keyframes }
}
// tokens que pisarían los de Tailwind/nuestro tema: no se exportan
const SKIP_VARS = /^--(color-|radius-(lg|md|sm)$|ease-(in|out|in-out)$|default-|font-|shadow-(sm|md|lg)$|cursor-)/

/** clase de Tailwind que genera cada token (para detectar uso) */
function utilityFor(v: string): RegExp | null {
  const m = v.match(/^--(animate|shadow|blur|brightness|background-image|radius|transition-duration|ease)-([\w-]+)$/)
  if (!m) return null
  const pre = { animate: 'animate', shadow: 'shadow', blur: 'blur', brightness: 'brightness', 'background-image': 'bg', radius: 'rounded', 'transition-duration': 'duration', ease: 'ease' }[m[1]!]!
  return new RegExp(`(?<![\\w-])${pre}-${m[2]!.replace(/[-]/g, '\\-')}(?![\\w-])`)
}

// ───────────────────────── íconos ─────────────────────────
const LUCIDE_BRANDS = ['Codepen', 'Dribbble', 'Facebook', 'Github', 'Instagram', 'Linkedin', 'Twitch', 'Twitter', 'Youtube']
const RADIX_ICONS: Record<string, { file: string; lucide?: string }> = {
  ArrowTopRightIcon: { file: 'arrow-top-right', lucide: 'ArrowUpRight' },
  SquareIcon: { file: 'square', lucide: 'Square' },
  FigmaLogoIcon: { file: 'figma-logo' },
  FramerLogoIcon: { file: 'framer-logo' },
  GitHubLogoIcon: { file: 'github-logo' },
  InstagramLogoIcon: { file: 'instagram-logo' },
  LinkedInLogoIcon: { file: 'linkedin-logo' },
  TwitterLogoIcon: { file: 'twitter-logo' },
}
const PHOSPHOR: Record<string, string> = { ArrowRight: 'ArrowRight', Code: 'Code', List: 'List', SquaresFour: 'LayoutGrid' }

const svgCache = new Map<string, string>()
async function fetchSvg(url: string): Promise<string> {
  if (svgCache.has(url)) return svgCache.get(url)!
  const p = join(CACHE, 'icons', url.replace(/[^\w.-]+/g, '_'))
  let t: string
  if (existsSync(p)) t = readFileSync(p, 'utf8')
  else {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`)
    t = await r.text()
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, t)
  }
  svgCache.set(url, t)
  return t
}
const svgInner = (svg: string) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim()
const jsxAttrs = (s: string) => s.replace(/\s([a-z]+)-([a-z])/g, (_m, a: string, b: string) => ` ${a}${b.toUpperCase()}`).replace(/fillRule/g, 'fillRule').replace(/clipRule/g, 'clipRule')

async function brandIconsFile(names: Set<string>): Promise<string> {
  const out: string[] = [
    `/* Íconos de marca que ya no trae lucide-react 1.x (SVG de lucide 0.475, ISC) y de @radix-ui/react-icons (MIT, WorkOS),`,
    `   copiados como componentes para no sumar dependencias. Aceptan las mismas props que un <svg>. */`,
    `import type { SVGProps } from 'react'`,
    '',
    `type IconProps = SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string; color?: string }`,
    '',
  ]
  for (const n of [...names].sort()) {
    if (LUCIDE_BRANDS.includes(n)) {
      const inner = jsxAttrs(svgInner(await fetchSvg(`https://raw.githubusercontent.com/lucide-icons/lucide/0.475.0/icons/${n.toLowerCase()}.svg`)))
      out.push(
        `export function ${n}({ size = 24, strokeWidth = 2, color = 'currentColor', ...props }: IconProps) {`,
        `  return (`,
        `    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>`,
        `      ${inner.replace(/\n\s*/g, '\n      ')}`,
        `    </svg>`,
        `  )`,
        `}`,
        '',
      )
    } else if (RADIX_ICONS[n]) {
      const svg = await fetchSvg(`https://raw.githubusercontent.com/radix-ui/icons/master/packages/radix-icons/icons/${RADIX_ICONS[n]!.file}.svg`)
      const inner = jsxAttrs(svgInner(svg)).replace(/fill="currentColor"/g, 'fill={color}')
      out.push(
        `export function ${n}({ color = 'currentColor', size, ...props }: IconProps) {`,
        `  return (`,
        `    <svg width={size ?? 15} height={size ?? 15} viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>`,
        `      ${inner}`,
        `    </svg>`,
        `  )`,
        `}`,
        '',
      )
    }
  }
  return out.join('\n')
}

// ───────────────────────── reescritura ─────────────────────────
const IMPORT_RE = /(from\s+|import\s+|import\()(['"])([^'"]+)\2/g

type Ctx = {
  self: Comp
  vendors: Map<string, string> // ruta repo → fname local
  cssFiles: Set<string> // rutas repo de .css
  brand: Set<string>
  fonts: Set<string>
}

function localName(ctx: Ctx, repoPath: string): string {
  const existing = ctx.vendors.get(repoPath)
  if (existing) return existing
  const ext = repoPath.match(/\.\w+$/)![0]
  let base = posix.basename(repoPath, ext)
  if (base === 'index') base = posix.basename(posix.dirname(repoPath))
  base = kebab(base.replace(/\./g, '-'))
  const taken = new Set([...ctx.vendors.values()].map((f) => f.replace(/\.\w+$/, '')))
  taken.add('demo')
  let name = base
  for (let i = 2; taken.has(name); i++) name = `${base}-${i}`
  const fname = name + ext
  ctx.vendors.set(repoPath, fname)
  return fname
}

/** Reescribe imports/estilos de un archivo de código del repo. */
function rewriteCode(code: string, selfPath: string, ctx: Ctx, opts: { isDemo?: boolean } = {}): string {
  const hadPhosphor = /from\s*["']@phosphor-icons\/react["']/.test(code)
  // imágenes de /public
  code = code.replace(/import\s+(\w+)\s+from\s+["']@\/public\/([^"']+)["'];?/g, (_m, id: string, p: string) => `const ${id} = { src: "${RAW}/public/${p}", width: 0, height: 0 };`)
  // css importado
  code = code.replace(/^\s*import\s+["'](\.{1,2}\/[^"']+\.css)["'];?\s*$/gm, (_m, rel: string) => {
    const p = posix.normalize(posix.join(posix.dirname(selfPath), rel))
    if (ALL.has(p)) ctx.cssFiles.add(p)
    return ''
  })
  // next/font/google
  code = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']next\/font\/google["'];?/g, (_m, names: string) => {
    for (const n of names.split(',').map((x) => x.trim()).filter(Boolean)) ctx.fonts.add(n)
    return `import { ${names.trim()} } from "./next-font"`
  })
  // íconos: radix / phosphor / marcas de lucide
  code = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']@radix-ui\/react-icons["'];?/g, (_m, names: string) => {
    const list = names.split(',').map((x) => x.trim()).filter(Boolean)
    const lucide: string[] = []
    const local: string[] = []
    for (const n of list) {
      const r = RADIX_ICONS[n]
      if (r?.lucide) lucide.push(`${r.lucide} as ${n}`)
      else {
        local.push(n)
        ctx.brand.add(n)
      }
    }
    return [lucide.length ? `import { ${lucide.join(', ')} } from "lucide-react";` : '', local.length ? `import { ${local.join(', ')} } from "./brand-icons";` : ''].filter(Boolean).join('\n')
  })
  code = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']@phosphor-icons\/react["'];?/g, (_m, names: string) => {
    const list = names.split(',').map((x) => x.trim()).filter(Boolean)
    return `import { ${list.map((n) => (PHOSPHOR[n] && PHOSPHOR[n] !== n ? `${PHOSPHOR[n]} as ${n}` : n)).join(', ')} } from "lucide-react";`
  })
  code = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']lucide-react["'];?/g, (m, names: string) => {
    const list = names.split(',').map((x) => x.trim()).filter(Boolean)
    const brands = list.filter((n) => LUCIDE_BRANDS.includes(n.split(/\s+as\s+/)[0]!))
    if (!brands.length) return m
    for (const b of brands) ctx.brand.add(b.split(/\s+as\s+/)[0]!)
    const rest = list.filter((n) => !brands.includes(n))
    return [rest.length ? `import { ${rest.join(', ')} } from "lucide-react";` : '', `import { ${brands.join(', ')} } from "./brand-icons";`].filter(Boolean).join('\n')
  })
  // utilidades de lib/utils del repo que no están en @reg/lib/utils → se definen en el archivo
  code = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']@\/lib\/utils["'];?/g, (_m, names: string) => {
    const list = names.split(',').map((x) => x.trim()).filter(Boolean)
    const extra = list.filter((n) => n !== 'cn' && UTILS[n])
    const keep = list.filter((n) => !extra.includes(n))
    return [keep.length ? `import { ${keep.join(', ')} } from "@/lib/utils";` : '', ...extra.map((n) => UTILS[n]!)].filter(Boolean).join('\n')
  })
  if (hadPhosphor) code = code.replace(/\s+weight=["']\w+["']/g, '')
  code = code.replace(/\bNodeJS\.Timeout\b/g, 'ReturnType<typeof setTimeout>').replace(/\bNodeJS\.Timer\b/g, 'ReturnType<typeof setInterval>')
  // hsl(var(--x)) → var(--x)
  code = fixHsl(code)
  // imports
  return code.replace(IMPORT_RE, (whole, pre: string, q: string, spec: string) => {
    let m: RegExpMatchArray | null
    if (spec === '@/lib/utils') return `${pre}${q}@reg/lib/utils${q}`
    if ((m = spec.match(/^@\/components\/ui\/([\w-]+)$/))) return `${pre}${q}@reg/shadcn/${m[1]}/${m[1]}${q}`
    if (spec === './brand-icons' || spec === './next-font') return whole
    let repoPath: string | null = null
    if (spec.startsWith('@/')) repoPath = resolveRepo(spec.slice(2))
    else if (spec.startsWith('.')) repoPath = resolveRepo(posix.normalize(posix.join(posix.dirname(selfPath), spec)))
    else return whole
    if (!repoPath) throw new Error(`import sin resolver ${spec} en ${selfPath}`)
    const comp = COMPS.get(repoPath)
    if (comp && comp !== ctx.self) return `${pre}${q}@reg/${LIB}/${comp.name}/${comp.name}${q}`
    if (comp === ctx.self) return `${pre}${q}./${ctx.self.name}${q}`
    if (opts.isDemo && repoPath === ctx.self.path) return `${pre}${q}./${ctx.self.name}${q}`
    return `${pre}${q}./${localName(ctx, repoPath).replace(/\.\w+$/, '')}${q}`
  })
}

const UTILS: Record<string, string> = {
  absoluteUrl: `/** absoluteUrl del repo (rutas de /public) → URL absoluta al repo de Animata (MIT) */\nconst absoluteUrl = (path: string) => \`${RAW}/public\${path}\`;`,
  lerp: `/** Interpolación lineal */\nconst lerp = (a: number, b: number, n: number) => (1 - n) * a + n * b;`,
  getDistance: `/** Distancia entre dos puntos */\nconst getDistance = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);`,
}

function fixHsl(s: string): string {
  return s
    .replace(/hsl\(var\((--[\w-]+)\)\s*\/\s*([\d.]+)\)/g, (_m, v: string, a: string) => `color-mix(in oklab, var(${v}) ${Math.round(parseFloat(a) * 100)}%, transparent)`)
    .replace(/hsl\(var\((--[\w-]+)\)\)/g, 'var($1)')
}

const fontStub = (names: Set<string>) =>
  `/* Stub de next/font/google para el registry (sin Next.js): devuelve clases vacías y la fuente del sistema. */
type FontOptions = { weight?: string | string[]; subsets?: string[]; variable?: string; display?: string; style?: string | string[] }
const stub = (_opts?: FontOptions) => ({ className: '', variable: '', style: { fontFamily: 'inherit' } })
${[...names].map((n) => `export const ${n} = stub`).join('\n')}
`

// ───────────────────────── props (AST) ─────────────────────────
type Lit = string | number | boolean
function literal(e: ts.Expression | undefined): Lit | undefined {
  if (!e) return undefined
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text
  if (ts.isNumericLiteral(e)) return Number(e.text)
  if (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(e.operand)) return -Number(e.operand.text)
  if (e.kind === ts.SyntaxKind.TrueKeyword) return true
  if (e.kind === ts.SyntaxKind.FalseKeyword) return false
  if (ts.isAsExpression(e) || ts.isParenthesizedExpression(e) || ts.isSatisfiesExpression(e)) return literal(e.expression)
  return undefined
}
const propName = (n: ts.PropertyName) => (ts.isIdentifier(n) || ts.isStringLiteral(n) ? n.text : null)

function objLiteral(e: ts.Expression | undefined, sf: ts.SourceFile): ts.ObjectLiteralExpression | null {
  if (!e) return null
  while (ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isParenthesizedExpression(e)) e = e.expression
  if (ts.isObjectLiteralExpression(e)) return e
  if (ts.isIdentifier(e)) {
    let found: ts.ObjectLiteralExpression | null = null
    sf.forEachChild(function visit(n) {
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === (e as ts.Identifier).text) found = objLiteral(n.initializer, sf)
      else n.forEachChild(visit)
    })
    return found
  }
  return null
}
const prop = (o: ts.ObjectLiteralExpression | null, k: string) =>
  o?.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && propName(p.name) === k)?.initializer

type StoryInfo = { meta: ts.ObjectLiteralExpression | null; story: string | null; args: Map<string, Lit>; selects: Map<string, Lit[]> }
function analyzeStory(code: string): StoryInfo {
  const sf = ts.createSourceFile('s.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let meta: ts.ObjectLiteralExpression | null = null
  const stories: { name: string; init: ts.Expression | undefined }[] = []
  const assigned = new Map<string, ts.Expression>() // Primary.args = {...}
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) {
      const exported = st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue
        if (d.name.text === 'meta') meta = objLiteral(d.initializer, sf)
        else if (exported) stories.push({ name: d.name.text, init: d.initializer })
      }
    } else if (ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) && st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const l = st.expression.left
      if (ts.isPropertyAccessExpression(l) && ts.isIdentifier(l.expression) && l.name.text === 'args') assigned.set(l.expression.text, st.expression.right)
    }
  }
  const chosen = stories.find((s) => s.name === 'Primary') ?? stories[0] ?? null
  const args = new Map<string, Lit>()
  const selects = new Map<string, Lit[]>()
  const take = (o: ts.ObjectLiteralExpression | null) => {
    for (const p of o?.properties ?? []) {
      if (!ts.isPropertyAssignment(p)) continue
      const k = propName(p.name)
      const v = literal(p.initializer)
      if (k && v !== undefined) args.set(k, v)
    }
  }
  take(objLiteral(prop(meta, 'args'), sf))
  if (chosen) take(objLiteral(prop(objLiteral(chosen.init, sf), 'args'), sf) ?? objLiteral(assigned.get(chosen.name), sf))
  const argTypes = objLiteral(prop(meta, 'argTypes'), sf)
  for (const p of argTypes?.properties ?? []) {
    if (!ts.isPropertyAssignment(p) || !ts.isObjectLiteralExpression(p.initializer)) continue
    const k = propName(p.name)
    const opts = prop(p.initializer, 'options')
    if (k && opts && ts.isArrayLiteralExpression(opts)) {
      const vals = opts.elements.map((e) => literal(e)).filter((v): v is Lit => v !== undefined && typeof v !== 'boolean')
      if (vals.length) selects.set(k, vals)
    }
  }
  return { meta, story: chosen?.name ?? null, args, selects }
}

type CompProp = { name: string; def?: Lit; union?: string[]; kind?: 'string' | 'number' | 'boolean' | 'node' }
function analyzeComponent(code: string): CompProp[] {
  const sf = ts.createSourceFile('c.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const types = new Map<string, ts.TypeElement[] | ts.TypeNode>()
  sf.forEachChild((n) => {
    if (ts.isInterfaceDeclaration(n)) types.set(n.name.text, [...n.members])
    if (ts.isTypeAliasDeclaration(n)) types.set(n.name.text, ts.isTypeLiteralNode(n.type) ? [...n.type.members] : n.type)
  })
  // función exportada por defecto (o la que se exporta con export default X)
  let fn: ts.FunctionLikeDeclaration | null = null
  let defName: string | null = null
  sf.forEachChild((n) => {
    if (ts.isFunctionDeclaration(n) && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) fn = n
    if (ts.isExportAssignment(n) && ts.isIdentifier(n.expression)) defName = n.expression.text
  })
  if (!fn) {
    sf.forEachChild((n) => {
      if (fn) return
      if (ts.isFunctionDeclaration(n) && n.name && (n.name.text === defName || (!defName && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)))) fn = n
      if (ts.isVariableStatement(n))
        for (const d of n.declarationList.declarations) {
          if (!ts.isIdentifier(d.name) || !d.initializer) continue
          if (d.name.text !== defName && !(!defName && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))) continue
          let init: ts.Expression = d.initializer
          if (ts.isCallExpression(init) && init.arguments[0]) init = init.arguments[0] // forwardRef/memo
          if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) fn = init
        }
    })
  }
  const f = fn as ts.FunctionLikeDeclaration | null
  const param = f?.parameters[0]
  if (!param) return []
  const members: ts.TypeElement[] = []
  const collect = (t: ts.TypeNode | undefined) => {
    if (!t) return
    if (ts.isTypeLiteralNode(t)) members.push(...t.members)
    else if (ts.isTypeReferenceNode(t) && ts.isIdentifier(t.typeName)) {
      const r = types.get(t.typeName.text)
      if (Array.isArray(r)) members.push(...r)
      else if (r) collect(r as ts.TypeNode)
    } else if (ts.isIntersectionTypeNode(t)) t.types.forEach(collect)
  }
  collect(param.type)
  const typeOf = (name: string): Pick<CompProp, 'union' | 'kind'> => {
    const m = members.find((x): x is ts.PropertySignature => ts.isPropertySignature(x) && !!x.name && propName(x.name) === name)
    const t = m?.type
    if (!t) return {}
    if (ts.isUnionTypeNode(t)) {
      const lits = t.types.filter((x): x is ts.LiteralTypeNode => ts.isLiteralTypeNode(x) && ts.isStringLiteral(x.literal)).map((x) => (x.literal as ts.StringLiteral).text)
      if (lits.length >= 2 && lits.length === t.types.filter((x) => x.kind !== ts.SyntaxKind.UndefinedKeyword).length) return { union: lits, kind: 'string' }
    }
    if (t.kind === ts.SyntaxKind.StringKeyword) return { kind: 'string' }
    if (t.kind === ts.SyntaxKind.NumberKeyword) return { kind: 'number' }
    if (t.kind === ts.SyntaxKind.BooleanKeyword) return { kind: 'boolean' }
    const txt = t.getText(sf)
    if (/ReactNode|ReactElement|JSX\.Element/.test(txt)) return { kind: 'node' }
    return {}
  }
  const out: CompProp[] = []
  if (ts.isObjectBindingPattern(param.name)) {
    for (const el of param.name.elements) {
      if (el.dotDotDotToken) continue
      const name = el.propertyName && ts.isIdentifier(el.propertyName) ? el.propertyName.text : ts.isIdentifier(el.name) ? el.name.text : null
      if (!name) continue
      out.push({ name, def: literal(el.initializer), ...typeOf(name) })
    }
  } else {
    for (const m of members) if (ts.isPropertySignature(m) && m.name) {
      const name = propName(m.name)
      if (name) out.push({ name, ...typeOf(name) })
    }
  }
  return out
}

const SKIP_PROPS = new Set(['className', 'style', 'id', 'ref', 'key', 'onClick', 'onChange'])
const es = (s: string) => ES[s] ?? s
const labelFor = (k: string) =>
  LABELS[k] ??
  k
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())

function buildProps(story: StoryInfo | null, comp: CompProp[]): Record<string, PropField> {
  const props: Record<string, PropField> = {}
  const names = new Set<string>([...(story?.args.keys() ?? []), ...comp.map((c) => c.name)])
  for (const k of names) {
    if (SKIP_PROPS.has(k) || /^on[A-Z]/.test(k)) continue
    const c = comp.find((x) => x.name === k)
    const v = story?.args.get(k) ?? c?.def
    const label = labelFor(k)
    if (k === 'children' || c?.kind === 'node') {
      if (k === 'children') props[k] = { type: 'slot', label }
      else if (typeof v === 'string') props[k] = { type: 'text', label, default: es(v) }
      continue
    }
    const opts = story?.selects.get(k) ?? c?.union
    if (opts && opts.length) {
      props[k] = { type: 'select', label, options: opts.map((o) => (typeof o === 'string' ? o : { label: String(o), value: typeof o === 'number' ? o : String(o) })), ...(v !== undefined && typeof v !== 'boolean' ? { default: v } : {}) }
      continue
    }
    if (typeof v === 'string') {
      if (/^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|oklch\()/i.test(v)) props[k] = { type: 'color', label, default: v }
      else props[k] = { type: v.length > 60 ? 'textarea' : 'text', label, default: es(v) }
    } else if (typeof v === 'number') props[k] = { type: 'number', label, default: v }
    else if (typeof v === 'boolean') props[k] = { type: 'boolean', label, default: v }
    else if (c?.kind === 'string') props[k] = { type: 'text', label }
    else if (c?.kind === 'number') props[k] = { type: 'number', label }
    else if (c?.kind === 'boolean') props[k] = { type: 'boolean', label, default: false }
  }
  return props
}

/** traduce literales de string exactos que estén en el diccionario */
function translateLiterals(code: string): string {
  return code.replace(/(["'`])((?:(?!\1)[^\\\n]|\\.)+)\1/g, (m, q: string, s: string) => {
    if (q === '`' && s.includes('${')) return m
    const t = ES[s]
    if (!t) return m
    return q + t.replace(new RegExp(q === '`' ? '`' : q, 'g'), `\\${q}`) + q
  })
}

// ───────────────────────── demo desde Storybook ─────────────────────────
const STORYBOOK_TYPES = `// Tipos mínimos de Storybook para que la historia original funcione como demo (sin @storybook/react).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meta<T = unknown> = Record<string, any> & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryObj<T = unknown> = { args?: Record<string, any>; render?: (args: any, ctx?: any) => any; decorators?: any[]; [k: string]: any } & { __t?: T }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type StoryFn<T = unknown> = ((args: any, ctx?: any) => any) & { args?: Record<string, any>; __t?: T }
`

function demoFromStory(code: string, storyName: string): string {
  code = code.replace(/^\s*import\s+type\s*\{[^}]*\}\s*from\s*["']@storybook\/react["'];?\s*$/m, STORYBOOK_TYPES)
  code = code.replace(/^\s*export\s+default\s+meta\s*;?\s*$/m, '')
  return `${code.trimEnd()}

/** Demo del libro: renderiza la historia «${storyName}» con sus args, render y decorators. */
export default function Demo() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const m = meta as Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = ${storyName} as any
  const args = { ...(m.args ?? {}), ...(s.args ?? {}) }
  const Comp = m.component
  let render = () => (typeof s === 'function' ? s(args, { args }) : s.render ? s.render(args, { args }) : <Comp {...args} />)
  for (const d of [...(s.decorators ?? []), ...(m.decorators ?? [])]) {
    const inner = render
    const Story = () => inner()
    render = () => d(Story, { args })
  }
  return <>{render()}</>
}
`
}

// ───────────────────────── escritura ─────────────────────────
const report = { ok: [] as string[], dropped: [] as { name: string; reason: string }[] }
const ownCss = new Map<string, string>() // item → css aislado propio
let THEME: Theme

async function writeComp(c: Comp) {
  const dir = join(LIB_DIR, c.name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const mainFname = `${c.name}.tsx`
  const ctx: Ctx = { self: c, vendors: new Map([[c.path, mainFname]]), cssFiles: new Set(), brand: new Set(), fonts: new Set() }
  const written = new Map<string, string>() // fname → código
  const done = new Set<string>()
  for (let changed = true; changed; ) {
    changed = false
    for (const [repoPath, fname] of [...ctx.vendors]) {
      if (done.has(repoPath)) continue
      done.add(repoPath)
      changed = true
      let code = rewriteCode(await src(repoPath), repoPath, ctx)
      code = overrideCode(c.name, fname, code)
      written.set(fname, code)
      // CSS hermano no importado (p. ej. text-animator-demo.css, que el repo carga desde globals.css)
      const sib = repoPath.replace(/\.tsx?$/, '.css')
      if (ALL.has(sib)) ctx.cssFiles.add(sib)
    }
  }
  // demo
  let demo: string | null = null
  let story: StoryInfo | null = null
  if (CUSTOM_DEMOS[c.name]) demo = CUSTOM_DEMOS[c.name]!
  else if (c.story) {
    const sCode = (await src(c.story)).replace(/^export\s+default\s+\{/m, 'const meta = {')
    story = analyzeStory(sCode)
    if (story.story) {
      demo = rewriteCode(demoFromStory(sCode, story.story), c.story, ctx, { isDemo: true })
      // la historia puede traer helpers nuevos (card-stack-profile…)
      for (const [repoPath, fname] of ctx.vendors) {
        if (done.has(repoPath)) continue
        done.add(repoPath)
        written.set(fname, overrideCode(c.name, fname, rewriteCode(await src(repoPath), repoPath, ctx)))
        const sib = repoPath.replace(/\.tsx?$/, '.css')
        if (ALL.has(sib)) ctx.cssFiles.add(sib)
      }
      demo = translateLiterals(demo)
    }
  }
  if (demo) written.set('demo.tsx', demo)
  if (ctx.brand.size) written.set('brand-icons.tsx', await brandIconsFile(ctx.brand))
  if (ctx.fonts.size) written.set('next-font.ts', fontStub(ctx.fonts))

  // tokens globales usados (en todo el código del item, demo incluida)
  const themeVars: string[] = []
  const themeKf: string[] = []
  const topKf: string[] = []
  const renameAnim = new Map<string, string>()
  const allCode = () => [...written.values()].join('\n')
  for (const [v, val] of THEME.vars) {
    if (SKIP_VARS.test(v)) continue
    const re = utilityFor(v)
    if (!re || !re.test(allCode())) continue
    if (v.startsWith('--animate-')) {
      const short = v.slice('--animate-'.length)
      renameAnim.set(short, `anm-${short}`)
      let value = val
      for (const k of THEME.keyframes.keys())
        if (new RegExp(`(?<![\\w-])${k}(?![\\w-])`).test(value)) {
          value = value.replace(new RegExp(`(?<![\\w-])${k}(?![\\w-])`), `anm-${k}`)
          themeKf.push(THEME.keyframes.get(k)!.replace(/@keyframes\s+[\w-]+/, `@keyframes anm-${k}`))
        }
      themeVars.push(`  --animate-anm-${short}: ${value};`)
    } else themeVars.push(`  ${v}: ${fixHsl(val)};`)
  }
  for (const [fname, code] of written) {
    let out = code
    for (const [a, b] of renameAnim) out = out.replace(new RegExp(`(?<![\\w-])animate-${a}(?![\\w-])`, 'g'), `animate-${b}`)
    // keyframes de globals referidas en animate-[...]
    out = out.replace(/animate-\[([^\]]+)\]/g, (m, inner: string) => {
      let r = inner
      for (const k of THEME.keyframes.keys())
        if (new RegExp(`(?<![\\w-])${k}(?![\\w-])`).test(r)) {
          r = r.replace(new RegExp(`(?<![\\w-])${k}(?![\\w-])`, 'g'), `anm-${k}`)
          const kf = THEME.keyframes.get(k)!.replace(/@keyframes\s+[\w-]+/, `@keyframes anm-${k}`)
          if (!topKf.includes(kf)) topKf.push(kf)
        }
      return r === inner ? m : `animate-[${r}]`
    })
    written.set(fname, out)
  }

  // CSS propio
  const twCss: string[] = []
  const rawCss: string[] = []
  for (const p of [...ctx.cssFiles].sort()) {
    let css = fixHsl(await src(p)).replace(/^\s*@reference\s+[^;]+;\s*$/gm, '')
    css = `/* ${p} (Animata, MIT) */\n${css.trim()}\n`
    if (/@apply|@theme|@utility|@custom-variant/.test(css)) twCss.push(css)
    else rawCss.push(css)
  }

  for (const [fname, code] of written) writeFileSync(join(dir, fname), code)
  const tailwind = [
    themeVars.length || themeKf.length ? `/* Tokens de styles/globals.css de Animata (MIT) que usa este item; animaciones con prefijo anm- */\n@theme {\n${themeVars.join('\n')}\n${[...new Set(themeKf)].map((k) => '  ' + k.replace(/\n/g, '\n  ')).join('\n')}\n}\n` : '',
    topKf.join('\n'),
    ...twCss,
  ].filter(Boolean)
  if (tailwind.length) writeFileSync(join(dir, 'theme.css'), tailwind.join('\n') + '\n')
  if (rawCss.length) ownCss.set(c.name, rawCss.join('\n'))

  // metadatos
  const mdx = await src(`content/docs/${c.cat}/${c.name}.mdx`).catch(() => null)
  const fm = (k: string) => mdx?.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '')
  const title = fm('title') ?? c.name.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ')
  const description = fm('description') ?? `Componente "${title}" de Animata (${c.cat}).`
  const author = fm('author')
  const compProps = analyzeComponent(await src(c.path))
  const props = story || compProps.length ? buildProps(story, compProps) : {}
  const fill = FILL_CATS.has(c.cat)
  const cats = [...new Set([...(CAT_MAP[c.cat] ?? []), ...guessCategories(c.name, description)])].slice(0, 3) as Category[]
  const item: ItemInput = {
    name: c.name,
    title,
    description,
    library: LIB,
    categories: cats.length ? cats : ['misc'],
    tags: ['animata', c.cat],
    platforms: ['web'],
    runtime: 'react',
    exportName: 'default',
    files: [mainFname],
    ...(demo ? { demo: 'demo.tsx' } : {}),
    ...(tailwind.length ? { tailwindCss: 'theme.css' } : {}),
    dependencies: [],
    registryDependencies: [],
    props,
    defaultProps: {},
    preview: { height: fill ? 520 : c.cat === 'widget' || c.cat === 'bento-grid' ? 440 : 360, layout: fill ? 'fill' : 'centered', theme: 'both' },
    source: {
      url: `https://animata.design/docs/${c.cat}/${c.name}`,
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      licenseKind: 'permissive',
      author: author ? `Animata (${author})` : 'Animata',
    },
    status: 'untested',
    addedAt: TODAY,
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  const r = await postProcessItem(dir)
  if (!r.ok) {
    rmSync(dir, { recursive: true, force: true })
    ownCss.delete(c.name)
    report.dropped.push({ name: c.name, reason: r.reason })
    console.warn(`  ✗ ${c.name}: ${r.reason}`)
    return
  }
  report.ok.push(c.name)
  console.log(`  ✓ ${c.name}`)
}

/** Ajustes puntuales por componente. */
function overrideCode(name: string, fname: string, code: string): string {
  if (name === 'ai-button' && fname === 'ai-button.tsx') {
    // @tsparticles/react v4: ya no hay initParticlesEngine; se usa ParticlesProvider + @tsparticles/slim (tsparticles completo no está instalado)
    code = code
      .replace(/import Particles, \{ initParticlesEngine \} from ["']@tsparticles\/react["'];?/, `import Particles, { ParticlesProvider } from "@tsparticles/react";`)
      .replace(/import \{ loadFull \} from ["']tsparticles["'];?/, `import { loadSlim } from "@tsparticles/slim";\n\nconst initEngine = async (engine: Parameters<typeof loadSlim>[0]) => {\n  await loadSlim(engine);\n};`)
      .replace(/useEffect\(\(\) => \{\s*initParticlesEngine\([\s\S]*?\}\);\s*\}, \[\]\);/, `useEffect(() => {\n    setParticlesReady("loaded");\n  }, []);`)
      .replace(/return \(\n(\s*)<button/, 'return (\n$1<ParticlesProvider init={initEngine}>\n$1<button')
      .replace(/<\/button>\n(\s*)\);\n\}\s*$/, '</button>\n$1</ParticlesProvider>\n$1);\n}\n')
  }
  return code
}

/** Agrega el CSS aislado de las dependencias animata (transitivas) al styles.css de cada item. */
function writeIsolatedCss() {
  for (const c of BY_NAME.values()) {
    const dir = join(LIB_DIR, c.name)
    if (!existsSync(join(dir, 'item.json'))) continue
    const seen = new Set<string>()
    const order: string[] = []
    const walk = (n: string) => {
      if (seen.has(n)) return
      seen.add(n)
      const d = join(LIB_DIR, n, 'item.json')
      if (!existsSync(d)) return
      for (const dep of readItem(join(LIB_DIR, n)).registryDependencies ?? []) if (dep.startsWith(`${LIB}/`)) walk(dep.slice(LIB.length + 1))
      order.push(n)
    }
    walk(c.name)
    const css = order.map((n) => ownCss.get(n)).filter(Boolean).join('\n')
    const item = readItem(dir)
    if (css) {
      writeFileSync(join(dir, 'styles.css'), css)
      item.css = 'styles.css'
    } else {
      rmSync(join(dir, 'styles.css'), { force: true })
      delete item.css
    }
    writeItem(dir, item)
  }
}

// ───────────────────────── main ─────────────────────────
THEME = parseGlobals(await src('styles/globals.css'))
mkdirSync(LIB_DIR, { recursive: true })
writeFileSync(
  join(LIB_DIR, 'library.json'),
  JSON.stringify(
    {
      library: LIB,
      title: 'Animata',
      url: 'https://animata.design',
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      licenseKind: 'permissive',
      notes: 'Animaciones e interacciones listas para copiar (Codse). Botones, tarjetas, widgets, textos animados, fondos y más, con Tailwind v4 y Motion.',
    },
    null,
    2,
  ) + '\n',
)
writeFileSync(join(LIB_DIR, 'LICENSE'), await src('LICENSE.md'))

const todo = [...BY_NAME.values()].filter((c) => !ONLY || ONLY.has(c.name)).sort((a, b) => a.name.localeCompare(b.name))
// Nota: con --only, el CSS aislado de dependencias solo considera los items de esta corrida (correr completo al final).
for (let i = 0; i < todo.length; i += 8) await Promise.all(todo.slice(i, i + 8).map((c) => writeComp(c).catch((e) => {
  rmSync(join(LIB_DIR, c.name), { recursive: true, force: true })
  report.dropped.push({ name: c.name, reason: String(e) })
  console.warn(`  ✗ ${c.name}: ${String(e)}`)
})))

finalizeLibrary(LIB, (name, reason) => {
  report.ok = report.ok.filter((n) => n !== name)
  report.dropped.push({ name, reason })
  console.warn(`  ✗ ${name}: ${reason}`)
})
writeIsolatedCss()
writeFileSync(join(dirname(new URL(import.meta.url).pathname), 'report-animata.json'), JSON.stringify(report, null, 2) + '\n')
console.log(`\nanimata: ${report.ok.length} ok, ${report.dropped.length} descartados`)
for (const d of report.dropped) console.log(`  - ${d.name}: ${d.reason}`)
