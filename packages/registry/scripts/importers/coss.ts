/**
 * Importer de coss ui (ex Origin UI) — https://coss.com/ui · repo cosscom/ui (MIT).
 *
 *   tsx scripts/importers/coss.ts [--force] [--only button,p-button-1] [--cache <dir>]
 *
 * Fuente: registry shadcn público en https://coss.com/ui/r/registry.json (~600 entradas):
 *  - registry:ui    → primitivas sobre Base UI (@base-ui/react) → items/coss/<name>
 *  - registry:block → "particles" p-<comp>-<n> (variantes listas para usar) → items/coss/<comp>-<n>
 *                     + bloques multi-archivo (chat, chat-demo) → items/coss/<name>
 *  - registry:lib/hook → NO son items: se copian dentro de la carpeta de cada item que los usa
 *    (así cada item queda autocontenido para el exportador). `lib/utils` → @reg/lib/utils y
 *    `base-ui/*` (re-exports) → @base-ui/react/*.
 *
 * Reescrituras: @/registry/default/ui/x → @reg/coss/x/x · next/link → <a> · @daypicker/react → react-day-picker.
 * Los items que importan paquetes npm no instalados en @puzel/registry se omiten (y sus dependientes).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR, detectProps, fetchJson } from './shadcn-registry'

const BASE = 'https://coss.com/ui/r'
const LIB = 'coss'
const OUT = join(ITEMS_DIR, LIB)
const REG_ROOT = join(ITEMS_DIR, '..')

const argv = process.argv.slice(2)
const flag = (k: string) => argv.includes(k)
const arg = (k: string) => {
  const i = argv.indexOf(k)
  return i >= 0 ? argv[i + 1] : undefined
}
const FORCE = flag('--force')
const ONLY = arg('--only')?.split(',')
const CACHE = arg('--cache')

type RFile = { path: string; content?: string; type?: string; target?: string }
type RItem = {
  name: string
  type: string
  title?: string
  description?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RFile[]
  categories?: string[]
  meta?: { className?: string }
}

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const pascal = (s: string) => kebab(s).split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')
const titleCase = (s: string) => kebab(s).split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ')
const stripExt = (p: string) => p.replace(/\.(tsx?|jsx?)$/, '')
const base = (p: string) => posix.basename(p)

// ---------- categorías ----------
const COMP_CATEGORY: Record<string, Category> = {
  accordion: 'faq', alert: 'feedback', 'alert-dialog': 'dialog', autocomplete: 'input', avatar: 'avatar', badge: 'badge',
  breadcrumb: 'navigation', button: 'button', calendar: 'input', card: 'card', checkbox: 'toggle', 'checkbox-group': 'toggle',
  collapsible: 'layout', combobox: 'input', composer: 'input', command: 'menu', 'context-menu': 'menu', dialog: 'dialog',
  drawer: 'dialog', empty: 'feedback', field: 'form', fieldset: 'form', form: 'form', frame: 'card', group: 'layout',
  input: 'input', 'input-group': 'input', kbd: 'misc', label: 'form', menu: 'menu', meter: 'feedback', 'number-field': 'input',
  'otp-field': 'input', pagination: 'navigation', popover: 'dialog', 'preview-card': 'card', progress: 'feedback',
  'radio-group': 'toggle', 'scroll-area': 'scroll', select: 'input', separator: 'layout', sheet: 'dialog', sidebar: 'navigation',
  skeleton: 'loader', slider: 'input', spinner: 'loader', switch: 'toggle', table: 'table', tabs: 'tabs', textarea: 'input',
  toast: 'feedback', toggle: 'toggle', 'toggle-group': 'toggle', toolbar: 'menu', tooltip: 'feedback', chat: 'list',
  'chat-demo': 'mobile-screen', 'date-picker': 'input', 'segmented-control': 'tabs', 'text-editor': 'input', 'data-table': 'table',
}
const TAG_CATEGORY: Record<string, Category> = {
  calendar: 'input', 'date picker': 'input', form: 'form', validation: 'form', zod: 'form', table: 'table', tanstack: 'table',
  loading: 'loader', spinner: 'loader', dropdown: 'menu', toast: 'feedback', tabs: 'tabs', 'segmented control': 'tabs',
  search: 'input', avatar: 'avatar', badge: 'badge', navigation: 'navigation', pagination: 'navigation', card: 'card',
}
function categoriesFor(comp: string, tags: string[]): Category[] {
  const out = new Set<Category>()
  out.add(COMP_CATEGORY[comp] ?? 'misc')
  for (const t of tags) if (TAG_CATEGORY[t]) out.add(TAG_CATEGORY[t]!)
  return [...out].slice(0, 3)
}

// ---------- descripciones en español de las primitivas ----------
const UI_DESC: Record<string, string> = {
  accordion: 'Secciones plegables con encabezado; ideal para FAQ.',
  alert: 'Mensaje destacado con variantes info, éxito, advertencia y error.',
  'alert-dialog': 'Diálogo modal de confirmación para acciones destructivas.',
  autocomplete: 'Input con sugerencias filtradas mientras se escribe.',
  avatar: 'Imagen de perfil con fallback de iniciales.',
  badge: 'Etiqueta pequeña para estados y conteos.',
  breadcrumb: 'Ruta de navegación jerárquica.',
  button: 'Botón con variantes, tamaños y estado de carga.',
  calendar: 'Calendario para elegir fechas o rangos.',
  card: 'Contenedor con encabezado, cuerpo y pie.',
  checkbox: 'Casilla de verificación accesible.',
  'checkbox-group': 'Grupo de casillas con estado compartido.',
  collapsible: 'Bloque que se expande y contrae.',
  combobox: 'Select con búsqueda, selección simple o múltiple.',
  composer: 'Editor de mensajes enriquecido con menciones y adjuntos.',
  command: 'Paleta de comandos con búsqueda (⌘K).',
  'context-menu': 'Menú contextual al hacer clic derecho.',
  dialog: 'Ventana modal con encabezado, contenido y acciones.',
  drawer: 'Panel deslizable desde un borde, ideal para móvil.',
  empty: 'Estado vacío con ícono, texto y acción.',
  field: 'Campo de formulario con etiqueta, ayuda y error.',
  fieldset: 'Agrupa campos relacionados con leyenda.',
  form: 'Formulario con validación nativa de Base UI.',
  frame: 'Marco con encabezado para agrupar contenido.',
  group: 'Agrupa botones e inputs unidos visualmente.',
  input: 'Campo de texto de una línea.',
  'input-group': 'Input con complementos (íconos, texto, botones).',
  kbd: 'Representa teclas y atajos de teclado.',
  label: 'Etiqueta accesible para controles de formulario.',
  menu: 'Menú desplegable con ítems, grupos y submenús.',
  meter: 'Indicador de una magnitud dentro de un rango.',
  'number-field': 'Input numérico con botones de incremento.',
  'otp-field': 'Campo para códigos de un solo uso (OTP).',
  pagination: 'Navegación entre páginas de resultados.',
  popover: 'Contenido flotante anclado a un disparador.',
  'preview-card': 'Tarjeta de vista previa al pasar el cursor por un enlace.',
  progress: 'Barra de progreso determinada.',
  'radio-group': 'Grupo de opciones excluyentes.',
  'scroll-area': 'Área con barras de desplazamiento personalizadas.',
  select: 'Selector desplegable de opciones.',
  separator: 'Línea divisoria horizontal o vertical.',
  sheet: 'Panel lateral modal.',
  sidebar: 'Barra lateral de navegación colapsable.',
  skeleton: 'Marcador de posición mientras carga el contenido.',
  slider: 'Control deslizante de valor o rango.',
  spinner: 'Indicador de carga giratorio.',
  switch: 'Interruptor de encendido/apagado.',
  table: 'Tabla de datos con estilos coss.',
  tabs: 'Pestañas para alternar entre vistas.',
  textarea: 'Campo de texto multilínea.',
  toast: 'Notificaciones temporales apilables.',
  toggle: 'Botón con estado presionado.',
  'toggle-group': 'Grupo de toggles de selección simple o múltiple.',
  toolbar: 'Barra de herramientas con botones y grupos.',
  tooltip: 'Texto de ayuda al pasar el cursor.',
  chat: 'Primitivas de chat: burbujas, reacciones, respuestas y estados.',
  'chat-demo': 'Chat grupal interactivo con drawer responsivo y estados de conversación.',
}

// ---------- props enriquecidas a mano (componentes más útiles en el canvas) ----------
const SIZES = ['xs', 'sm', 'default', 'lg', 'xl']
const UI_PROPS: Record<string, { props: Record<string, PropField>; defaultProps?: Record<string, unknown> }> = {
  button: {
    props: {
      children: { type: 'slot', label: 'Contenido' },
      variant: { type: 'select', label: 'Variante', options: ['default', 'secondary', 'outline', 'ghost', 'link', 'destructive', 'destructive-outline'], default: 'default' },
      size: { type: 'select', label: 'Tamaño', options: [...SIZES, 'icon'], default: 'default' },
      loading: { type: 'boolean', label: 'Cargando', default: false },
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
    defaultProps: { children: 'Continuar' },
  },
  badge: {
    props: {
      children: { type: 'slot', label: 'Contenido' },
      variant: { type: 'select', label: 'Variante', options: ['default', 'secondary', 'outline', 'info', 'success', 'warning', 'error', 'destructive'], default: 'default' },
      size: { type: 'select', label: 'Tamaño', options: ['sm', 'default', 'lg'], default: 'default' },
    },
    defaultProps: { children: 'Nuevo' },
  },
  input: {
    props: {
      placeholder: { type: 'text', label: 'Placeholder', default: 'tu@correo.com' },
      size: { type: 'select', label: 'Tamaño', options: ['sm', 'default', 'lg'], default: 'default' },
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
  },
  textarea: {
    props: {
      placeholder: { type: 'text', label: 'Placeholder', default: 'Escribe tu mensaje…' },
      size: { type: 'select', label: 'Tamaño', options: ['sm', 'default', 'lg'], default: 'default' },
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
  },
  kbd: { props: { children: { type: 'slot', label: 'Tecla' } }, defaultProps: { children: '⌘K' } },
  spinner: { props: {} },
  switch: { props: { defaultChecked: { type: 'boolean', label: 'Activado', default: true }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } } },
  checkbox: { props: { defaultChecked: { type: 'boolean', label: 'Marcado', default: true }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } } },
  toggle: {
    props: {
      children: { type: 'slot', label: 'Contenido' },
      variant: { type: 'select', label: 'Variante', options: ['default', 'outline'], default: 'default' },
      size: { type: 'select', label: 'Tamaño', options: ['sm', 'default', 'lg'], default: 'default' },
    },
    defaultProps: { children: 'Negrita' },
  },
  skeleton: { props: {}, defaultProps: { className: 'h-24 w-64' } },
  separator: { props: { orientation: { type: 'select', label: 'Orientación', options: ['horizontal', 'vertical'], default: 'horizontal' } } },
}

// ---------- tokens extra de coss (info/success/warning/destructive-foreground) ----------
const TOKEN_RE = /\b(?:text|bg|border|ring|outline|fill|stroke|from|to|via|shadow)-(?:info|success|warning|destructive-foreground)\b/
const THEME_CSS = `/* Tokens semánticos de coss ui (info / success / warning) — valores de la paleta Tailwind */
@theme inline {
  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-destructive-foreground: var(--destructive-foreground);
}
:root {
  --info: oklch(62.3% 0.214 259.815);
  --info-foreground: oklch(48.8% 0.243 264.376);
  --success: oklch(69.6% 0.17 162.48);
  --success-foreground: oklch(50.8% 0.118 165.612);
  --warning: oklch(76.9% 0.188 70.08);
  --warning-foreground: oklch(55.5% 0.163 48.998);
  --destructive-foreground: oklch(50.5% 0.213 27.518);
}
.dark {
  --info: oklch(62.3% 0.214 259.815);
  --info-foreground: oklch(70.7% 0.165 254.624);
  --success: oklch(69.6% 0.17 162.48);
  --success-foreground: oklch(76.5% 0.177 163.223);
  --warning: oklch(76.9% 0.188 70.08);
  --warning-foreground: oklch(82.8% 0.189 84.429);
  --destructive-foreground: oklch(70.4% 0.191 22.216);
}
`

// ---------- paquetes instalados ----------
const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8'))
const installed = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
const pkgName = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)
const NPM_REWRITE: Record<string, string> = { '@daypicker/react': 'react-day-picker' }
const normDep = (d: string) => {
  const n = d.replace(/(.)@[^/]*$/, '$1')
  return NPM_REWRITE[n] ?? n
}

// ---------- descarga ----------
async function getJson<T>(name: string): Promise<T> {
  const cached = CACHE && join(CACHE, `${name}.json`)
  if (cached && existsSync(cached)) return JSON.parse(readFileSync(cached, 'utf8')) as T
  const j = await fetchJson<T>(`${BASE}/${name}.json`)
  if (cached) mkdirSync(CACHE!, { recursive: true }), writeFileSync(cached, JSON.stringify(j))
  return j
}
async function pool<T, R>(xs: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length)
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < xs.length) {
      const k = i++
      out[k] = await fn(xs[k]!)
    }
  }))
  return out
}

// ---------- reescritura de imports ----------
type Ctx = {
  /** path original sin extensión → nombre de archivo plano (sin ext) dentro del item */
  local: Map<string, string>
  /** libs/hooks a copiar al item: path sin ext → contenido */
  extra: Map<string, string>
  regDeps: Set<string>
  npm: Set<string>
}
/** carpetas de bloques multi-archivo (chat, chat-demo) → nombre del item */
const blockDirs = new Map<string, string>()
/** libs/hooks del registry: path sin ext → { file, content } */
const libFiles = new Map<string, { file: string; content: string }>()

function rewrite(code: string, filePath: string, ctx: Ctx): string {
  let out = code.replace(/(from\s+|import\s+|import\(\s*)(['"])([^'"]+)\2/g, (_m, pre: string, q: string, spec: string) => {
    const r = resolveSpec(spec, filePath, ctx)
    return `${pre}${q}${r}${q}`
  })
  // next/link → <a>
  if (/from\s+['"]next\/link['"]/.test(out)) {
    out = out
      .replace(/^import\s+Link\s+from\s+['"]next\/link['"];?\s*\n/m, '')
      .replace(/<Link(\s|>)/g, '<a$1')
      .replace(/<\/Link>/g, '</a>')
  }
  return out
}

function resolveSpec(spec: string, filePath: string, ctx: Ctx): string {
  if (spec.startsWith('.')) {
    const target = posix.normalize(posix.join(posix.dirname(filePath), spec))
    const t = stripExt(target)
    if (ctx.local.has(t)) return `./${ctx.local.get(t)}`
    const m = t.match(/^registry\/default\/([^/]+)\/(.+)$/)
    if (m && blockDirs.has(m[1]!)) {
      ctx.regDeps.add(`${LIB}/${blockDirs.get(m[1]!)}`)
      return `@reg/${LIB}/${blockDirs.get(m[1]!)}/${base(m[2]!)}`
    }
    return spec
  }
  if (spec === '@/lib/utils' || spec === '@/registry/default/lib/utils') return '@reg/lib/utils'
  let m = spec.match(/^@\/registry\/default\/ui\/([^/]+)$/)
  if (m) {
    ctx.regDeps.add(`${LIB}/${m[1]}`)
    return `@reg/${LIB}/${m[1]}/${m[1]}`
  }
  m = spec.match(/^@\/registry\/default\/base-ui\/([^/]+)$/)
  if (m) {
    ctx.npm.add('@base-ui/react')
    return `@base-ui/react/${m[1]}`
  }
  m = spec.match(/^@\/registry\/default\/(lib|hooks)\/([^/]+)$/)
  if (m) {
    const key = `registry/default/${m[1]}/${m[2]}`
    const lf = libFiles.get(key)
    if (lf) {
      ctx.extra.set(key, lf.content)
      return `./${stripExt(lf.file)}`
    }
    return spec
  }
  m = spec.match(/^@\/registry\/default\/([^/]+)\/(.+)$/)
  if (m && ctx.local.has(stripExt(spec.slice(2)))) return `./${ctx.local.get(stripExt(spec.slice(2)))}`
  if (m && blockDirs.has(m[1]!)) {
    ctx.regDeps.add(`${LIB}/${blockDirs.get(m[1]!)}`)
    return `@reg/${LIB}/${blockDirs.get(m[1]!)}/${base(m[2]!)}`
  }
  if (NPM_REWRITE[spec]) return NPM_REWRITE[spec]!
  if (spec === 'next/link') return spec // se elimina en rewrite()
  if (!spec.startsWith('@/') && !spec.startsWith('@reg/')) ctx.npm.add(pkgName(spec))
  return spec
}

type Planned = {
  name: string
  comp: string
  kind: 'ui' | 'particle' | 'block'
  src: RItem
  files: { file: string; content: string }[]
  demo?: string
  regDeps: Set<string>
  npm: Set<string>
  exportName: string
}

/** Materializa archivos de un registry item: aplana rutas, reescribe imports y copia libs locales. */
function materialize(files: RFile[]): { files: { file: string; content: string }[]; regDeps: Set<string>; npm: Set<string> } {
  const ctx: Ctx = { local: new Map(), extra: new Map(), regDeps: new Set(), npm: new Set() }
  const used = new Set<string>()
  const flat = (p: string) => {
    let f = base(p)
    while (used.has(f)) f = `x-${f}`
    used.add(f)
    return f
  }
  const named = files.filter((f) => f.content != null).map((f) => ({ path: f.path, file: flat(f.path), content: f.content! }))
  for (const f of named) ctx.local.set(stripExt(f.path), stripExt(f.file))
  const out = named.map((f) => ({ file: f.file, content: rewrite(f.content, f.path, ctx) }))
  // libs/hooks copiados (y sus propias dependencias locales, transitivamente)
  const done = new Set<string>()
  for (let guard = 0; guard < 10; guard++) {
    const pending = [...ctx.extra.keys()].filter((k) => !done.has(k))
    if (!pending.length) break
    for (const k of pending) {
      done.add(k)
      const lf = libFiles.get(k)!
      if (out.some((o) => o.file === lf.file)) continue
      out.push({ file: lf.file, content: rewrite(lf.content, `${k}.ts`, ctx) })
    }
  }
  ctx.regDeps.delete(`${LIB}/utils`)
  return { files: out, regDeps: ctx.regDeps, npm: ctx.npm }
}

function exportNameOf(code: string, fallback: string): string {
  const named = [...code.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+([A-Z][\w$]*)/g)].map((m) => m[1]!)
  if (named.includes(fallback)) return fallback
  const comp = named.find((n) => !/Props$|Variants$|Context$|^use/.test(n))
  return comp ?? named[0] ?? 'default'
}

/** `export default function Particle()` → `export function <Name>()` (export nombrado, convención del registry) */
function namedParticle(code: string, exportName: string): string {
  if (/export\s+default\s+function\s+\w+\s*\(/.test(code)) return code.replace(/export\s+default\s+function\s+(\w+)\s*\(/, `export function ${exportName}(`)
  if (/export\s+default\s+function\s*\(/.test(code)) return code.replace(/export\s+default\s+function\s*\(/, `export function ${exportName}(`)
  return code
}

function previewFor(comp: string, tags: string[], kind: Planned['kind']): ItemInput['preview'] {
  if (comp === 'chat-demo') return { height: 640, layout: 'fill', theme: 'both' }
  if (comp === 'chat') return { height: 560, layout: 'padded', theme: 'both' }
  if (comp === 'sidebar') return { height: 560, layout: 'fill', theme: 'both' }
  if (['calendar', 'date-picker'].includes(comp) || tags.includes('calendar') || tags.includes('date picker')) return { height: 440, layout: 'centered', theme: 'both' }
  if (comp === 'table' || tags.includes('table')) return { height: 440, layout: 'centered', theme: 'both' }
  if (['composer', 'text-editor', 'card', 'form', 'frame', 'empty'].includes(comp)) return { height: 400, layout: 'centered', theme: 'both' }
  void kind
  return { height: 320, layout: 'centered', theme: 'both' }
}

async function main() {
  const index = await getJson<{ items: RItem[] }>('registry')
  const metas = index.items
  const all = await pool(metas, 16, (m) => getJson<RItem>(m.name).catch((e) => (console.warn(`! ${m.name}: ${e}`), null)))
  const full = new Map<string, RItem>()
  metas.forEach((m, i) => all[i] && full.set(m.name, { ...m, ...all[i]!, categories: m.categories ?? all[i]!.categories, meta: m.meta }))

  for (const it of full.values()) {
    if (it.type === 'registry:lib' || it.type === 'registry:hook')
      for (const f of it.files ?? []) if (f.content) libFiles.set(stripExt(f.path), { file: base(f.path), content: f.content })
    if (it.type === 'registry:block' || it.type === 'registry:ui')
      for (const f of it.files ?? []) {
        const m = f.path.match(/^registry\/default\/([^/]+)\/.+\//) ?? f.path.match(/^registry\/default\/([^/]+)\/[^/]+$/)
        if (m && m[1] === it.name) blockDirs.set(m[1]!, it.name)
      }
  }

  const planned = new Map<string, Planned>()
  for (const it of full.values()) {
    if (it.type !== 'registry:ui' && it.type !== 'registry:block') continue
    const pm = it.name.match(/^p-(.+)-(\d+)$/)
    const kind: Planned['kind'] = it.type === 'registry:ui' ? 'ui' : pm ? 'particle' : 'block'
    const name = pm ? `${pm[1]}-${pm[2]}` : it.name
    const comp = pm ? pm[1]! : it.name
    const { files, regDeps, npm } = materialize(it.files ?? [])
    if (!files.length) continue
    // archivo principal primero
    const mainIdx = Math.max(0, files.findIndex((f) => stripExt(f.file) === it.name || stripExt(f.file) === name))
    files.unshift(...files.splice(mainIdx, 1))
    let exportName: string
    if (kind === 'particle') {
      exportName = `${pascal(comp)}${pm![2]}`
      files[0]!.content = namedParticle(files[0]!.content, exportName)
    } else exportName = exportNameOf(files[0]!.content, pascal(name))
    planned.set(name, { name, comp, kind, src: it, files, regDeps, npm, exportName })
  }

  // demos de primitivas: su primera particle (o chat-demo para chat)
  for (const p of planned.values()) {
    if (p.kind !== 'ui' && p.name !== 'chat') continue
    const first = full.get(`p-${p.name}-1`)
    if (first) {
      const m = materialize(first.files ?? [])
      if (m.files.length === 1) {
        p.demo = m.files[0]!.content
        for (const d of m.regDeps) if (d !== `${LIB}/${p.name}`) p.regDeps.add(d)
        for (const d of m.npm) p.npm.add(d)
      }
    } else if (p.name === 'chat' && planned.has('chat-demo')) {
      p.demo = `import { ${planned.get('chat-demo')!.exportName} } from '@reg/coss/chat-demo/chat-demo'\n\nexport default function Demo() {\n  return <${planned.get('chat-demo')!.exportName} />\n}\n`
      p.regDeps.add(`${LIB}/chat-demo`)
    }
  }

  // omitir los que usan paquetes no instalados (y sus dependientes, transitivamente)
  const skipped = new Map<string, string>()
  for (const p of planned.values()) {
    const miss = [...p.npm].filter((n) => !installed.has(n) && n !== 'react' && n !== 'react-dom')
    if (miss.length) skipped.set(p.name, `npm: ${miss.join(', ')}`)
  }
  for (let changed = true; changed; ) {
    changed = false
    for (const p of planned.values()) {
      if (skipped.has(p.name)) continue
      const bad = [...p.regDeps].find((d) => skipped.has(d.split('/')[1]!) || !planned.has(d.split('/')[1]!))
      if (bad) skipped.set(p.name, `depende de ${bad}`), (changed = true)
    }
  }

  // escribir
  let written = 0
  const today = new Date().toISOString().slice(0, 10)
  for (const p of planned.values()) {
    if (ONLY && !ONLY.includes(p.name) && !ONLY.includes(p.src.name)) continue
    if (skipped.has(p.name)) continue
    const dir = join(OUT, p.name)
    if (existsSync(join(dir, 'item.json')) && !FORCE) continue
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    for (const f of p.files) writeFileSync(join(dir, f.file), f.content)
    if (p.demo) writeFileSync(join(dir, 'demo.tsx'), p.demo)
    const usesTokens = p.files.some((f) => TOKEN_RE.test(f.content))
    if (usesTokens && p.kind !== 'particle') writeFileSync(join(dir, 'theme.css'), THEME_CSS)

    const tags = (p.src.categories ?? []).filter((t) => t !== p.comp.replace(/-/g, ' '))
    const manual = UI_PROPS[p.name]
    const props = p.kind === 'particle' ? {} : (manual?.props ?? detectProps(p.files[0]!.content, p.exportName))
    const srcDesc = p.src.description ?? ''
    const isUi = p.kind !== 'particle'
    const item: ItemInput = {
      name: p.name,
      title: isUi ? titleCase(p.name) : srcDesc ? srcDesc[0]!.toUpperCase() + srcDesc.slice(1) : `${titleCase(p.comp)} ${p.name.split('-').pop()}`,
      description: isUi ? (UI_DESC[p.name] ?? srcDesc) : `Particle de ${titleCase(p.comp)} de coss ui.`,
      library: LIB,
      categories: categoriesFor(p.comp, p.src.categories ?? []),
      tags: [...new Set([p.comp.replace(/-/g, ' '), ...tags, isUi ? 'primitiva' : 'particle', 'base-ui'])],
      platforms: ['web'],
      runtime: 'react',
      exportName: p.exportName,
      files: p.files.map((f) => f.file),
      ...(p.demo ? { demo: 'demo.tsx' } : {}),
      ...(usesTokens && p.kind !== 'particle' ? { tailwindCss: 'theme.css' } : {}),
      dependencies: [...new Set([...(p.src.dependencies ?? []).map(normDep), ...[...p.npm].filter((n) => n !== 'react' && n !== 'react-dom')])].sort(),
      registryDependencies: [...p.regDeps].filter((d) => d !== `${LIB}/${p.name}`).sort(),
      props,
      defaultProps: manual?.defaultProps ?? {},
      preview: previewFor(p.comp, p.src.categories ?? [], p.kind),
      source: {
        url: isUi ? `https://coss.com/ui/docs/components/${p.kind === 'ui' ? p.name : p.comp}` : `https://coss.com/ui/particles`,
        repo: 'https://github.com/cosscom/ui',
        license: 'MIT',
        licenseKind: 'permissive',
        author: 'coss.com y Origin UI',
      },
      status: 'untested',
      addedAt: today,
    }
    writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
    written++
  }
  console.log(`coss: ${planned.size} planificados · ${written} escritos · ${skipped.size} omitidos`)
  for (const [n, why] of skipped) console.log(`  - omitido ${n}: ${why}`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
