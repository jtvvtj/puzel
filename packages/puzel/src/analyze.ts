/**
 * `puzel analizar`: mira un proyecto que ya existe (hecho o no con Puzel) y dice
 *  - qué piezas comunes lo componen (barra, portada, tabla, carrusel, botón…) y cuáles son propias de su dominio,
 *  - qué huecos tiene: componentes importados que no existen, con las props que les pasa quien los usa y las piezas
 *    de la biblioteca que las reciben,
 *  - cuáles tienen problemas objetivos (accesibilidad básica, errores de compilación) y con qué pieza se podrían
 *    reemplazar,
 *  - qué le falta a cada plano reconocido (una landing sin pie de página).
 * Sin IA y sin ejecutar nada del proyecto: lee los archivos y los recorre con el parser de TypeScript. Solo recomienda.
 */
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join, posix, relative } from 'node:path'
import { ts } from './ast'
import { BLUEPRINTS, FIELD_WORDS, LOOSE_SLOTS, PROP_FIELDS, fold, type Field, type Slot } from './lexicon'
import { pieceFields } from './plan'
import { RULE_LABEL, checkRules } from './rules'
import { readJson, scan, walk } from './scan'
import type { Finder } from './search'
import type { Fingerprint, Piece } from './types'


/** Una pieza común que el proyecto ya tiene (o que le falta). */
export interface Kind {
  id: string
  label: string
  /** búsqueda en la biblioteca */
  query: string
  categories?: string[]
  /** ranura de un plano (landing, dashboard…) o null si es una primitiva (botón, diálogo…) */
  plano: string | null
}

export interface Componente {
  archivo: string
  /** exports con forma de componente (Mayúscula inicial) */
  nombres: string[]
  kind: Kind | null
  problemas: string[]
  /** piezas de la biblioteca que podrían reemplazarlo (solo si tiene problemas y es una pieza común) */
  reemplazo: string[]
}

export interface Hueco {
  componente: string
  /** el import que no resuelve */
  modulo: string
  usadoEn: string[]
  /** props que le pasan quienes lo usan (sin className, key, ref ni manejadores) */
  props: string[]
  hijos: boolean
  kind: Kind | null
  sugerencias: { id: string; recibe: string[]; falta: string[]; loc: number }[]
}

export interface Analisis {
  dir: string
  nombre: string
  framework: string
  componentes: Componente[]
  huecos: Hueco[]
  mejoras: { plano: string; falta: Kind; pieza: string | null }[]
  /** piezas de Puzel ya encajadas (components/<librería>/…) */
  piezasPuzel: number
  compila: { ok: boolean; errores: number } | null
  avisos: string[]
}

export interface AnalyzeOptions {
  /** errores de compilación por archivo: `runTypecheck` de fit.ts (se pasa desde afuera; solo con --compilar) */
  typecheck?: (dir: string) => { file: string; message: string }[] | null
}

/** Primitivas (no son ranuras de un plano, pero el proyecto las tiene y la biblioteca también). */
const PRIMITIVES: { id: string; label: string; names: string[]; query: string; categories?: string[] }[] = [
  { id: 'button', label: 'Botón', names: ['button', 'boton', 'btn'], query: 'button', categories: ['button'] },
  { id: 'badge', label: 'Insignia', names: ['badge', 'chip', 'pill'], query: 'badge', categories: ['badge'] },
  { id: 'avatar', label: 'Avatar', names: ['avatar'], query: 'avatar', categories: ['avatar'] },
  { id: 'card', label: 'Tarjeta', names: ['card', 'tarjeta'], query: 'card', categories: ['card'] },
  { id: 'dialog', label: 'Diálogo', names: ['dialog', 'modal', 'dialogo'], query: 'dialog modal', categories: ['dialog'] },
  { id: 'input', label: 'Campo de texto', names: ['input', 'textfield'], query: 'input', categories: ['input'] },
  { id: 'textarea', label: 'Área de texto', names: ['textarea'], query: 'textarea', categories: ['input'] },
  { id: 'select', label: 'Selector', names: ['select', 'combobox', 'dropdown'], query: 'select', categories: ['input', 'menu'] },
  { id: 'label', label: 'Etiqueta de campo', names: ['label'], query: 'label', categories: ['input'] },
  { id: 'separator', label: 'Separador', names: ['separator', 'divider'], query: 'separator divider' },
  { id: 'skeleton', label: 'Esqueleto de carga', names: ['skeleton'], query: 'skeleton', categories: ['feedback'] },
  { id: 'progress', label: 'Barra de progreso', names: ['progress'], query: 'progress bar', categories: ['feedback'] },
  { id: 'tabs', label: 'Pestañas', names: ['tabs', 'pestanas'], query: 'tabs', categories: ['tabs'] },
  { id: 'tooltip', label: 'Tooltip', names: ['tooltip'], query: 'tooltip', categories: ['tooltip'] },
  { id: 'switch', label: 'Interruptor', names: ['switch', 'toggle'], query: 'switch toggle', categories: ['toggle'] },
  { id: 'breadcrumbs', label: 'Migas de pan', names: ['breadcrumb', 'breadcrumbs', 'migas'], query: 'breadcrumb', categories: ['navigation'] },
  { id: 'pagination', label: 'Paginación', names: ['pagination', 'paginacion', 'pager'], query: 'pagination', categories: ['navigation'] },
  { id: 'countdown', label: 'Cuenta regresiva', names: ['countdown', 'cuenta regresiva'], query: 'countdown timer' },
  { id: 'timer', label: 'Temporizador', names: ['timer', 'temporizador', 'cronometro', 'stopwatch'], query: 'timer clock' },
  { id: 'accordion', label: 'Acordeón', names: ['accordion', 'acordeon', 'collapsible'], query: 'accordion', categories: ['accordion', 'faq'] },
  { id: 'alert', label: 'Aviso', names: ['alert', 'aviso', 'banner'], query: 'alert', categories: ['feedback'] },
  { id: 'spinner', label: 'Indicador de carga', names: ['spinner', 'loader', 'loading'], query: 'spinner loader', categories: ['feedback'] },
  { id: 'counter', label: 'Contador animado', names: ['counter', 'contador'], query: 'animated counter number ticker' },
  { id: 'like', label: 'Botón de me gusta', names: ['like', 'favorite'], query: 'like button heart' },
  { id: 'scroll-top', label: 'Volver arriba', names: ['scroll to top', 'back to top'], query: 'scroll to top button' },
]

const PRIMITIVE_IDS = new Set(PRIMITIVES.map((p) => p.id))

/** Nombres (en archivos y componentes) de cada ranura, además de cómo se la pide en español. */
const SLOT_NAMES: Record<string, string[]> = {
  navbar: ['header', 'navbar', 'nav', 'topbar', 'top nav', 'menu bar', 'site header', 'encabezado', 'cabecera'],
  hero: ['hero', 'portada'],
  features: ['features', 'feature grid'],
  logos: ['logo cloud', 'logos'],
  testimonials: ['testimonial', 'testimonials', 'reviews', 'testimonios'],
  pricing: ['pricing', 'plans', 'price table', 'precios'],
  faq: ['faq'],
  cta: ['cta', 'call to action'],
  footer: ['footer', 'pie de pagina'],
  sidebar: ['sidebar', 'side nav', 'drawer', 'sidenav', 'barra lateral'],
  kpis: ['stats', 'kpi', 'metric', 'metrics', 'stat card'],
  chart: ['chart', 'graph', 'grafico'],
  table: ['table', 'data table', 'datatable', 'tabla'],
  activity: ['activity', 'feed'],
  'user-menu': ['user menu', 'account menu', 'user nav'],
  login: ['login', 'signin', 'sign in'],
  signup: ['signup', 'sign up', 'register'],
  'product-grid': ['product grid', 'product list', 'products'],
  'product-detail': ['product detail'],
  cart: ['cart'],
  checkout: ['checkout'],
  'post-list': ['post list', 'blog list', 'posts', 'articles'],
  article: ['article', 'post detail'],
  newsletter: ['newsletter', 'subscribe'],
  profile: ['profile', 'perfil'],
  'settings-form': ['settings', 'preferences'],
  kanban: ['kanban', 'board'],
  datepicker: ['date picker', 'datepicker', 'date range'],
  calendar: ['calendar', 'calendario'],
  chat: ['chat', 'messages'],
  command: ['command', 'command palette', 'search box'],
  upload: ['upload', 'dropzone'],
  map: ['map', 'mapa'],
  carousel: ['carousel', 'carrusel', 'slider'],
  toast: ['toast', 'toaster', 'notification', 'notifications'],
  timeline: ['timeline'],
  stepper: ['stepper', 'steps', 'wizard'],
  contact: ['contact', 'contact form', 'contacto'],
  team: ['team'],
  gallery: ['gallery', 'galeria'],
  video: ['video', 'player'],
}

const PLANO_OF = new Map<string, string>()
for (const b of BLUEPRINTS) for (const s of b.slots) if (!PLANO_OF.has(s.id)) PLANO_OF.set(s.id, b.id)

const ALL_SLOTS: Slot[] = [...new Map([...BLUEPRINTS.flatMap((b) => b.slots), ...LOOSE_SLOTS.map((l) => l.slot)].map((s) => [s.id, s])).values()]
const KINDS: { kind: Kind; names: string[] }[] = [
  ...ALL_SLOTS.map((s) => ({
    kind: { id: s.id, label: s.label, query: s.query, ...(s.categories ? { categories: s.categories } : {}), plano: PLANO_OF.get(s.id) ?? null },
    // solo nombres elegidos a mano: palabras del pedido como «catálogo» o «registro» son de dominio en muchos proyectos
    names: SLOT_NAMES[s.id] ?? [],
  })),
  ...PRIMITIVES.map((p) => ({ kind: { id: p.id, label: p.label, query: p.query, ...(p.categories ? { categories: p.categories } : {}), plano: null }, names: p.names })),
]

/** «PreuCarousel», «paes-countdown», «header_dumur» → palabras sueltas en minúsculas. */
export function words(name: string): string[] {
  return fold(name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2'))
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * Qué pieza común es un componente, por su nombre (archivo o export). Gana el nombre más largo que calce entero
 * («data table» antes que «table»); la última palabra pesa más («ContactForm» es un formulario de contacto,
 * «FormContact» también, pero «TableOfContents» no es una tabla).
 */
export function classify(names: string[]): Kind | null {
  let best: { kind: Kind; len: number } | null = null
  for (const [i, n] of names.entries()) {
    const w = ` ${words(n).join(' ')} `
    if (/ (of|de|del) /.test(w) && / (table|tabla) (of|de) (contents|contenidos)/.test(w)) continue
    for (const k of KINDS)
      for (const name of k.names) {
        const t = ` ${name} `
        if (!w.includes(t)) continue
        // la palabra clave tiene que ser la última o la primera: «PreuCarousel» sí, «CarouselItemCounter» no es un carrusel
        const ends = w.endsWith(t) || w.startsWith(t)
        // el nombre del archivo (el primero) manda sobre los de sus exports («preu-card» exporta también un Skeleton)
        const len = name.length + (ends ? 100 : 0) + (i === 0 ? 50 : 0)
        if (!best || len > best.len) best = { kind: k.kind, len }
      }
  }
  return best && best.len >= 100 ? best.kind : null
}

/** Un segmento con `*` y `?` contra un nombre, por programación dinámica (tiempo acotado, sin regex). */
function segMatch(pat: string, name: string): boolean {
  let prev = new Array<boolean>(name.length + 1).fill(false)
  prev[0] = true
  for (let i = 1; i <= pat.length; i++) {
    const c = pat[i - 1]!
    const cur = new Array<boolean>(name.length + 1).fill(false)
    cur[0] = c === '*' && prev[0]!
    for (let j = 1; j <= name.length; j++) cur[j] = c === '*' ? cur[j - 1]! || prev[j]! : (c === '?' || c === name[j - 1]) && prev[j - 1]!
    prev = cur
  }
  return prev[name.length]!
}

/** Ruta contra un glob con `**`, `*` y `?`: el patrón calza con la ruta o con una carpeta que la contiene. */
export function globMatch(glob: string, path: string): boolean {
  const ps = glob.replace(/^\.\//, '').split('/').filter(Boolean).filter((x, i, a) => !(x === '**' && a[i - 1] === '**'))
  if (!ps.length) return false
  const fs = path.split('/').filter(Boolean)
  // dp[i][j]: los primeros i segmentos del patrón calzan con los primeros j de la ruta
  let prev = new Array<boolean>(fs.length + 1).fill(false)
  prev[0] = true
  for (let i = 1; i <= ps.length; i++) {
    const p = ps[i - 1]!
    const cur = new Array<boolean>(fs.length + 1).fill(false)
    cur[0] = p === '**' && prev[0]!
    for (let j = 1; j <= fs.length; j++) cur[j] = p === '**' ? cur[j - 1]! || prev[j]! : prev[j - 1]! && segMatch(p, fs[j - 1]!)
    prev = cur
  }
  // calza un prefijo (la carpeta excluida) o la ruta entera
  return prev.some(Boolean)
}

/** Patrones `exclude` del tsconfig (globs) del proyecto analizado: pocos y cortos, comparados sin regex. */
export function excludes(dir: string): { test: (path: string) => boolean }[] {
  const out: { test: (path: string) => boolean }[] = []
  for (const f of ['tsconfig.app.json', 'tsconfig.json']) {
    const raw = readJson(join(dir, f))?.exclude
    const ex: unknown[] = Array.isArray(raw) ? raw : []
    for (const g of ex.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200).slice(0, 50)) out.push({ test: (path) => globMatch(g, path) })
  }
  return out
}

const EXT = ['.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts', '/index.jsx', '/index.js']
const ASSET = /\.(css|scss|sass|less|svg|png|jpe?g|gif|webp|avif|ico|json|md|mdx|txt|woff2?|ttf|pdf|wasm)(\?.*)?$/i
const IGNORED_PROP = /^(className|class|key|ref|style|id|on[A-Z]\w*|aria-.*|data-.*)$/

/** Resuelve un import local; null si no existe. Los paquetes npm y los assets no se miran. */
function resolveImport(dir: string, from: string, spec: string, alias: string | null): string | null | 'skip' {
  let base: string
  if (spec.startsWith('@/')) base = join(dir, alias ?? 'src', spec.slice(2))
  else if (spec.startsWith('.')) base = join(dirname(join(dir, from)), spec)
  else return 'skip'
  if (ASSET.test(spec)) return 'skip'
  if (existsSync(base) && !existsSync(join(base, 'index.tsx')) && /\.\w+$/.test(base)) return base
  for (const e of EXT) if (existsSync(base + e)) return base + e
  // `allowImportingTsExtensions`: import de «./x.js» que es x.ts
  const noExt = base.replace(/\.(js|jsx|mjs)$/, '')
  for (const e of EXT) if (noExt !== base && existsSync(noExt + e)) return noExt + e
  return null
}

interface FileInfo {
  rel: string
  exports: string[]
  imports: { spec: string; names: string[] }[]
  /** etiquetas JSX usadas → props y si recibe hijos */
  uses: Map<string, { props: Set<string>; hijos: boolean }>
  problemas: string[]
}

/** Nombre con forma de componente: Mayúscula inicial y no una CONSTANTE_EN_MAYÚSCULAS. */
const isComponentName = (n: string) => /^[A-Z]/.test(n) && !(n.length > 2 && /^[A-Z0-9_]+$/.test(n))

/** Recorre un archivo con el parser de TypeScript: exports, imports, usos de componentes y accesibilidad básica. */
export function readFile(rel: string, code: string): FileInfo {
  const T = ts()
  const sf = T.createSourceFile(rel, code, T.ScriptTarget.Latest, true, rel.endsWith('x') ? T.ScriptKind.TSX : T.ScriptKind.TS)
  const info: FileInfo = { rel, exports: [], imports: [], uses: new Map(), problemas: [] }
  const count = new Map<string, number[]>()
  const flag = (what: string, node: import('typescript').Node) => count.set(what, [...(count.get(what) ?? []), sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1])
  const isExported = (n: import('typescript').Node) => (T.canHaveModifiers(n) ? T.getModifiers(n) : undefined)?.some((m) => m.kind === T.SyntaxKind.ExportKeyword)
  const attrs = (el: import('typescript').JsxOpeningLikeElement) => {
    const out = new Map<string, import('typescript').JsxAttribute>()
    for (const a of el.attributes.properties) if (T.isJsxAttribute(a)) out.set(a.name.getText(sf), a)
    return out
  }
  const spread = (el: import('typescript').JsxOpeningLikeElement) => el.attributes.properties.some((a) => T.isJsxSpreadAttribute(a))
  const textOf = (n: import('typescript').JsxElement) =>
    n.children.some((c) => (T.isJsxText(c) && c.getText(sf).trim()) || T.isJsxExpression(c) || (T.isJsxElement(c) && !/^(svg|[A-Z]\w*Icon|[A-Z][a-z]+)$/.test(c.openingElement.tagName.getText(sf))))

  const visit = (n: import('typescript').Node) => {
    if (T.isImportDeclaration(n) && T.isStringLiteral(n.moduleSpecifier) && !n.importClause?.isTypeOnly) {
      const names: string[] = []
      const c = n.importClause
      if (c?.name) names.push(c.name.text)
      if (c?.namedBindings && T.isNamedImports(c.namedBindings)) for (const e of c.namedBindings.elements) if (!e.isTypeOnly) names.push(e.name.text)
      info.imports.push({ spec: n.moduleSpecifier.text, names })
    }
    if ((T.isFunctionDeclaration(n) || T.isClassDeclaration(n)) && n.name && isExported(n) && isComponentName(n.name.text)) info.exports.push(n.name.text)
    if (T.isVariableStatement(n) && isExported(n)) for (const d of n.declarationList.declarations) if (T.isIdentifier(d.name) && isComponentName(d.name.text)) info.exports.push(d.name.text)
    if (T.isExportAssignment(n) && T.isIdentifier(n.expression) && isComponentName(n.expression.text)) info.exports.push(n.expression.text)
    if (T.isJsxSelfClosingElement(n) || T.isJsxElement(n)) {
      const el = T.isJsxElement(n) ? n.openingElement : n
      const tag = el.tagName.getText(sf)
      const a = attrs(el)
      if (/^[A-Z]/.test(tag)) {
        const u = info.uses.get(tag) ?? { props: new Set<string>(), hijos: false }
        for (const k of a.keys()) if (!IGNORED_PROP.test(k)) u.props.add(k)
        if (T.isJsxElement(n) && n.children.some((c) => !T.isJsxText(c) || c.getText(sf).trim())) u.hijos = true
        info.uses.set(tag, u)
      } else if (!spread(el)) {
        const labelled = a.has('aria-label') || a.has('aria-labelledby') || a.has('title')
        if (tag === 'img' && !a.has('alt')) flag('imagen sin alt', el)
        if ((tag === 'button' || tag === 'a') && !labelled && (T.isJsxSelfClosingElement(n) || !textOf(n as import('typescript').JsxElement)))
          flag(tag === 'button' ? 'botón sin texto ni aria-label' : 'enlace sin texto ni aria-label', el)
        // el fondo de un modal (cerrar al hacer clic afuera) es un patrón aceptado: Escape lo cierra por teclado
        const cls = a.get('className')?.initializer?.getText(sf) ?? ''
        const handler = a.get('onClick')?.initializer?.getText(sf) ?? ''
        // también el contenido que solo frena la propagación (para que el clic adentro no cierre el modal)
        const backdrop = a.has('aria-hidden') || /\b(inset-0|backdrop|overlay)\b/.test(cls) || /^\{\s*\(?\w*\)?\s*=>\s*\w+\.stopPropagation\(\)\s*\}$/.test(handler)
        if ((tag === 'div' || tag === 'span' || tag === 'li') && a.has('onClick') && !backdrop && !a.has('role') && !a.has('onKeyDown') && !a.has('onKeyUp'))
          flag(`<${tag}> con onClick sin rol ni teclado`, el)
        if (tag === 'a' && !a.has('href') && a.has('onClick')) flag('enlace sin href (usa un botón)', el)
      }
    }
    T.forEachChild(n, visit)
  }
  visit(sf)
  for (const [what, lines] of count) info.problemas.push(`${lines.length > 1 ? `${lines.length}× ` : ''}${what} (línea ${lines.slice(0, 3).join(', ')}${lines.length > 3 ? '…' : ''})`)
  return info
}

/** Campos que nombra una prop del proyecto («fecha», «coverImage»): en español por FIELD_WORDS, en inglés por PROP_FIELDS. */
function fieldsOfProp(name: string): Field[] {
  const w = words(name).join(' ')
  const out = new Set<Field>()
  for (const [f, re] of Object.entries(PROP_FIELDS) as [Field, RegExp][]) if (re.test(name)) out.add(f)
  for (const [f, ws] of Object.entries(FIELD_WORDS) as [Field, string[]][]) if (ws.some((x) => ` ${w} `.includes(` ${x} `))) out.add(f)
  return [...out]
}

/** ¿La pieza recibe esta prop? Por nombre igual o por el mismo campo («fecha» ↔ `date`). */
function receives(piece: Piece, prop: string): boolean {
  const names = new Set(piece.props.map((p) => fold(p.split(':')[0] ?? '')))
  if (names.has(fold(prop))) return true
  const fs = fieldsOfProp(prop)
  if (!fs.length) return false
  const has = pieceFields(piece)
  return fs.some((f) => has.has(f))
}

/** Piezas para un hueco: las que reciben más de las props que el proyecto ya les pasa. */
function holeSuggestions(finder: Finder, query: string, kind: Kind | null, props: string[], hijos: boolean, fp: Fingerprint): Hueco['sugerencias'] {
  let hits = finder.find(query, { categories: kind?.categories, project: fp, limit: 40, ungrouped: true })
  if (!hits.length) hits = finder.find(query, { project: fp, limit: 40, ungrouped: true })
  hits = hits.filter((h) => h.piece.runtime === (fp.runtime ?? 'web'))
  const need = [...props, ...(hijos ? ['children'] : [])]
  const scored = hits.map((h) => {
    const recibe = need.filter((p) => receives(h.piece, p))
    return { h, recibe, falta: need.filter((p) => !recibe.includes(p)) }
  })
  scored.sort((a, b) => b.recibe.length - a.recibe.length || (a.h.piece.rules?.length ?? 0) - (b.h.piece.rules?.length ?? 0) || b.h.score - a.h.score)
  return scored.slice(0, 3).map((s) => ({ id: s.h.piece.id, recibe: s.recibe, falta: s.falta, loc: s.h.piece.loc }))
}

function bestPiece(finder: Finder, kind: Kind, fp: Fingerprint, minQuality = 70): string | null {
  // la recomendada cumple todas las reglas de calidad (si no, no es una mejora)
  const hits = finder.find(kind.query, { categories: kind.categories, project: fp, limit: 20 }).filter((h) => h.piece.runtime === (fp.runtime ?? 'web') && h.piece.quality >= minQuality && !h.piece.fixed && !h.piece.rules?.length)
  return hits[0]?.piece.id ?? null
}

export function analyze(dir: string, finder: Finder, libraries: Set<string>, o: AnalyzeOptions = {}): Analisis {
  const fp = scan(dir, libraries)
  const avisos: string[] = []
  const ex = excludes(dir)
  const all = walk(join(dir, fp.srcDir), 6000)
    .map((p) => relative(dir, p).split('\\').join('/'))
    .filter((f) => /\.(tsx|jsx|ts|js)$/.test(f) && !/\.(test|spec|stories|d)\.\w+$/.test(f) && !ex.some((re) => re.test(f)))
  const isPuzel = (f: string) => {
    const m = /components\/([^/]+)\/[^/]+\//.exec(f)
    return !!(m && libraries.has(m[1]!))
  }
  const own = all.filter((f) => !isPuzel(f))
  const piezasPuzel = new Set(all.filter(isPuzel).map((f) => /components\/([^/]+\/[^/]+)\//.exec(f)![1]!)).size

  const codeOf = new Map(own.map((f) => [f, readFileSync(join(dir, f), 'utf8')]))
  const infos = own.map((f) => readFile(f, codeOf.get(f)!))
  const errorsBy = new Map<string, number>()
  let compila: Analisis['compila'] = null
  if (o.typecheck) {
    const errs = o.typecheck(dir)
    if (errs) {
      compila = { ok: errs.length === 0, errores: errs.length }
      for (const e of errs) errorsBy.set(e.file, (errorsBy.get(e.file) ?? 0) + 1)
    } else avisos.push('No compilé: faltan las dependencias (npm install).')
  }

  // componentes: archivos con JSX y al menos un export con forma de componente, fuera de páginas/rutas
  const isPage = (f: string) => /(^|\/)(pages|app|routes|views|screens)\//.test(f) || /(^|\/)(main|App|index|root|router)\.\w+$/.test(f)
  const componentes: Componente[] = []
  for (const i of infos) {
    if (!/\.(tsx|jsx)$/.test(i.rel) || isPage(i.rel) || !i.exports.length) continue
    const kind = classify([basename(i.rel).replace(/\.\w+$/, ''), ...i.exports])
    const problemas = [...i.problemas]
    const serious = problemas.length > 0 // accesibilidad
    // reglas de calidad de código (las de accesibilidad ya están arriba, una por línea)
    const failed = checkRules([{ path: i.rel, code: codeOf.get(i.rel)! }]).filter((r) => !r.ok && r.id !== 'accesible')
    for (const r of failed) problemas.push(`${RULE_LABEL[r.id]}: ${r.detalle[0]!.replace(`${i.rel}:`, 'línea ')}`)
    const errs = errorsBy.get(i.rel)
    if (errs) problemas.unshift(`${errs} error${errs > 1 ? 'es' : ''} de compilación`)
    // reemplazo solo para secciones (barra, tabla, carrusel…): una tarjeta o un botón propios se arreglan, no se cambian
    // y solo por algo de peso (accesibilidad, compilación o 2+ reglas): por un detalle se arregla, no se cambia
    const weighty = serious || !!errs || failed.length >= 2
    const reemplazo = weighty && kind && !PRIMITIVE_IDS.has(kind.id) ? [bestPiece(finder, kind, fp)].filter((x): x is string => !!x) : []
    componentes.push({ archivo: i.rel, nombres: i.exports, kind, problemas, reemplazo })
  }

  // huecos: imports locales que no resuelven, con lo que les pasa quien los usa
  const byModule = new Map<string, Hueco>()
  for (const i of infos)
    for (const imp of i.imports) {
      const r = resolveImport(dir, i.rel, imp.spec, fp.alias)
      if (r !== null) continue
      for (const name of imp.names.filter((n) => /^[A-Z]/.test(n))) {
        const key = `${imp.spec}#${name}`
        const h = byModule.get(key) ?? { componente: name, modulo: imp.spec, usadoEn: [], props: [], hijos: false, kind: null, sugerencias: [] }
        const u = i.uses.get(name)
        if (!h.usadoEn.includes(i.rel)) h.usadoEn.push(i.rel)
        if (u) {
          for (const p of u.props) if (!h.props.includes(p)) h.props.push(p)
          h.hijos ||= u.hijos
        }
        byModule.set(key, h)
      }
    }
  const huecos = [...byModule.values()]
  for (const h of huecos) {
    h.kind = classify([h.componente, posix.basename(h.modulo)])
    const query = h.kind ? h.kind.query : words(h.componente).join(' ')
    h.sugerencias = holeSuggestions(finder, query, h.kind, h.props, h.hijos, fp)
  }

  // mejoras: planos reconocidos (2+ imprescindibles o 3+ ranuras) a los que les falta alguna imprescindible
  const have = new Set(componentes.map((c) => c.kind?.id).filter(Boolean))
  const mejoras: Analisis['mejoras'] = []
  for (const b of BLUEPRINTS) {
    const core = b.slots.filter((s) => s.core && have.has(s.id)).length
    if (core < 2 && b.slots.filter((s) => have.has(s.id)).length < 3) continue
    for (const s of b.slots.filter((x) => x.core && !have.has(x.id))) {
      const kind = KINDS.find((k) => k.kind.id === s.id)!.kind
      mejoras.push({ plano: b.label, falta: kind, pieza: bestPiece(finder, kind, fp) })
    }
  }

  let nombre = basename(dir)
  try {
    nombre = (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name?: string }).name || nombre
  } catch {
    /* sin package.json */
  }
  if (!own.length) avisos.push(`No encontré código en ${fp.srcDir}/.`)
  return { dir, nombre, framework: fp.framework, componentes, huecos, mejoras, piezasPuzel, compila, avisos }
}

/** Cómo se arregla cada problema (para que el agente lo corrija sin buscar). */
function arreglo(p: string): string | null {
  if (/imagen sin alt/.test(p)) return 'alt descriptivo en cada <img> (alt="" si es decorativa)'
  if (/botón sin texto|enlace sin texto/.test(p)) return 'aria-label en el botón o enlace que solo tiene ícono'
  if (/onClick sin rol/.test(p)) return 'usa <button> (o role="button" + tabIndex={0} + onKeyDown)'
  if (/enlace sin href/.test(p)) return 'usa <button> para acciones'
  if (/^idempotencia/.test(p)) return 'el useEffect devuelve la limpieza (removeEventListener, clearInterval, disconnect)'
  if (/^render puro/.test(p)) return 'mueve azar, fecha o window a un useEffect (o un useState con función)'
  if (/^tema/.test(p)) return 'colores del tema (bg-primary, text-foreground, border-border) en vez de fijos'
  if (/^latencia/.test(p)) return 'listeners con { passive: true } o requestAnimationFrame; anima transform/opacity'
  if (/^keys/.test(p)) return 'key estable en cada elemento del .map'
  if (/^tipos/.test(p)) return 'tipo concreto en vez de any; sin @ts-ignore'
  if (/error(es)? de compilación/.test(p)) return 'corre puzel_fit o el typecheck y corrige esos errores'
  return null
}

/** Texto corto para la terminal y el agente (≤ ~40 líneas). */
export function formatAnalisis(a: Analisis, o: { all?: boolean } = {}): string {
  const known = a.componentes.filter((c) => c.kind)
  const domain = a.componentes.length - known.length
  const lines = [`Análisis de ${a.nombre} (${a.framework}): ${a.componentes.length} componentes, ${known.length} son piezas comunes y ${domain} propios del dominio${a.piezasPuzel ? ` · ${a.piezasPuzel} piezas de Puzel` : ''}.`]
  if (a.compila) lines.push(a.compila.ok ? 'Compila sin errores.' : `No compila: ${a.compila.errores} error${a.compila.errores === 1 ? '' : 'es'}.`)
  if (known.length) {
    lines.push('', 'Piezas comunes que ya tiene:')
    const by = new Map<string, string[]>()
    for (const c of known) by.set(c.kind!.label, [...(by.get(c.kind!.label) ?? []), c.archivo])
    const rows = [...by.entries()].sort((x, y) => y[1].length - x[1].length)
    for (const [label, files] of o.all ? rows : rows.slice(0, 14)) lines.push(`- ${label}: ${files.slice(0, 2).join(', ')}${files.length > 2 ? ` (+${files.length - 2})` : ''}`)
    if (!o.all && rows.length > 14) lines.push(`  … y ${rows.length - 14} tipos más (--all)`)
  }
  if (a.huecos.length) {
    lines.push('', 'Huecos (se importan pero no existen):')
    for (const h of a.huecos.slice(0, 8)) {
      const props = [...h.props, ...(h.hijos ? ['children'] : [])]
      lines.push(`- ${h.componente}${h.kind ? ` (${h.kind.label})` : ''} en ${h.usadoEn.slice(0, 2).join(', ')} · recibe ${props.length ? props.join(', ') : 'sin props'}`)
      for (const s of h.sugerencias)
        lines.push(`    ${s.id} · ${s.loc} líneas · ${props.length ? (s.falta.length ? `recibe ${s.recibe.length}/${props.length}, falta ${s.falta.join(', ')}` : 'recibe todo') : 'sin props que exigir'}`)
      if (!h.sugerencias.length) lines.push('    sin piezas parecidas en la biblioteca: escríbelo tú')
      else if (props.length && h.sugerencias.every((s) => !s.recibe.length))
        lines.push(`    ninguna recibe lo que le pasa el proyecto (${props.join(', ')}): sirven de punto de partida, pero hay que adaptarlas`)
    }
  }
  const bad = a.componentes.filter((c) => c.problemas.length)
  if (bad.length) {
    lines.push('', `Con problemas (${bad.length}):`)
    for (const c of o.all ? bad : bad.slice(0, 10)) {
      const como = [...new Set(c.problemas.map(arreglo).filter((x): x is string => !!x))]
      lines.push(`- ${c.archivo}: ${c.problemas.join('; ')}${como.length ? `\n    cómo: ${como.join('; ')}` : ''}${c.reemplazo.length ? `\n    o reemplázalo por ${c.reemplazo.join(', ')}` : ''}`)
    }
    if (!o.all && bad.length > 10) lines.push(`  … y ${bad.length - 10} más (--all)`)
  }
  if (a.mejoras.length) {
    lines.push('', 'No encontré un componente de (puede estar escrito dentro de una página):')
    for (const m of a.mejoras) lines.push(`- ${m.plano}: ${m.falta.label}${m.pieza ? ` → ${m.pieza}` : ''}`)
  }
  if (a.avisos.length) lines.push('', ...a.avisos)
  return lines.join('\n')
}
