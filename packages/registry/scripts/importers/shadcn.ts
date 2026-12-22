/**
 * Importer de shadcn/ui (estilo new-york-v4) → items/shadcn/*
 *
 *   tsx scripts/importers/shadcn.ts                 # importa todo lo que falte (no pisa items existentes)
 *   tsx scripts/importers/shadcn.ts --force         # re-importa todo (¡pisa arreglos manuales!)
 *   tsx scripts/importers/shadcn.ts --only ui|blocks|charts|calendar|extras
 *   tsx scripts/importers/shadcn.ts --name sidebar-07 --force
 *
 * Fuentes:
 *  - índice: https://ui.shadcn.com/r/styles/new-york-v4/registry.json
 *  - componentes base (registry:ui) + su demo <name>-demo.json      → importRegistryItem()
 *  - blocks (dashboard-01, sidebar-*, login-*, signup-*) y charts     → importBlock() (multi-archivo, aplanado)
 *  - calendar-* (solo existen en el estilo new-york v3, usan la ui calendar de v4)
 *  - extras: ejemplos con identidad propia (data-table, date-picker, typography)
 *
 * Transformaciones de blocks:
 *  - imports internos del block ("…/blocks/<b>/components/x") → "./x" (todo queda plano en la carpeta del item)
 *  - "…/ui/x" → "@reg/shadcn/x/x" · "…/hooks/x" → "@reg/lib/hooks/x" · utils → "@reg/lib/utils"
 *  - @tabler/icons-react (no instalado) → lucide-react con alias (mismo nombre en el cuerpo)
 *  - imágenes locales inexistentes (/placeholder.svg, /avatars/*.jpg) → data-URI SVG
 *  - `export default function Page()` → export nombrado <PascalName> (+ default)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR, detectExportName, detectProps, fetchJson, importRegistryItem } from './shadcn-registry'

const LIB = 'shadcn'
const V4 = 'https://ui.shadcn.com/r/styles/new-york-v4'
const V3 = 'https://ui.shadcn.com/r/styles/new-york'
const REPO = 'https://github.com/shadcn-ui/ui'
const LICENSE = { license: 'MIT', licenseKind: 'permissive' as const, repo: REPO, author: 'shadcn' }

const argv = process.argv.slice(2)
const force = argv.includes('--force')
const argOf = (k: string) => {
  const i = argv.indexOf(k)
  return i >= 0 ? argv[i + 1] : undefined
}
const only = argOf('--only')
const onlyName = argOf('--name')

type RegFile = { path: string; content?: string; type?: string }
type RegItem = {
  name: string
  type: string
  title?: string
  description?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RegFile[]
  meta?: Record<string, unknown>
}

const kebab = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
const pascal = (s: string) =>
  kebab(s)
    .split('-')
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join('')
const titleCase = (s: string) =>
  kebab(s)
    .split('-')
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(' ')

// ---------------------------------------------------------------------------------------------
// Metadatos en español de los componentes base
// ---------------------------------------------------------------------------------------------
const UI: Record<string, { cat: Category[]; es: string; tags?: string[]; height?: number }> = {
  accordion: { cat: ['faq', 'layout'], es: 'Secciones apilables que se expanden y contraen para mostrar contenido.' },
  alert: { cat: ['feedback'], es: 'Aviso destacado para llamar la atención del usuario.' },
  'alert-dialog': { cat: ['dialog'], es: 'Diálogo modal que interrumpe al usuario y espera una confirmación.' },
  'aspect-ratio': { cat: ['media', 'layout'], es: 'Mantiene una proporción fija para imágenes, videos o mapas.' },
  avatar: { cat: ['avatar'], es: 'Imagen de perfil con iniciales de respaldo.' },
  badge: { cat: ['badge'], es: 'Etiqueta pequeña para estados, categorías o contadores.' },
  breadcrumb: { cat: ['navigation'], es: 'Ruta de navegación jerárquica (migas de pan).' },
  button: { cat: ['button'], es: 'Botón con variantes y tamaños.' },
  'button-group': { cat: ['button'], es: 'Agrupa botones relacionados en un solo control.' },
  calendar: { cat: ['input', 'form'], es: 'Calendario para elegir fechas o rangos (react-day-picker).', tags: ['calendar', 'fecha'], height: 400 },
  card: { cat: ['card'], es: 'Tarjeta con encabezado, contenido y pie.' },
  carousel: { cat: ['carousel'], es: 'Carrusel con gestos y navegación (Embla).' },
  chart: { cat: ['chart'], es: 'Contenedor de gráficos sobre Recharts con temas, tooltip y leyenda.', height: 360 },
  checkbox: { cat: ['input', 'form'], es: 'Casilla de verificación.' },
  collapsible: { cat: ['layout'], es: 'Panel que muestra u oculta contenido.' },
  combobox: { cat: ['input', 'menu'], es: 'Selector con búsqueda y autocompletado.', height: 360 },
  command: { cat: ['menu', 'input'], es: 'Paleta de comandos con búsqueda rápida (cmdk).', height: 380 },
  'context-menu': { cat: ['menu'], es: 'Menú contextual que aparece con clic derecho.' },
  dialog: { cat: ['dialog'], es: 'Ventana modal superpuesta al contenido.' },
  drawer: { cat: ['dialog', 'mobile-screen'], es: 'Panel inferior deslizable, ideal para móvil (Vaul).' },
  'dropdown-menu': { cat: ['menu'], es: 'Menú desplegable de acciones u opciones.' },
  empty: { cat: ['feedback'], es: 'Estado vacío con ícono, mensaje y acciones.' },
  field: { cat: ['form'], es: 'Primitivas para componer campos de formulario accesibles.', height: 480 },
  form: { cat: ['form'], es: 'Formularios con React Hook Form y validación con Zod.', height: 380 },
  'hover-card': { cat: ['card', 'dialog'], es: 'Tarjeta de vista previa al pasar el cursor sobre un enlace.' },
  input: { cat: ['input', 'form'], es: 'Campo de texto.' },
  'input-group': { cat: ['input', 'form'], es: 'Input con íconos, botones o texto adosados.', height: 420 },
  'input-otp': { cat: ['input', 'auth'], es: 'Entrada de código de un solo uso (OTP) con casillas.' },
  item: { cat: ['list'], es: 'Fila versátil para listas: ícono, título, descripción y acciones.' },
  label: { cat: ['form'], es: 'Etiqueta accesible asociada a un control.' },
  menubar: { cat: ['menu', 'navigation'], es: 'Barra de menús horizontal estilo aplicación de escritorio.' },
  'navigation-menu': { cat: ['navigation', 'menu'], es: 'Menú de navegación con paneles desplegables.', height: 420 },
  pagination: { cat: ['navigation'], es: 'Paginación con anterior, siguiente y páginas.' },
  popover: { cat: ['dialog'], es: 'Contenido flotante anclado a un disparador.' },
  progress: { cat: ['feedback', 'loader'], es: 'Barra de progreso.' },
  'radio-group': { cat: ['input', 'form'], es: 'Grupo de opciones exclusivas.' },
  resizable: { cat: ['layout'], es: 'Paneles redimensionables arrastrando el divisor.' },
  'scroll-area': { cat: ['scroll', 'layout'], es: 'Área con scroll y barras personalizadas.' },
  select: { cat: ['input', 'form'], es: 'Selector desplegable de opciones.' },
  separator: { cat: ['layout'], es: 'Línea divisoria horizontal o vertical.' },
  sheet: { cat: ['dialog'], es: 'Panel lateral deslizable sobre el contenido.' },
  sidebar: { cat: ['navigation', 'layout'], es: 'Barra lateral componible, colapsable y responsiva.', height: 560 },
  skeleton: { cat: ['loader'], es: 'Marcador de carga con forma del contenido.' },
  slider: { cat: ['input'], es: 'Control deslizante para elegir un valor o rango.' },
  sonner: { cat: ['feedback'], es: 'Notificaciones tipo toast (Sonner).' },
  spinner: { cat: ['loader'], es: 'Indicador de carga giratorio.' },
  switch: { cat: ['toggle', 'input'], es: 'Interruptor de encendido/apagado.' },
  table: { cat: ['table'], es: 'Tabla semántica con estilos.', height: 420 },
  tabs: { cat: ['tabs'], es: 'Pestañas para alternar entre vistas.', height: 400 },
  textarea: { cat: ['input', 'form'], es: 'Campo de texto multilínea.' },
  toggle: { cat: ['toggle', 'button'], es: 'Botón de dos estados.' },
  'toggle-group': { cat: ['toggle', 'button'], es: 'Grupo de botones de dos estados.' },
  tooltip: { cat: ['feedback'], es: 'Texto de ayuda al pasar el cursor o enfocar.' },
  kbd: { cat: ['misc'], es: 'Muestra atajos y teclas del teclado.' },
  'native-select': { cat: ['input', 'form'], es: 'Select nativo del navegador con estilos.' },
  direction: { cat: ['misc'], es: 'Proveedor de dirección de texto (LTR/RTL) para los componentes.' },
  attachment: { cat: ['media', 'list'], es: 'Adjuntos de archivos para interfaces de chat.', tags: ['chat', 'ai'] },
  bubble: { cat: ['card'], es: 'Burbuja de mensaje para interfaces de chat.', tags: ['chat', 'ai'] },
  marker: { cat: ['badge'], es: 'Marcador de estado o separador dentro de una conversación.', tags: ['chat', 'ai'] },
  message: { cat: ['card', 'list'], es: 'Mensaje de conversación con avatar, autor y contenido.', tags: ['chat', 'ai'] },
  'message-scroller': { cat: ['scroll'], es: 'Contenedor de mensajes con auto-scroll al final.', tags: ['chat', 'ai'] },
}
/** demo alternativo cuando no existe <name>-demo */
const DEMO_ALIAS: Record<string, string> = { chart: 'chart-bar-demo', form: 'form-rhf-demo' }

// ---------------------------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------------------------
const SIDEBAR_ES: Record<string, string> = {
  '01': 'Barra lateral simple con navegación agrupada por secciones.',
  '02': 'Barra lateral con secciones colapsables.',
  '03': 'Barra lateral con submenús.',
  '04': 'Barra lateral flotante con submenús.',
  '05': 'Barra lateral con submenús colapsables.',
  '06': 'Barra lateral con submenús como menús desplegables.',
  '07': 'Barra lateral que se colapsa a íconos.',
  '08': 'Barra lateral inset con navegación secundaria.',
  '09': 'Barras laterales anidadas y colapsables (estilo cliente de correo).',
  '10': 'Barra lateral con acciones en popover.',
  '11': 'Barra lateral con árbol de archivos colapsable.',
  '12': 'Barra lateral con calendario.',
  '13': 'Barra lateral dentro de un diálogo (ajustes).',
  '14': 'Barra lateral a la derecha.',
  '15': 'Barras laterales a la izquierda y a la derecha.',
  '16': 'Barra lateral con encabezado de sitio fijo.',
}
const AUTH_ES: Record<string, string> = {
  'login-01': 'Formulario de inicio de sesión simple.',
  'login-02': 'Inicio de sesión a dos columnas con imagen de portada.',
  'login-03': 'Inicio de sesión sobre fondo atenuado con proveedores sociales.',
  'login-04': 'Inicio de sesión con formulario e imagen en una tarjeta.',
  'login-05': 'Inicio de sesión solo con email (enlace mágico).',
  'signup-01': 'Formulario de registro simple.',
  'signup-02': 'Registro a dos columnas con imagen de portada.',
  'signup-03': 'Registro sobre fondo atenuado.',
  'signup-04': 'Registro con formulario e imagen en una tarjeta.',
  'signup-05': 'Registro simple con proveedores sociales.',
}
const CHART_KIND: Record<string, string> = {
  area: 'Gráfico de área',
  bar: 'Gráfico de barras',
  line: 'Gráfico de líneas',
  pie: 'Gráfico circular',
  radar: 'Gráfico de radar',
  radial: 'Gráfico radial',
  tooltip: 'Tooltip de gráfico',
}
const CHART_VARIANT: Record<string, string> = {
  default: 'básico',
  axes: 'con ejes',
  gradient: 'con degradado',
  icons: 'con íconos',
  interactive: 'interactivo',
  legend: 'con leyenda',
  linear: 'lineal',
  'stacked-expand': 'apilado al 100 %',
  stacked: 'apilado',
  step: 'escalonado',
  active: 'con barra activa',
  horizontal: 'horizontal',
  'label-custom': 'con etiquetas personalizadas',
  label: 'con etiquetas',
  mixed: 'mixto',
  multiple: 'múltiple',
  negative: 'con valores negativos',
  'dots-colors': 'con puntos de colores',
  'dots-custom': 'con puntos personalizados',
  dots: 'con puntos',
  'donut-active': 'dona con sector activo',
  'donut-text': 'dona con texto central',
  donut: 'dona',
  'label-list': 'con lista de etiquetas',
  'separator-none': 'sin separadores',
  simple: 'simple',
  'grid-circle-fill': 'grilla circular con relleno',
  'grid-circle-no-lines': 'grilla circular sin radios',
  'grid-circle': 'grilla circular',
  'grid-custom': 'grilla personalizada',
  'grid-fill': 'grilla con relleno',
  'grid-none': 'sin grilla',
  'lines-only': 'solo líneas',
  radius: 'con eje radial',
  grid: 'con grilla',
  shape: 'con forma',
  text: 'con texto',
  'indicator-line': 'indicador de línea',
  'indicator-none': 'sin indicador',
  'label-none': 'sin etiqueta',
  'label-formatter': 'con formateador de etiqueta',
  formatter: 'con formateador',
  advanced: 'avanzado',
}
const CALENDAR_ES: Record<string, string> = {
  '01': 'Calendario simple.',
  '02': 'Varios meses con selección única.',
  '03': 'Varios meses con selección múltiple.',
  '04': 'Un mes con selección de rango.',
  '05': 'Varios meses con selección de rango.',
  '06': 'Selección de rango con mínimo de días.',
  '07': 'Selección de rango con mínimo y máximo de días.',
  '08': 'Calendario con días deshabilitados.',
  '09': 'Calendario con fines de semana deshabilitados.',
  '10': 'Calendario con botón "Hoy".',
  '11': 'Inicio y fin de mes.',
  '12': 'Calendario localizado.',
  '13': 'Con desplegables de mes y año.',
  '14': 'Con días reservados o no disponibles.',
  '15': 'Con números de semana.',
  '16': 'Con selector de hora.',
  '17': 'Con selector de hora en línea.',
  '18': 'Tamaño variable.',
  '19': 'Con atajos predefinidos.',
  '20': 'Con horarios predefinidos.',
  '21': 'Días y formateadores personalizados.',
  '22': 'Selector de fecha.',
  '23': 'Selector de rango de fechas.',
  '24': 'Selector de fecha y hora.',
  '25': 'Selector de rango de fecha y hora.',
  '26': 'Rango de fechas con hora.',
  '27': 'Filtro de gráfico por fechas.',
  '28': 'Input con selector de fecha.',
  '29': 'Selector de fecha en lenguaje natural.',
  '30': 'Con little-date.',
  '31': 'Con franjas de eventos.',
  '32': 'Selector de fecha dentro de un drawer.',
}

/** ejemplos que merecen ser items propios */
const EXTRAS: { name: string; example: string; title: string; es: string; cat: Category[]; height?: number; layout?: 'centered' | 'padded' | 'fill' }[] = [
  { name: 'data-table', example: 'data-table-demo', title: 'Data Table', es: 'Tabla de datos con orden, filtro, selección y paginación (TanStack Table).', cat: ['table', 'dashboard'], height: 560, layout: 'padded' },
  { name: 'date-picker', example: 'date-picker-demo', title: 'Date Picker', es: 'Selector de fecha en popover.', cat: ['input', 'form'], height: 420 },
  { name: 'date-picker-with-range', example: 'date-picker-with-range', title: 'Date Range Picker', es: 'Selector de rango de fechas con dos meses.', cat: ['input', 'form'], height: 420 },
  { name: 'date-picker-with-presets', example: 'date-picker-with-presets', title: 'Date Picker con atajos', es: 'Selector de fecha con atajos (hoy, mañana, en una semana).', cat: ['input', 'form'], height: 460 },
  { name: 'typography', example: 'typography-demo', title: 'Typography', es: 'Estilos tipográficos: títulos, párrafos, citas, listas y tablas.', cat: ['layout', 'misc'], height: 640, layout: 'padded' },
]

// ---------------------------------------------------------------------------------------------
// Transformaciones
// ---------------------------------------------------------------------------------------------
const TABLER_TO_LUCIDE: Record<string, string> = {
  Icon: 'LucideIcon',
  IconCamera: 'Camera',
  IconChartBar: 'ChartBar',
  IconDashboard: 'LayoutDashboard',
  IconDatabase: 'Database',
  IconFileAi: 'FileCode2',
  IconFileDescription: 'FileText',
  IconFileWord: 'FileType',
  IconFolder: 'Folder',
  IconHelp: 'CircleHelp',
  IconInnerShadowTop: 'Sparkles',
  IconListDetails: 'ListChecks',
  IconReport: 'ClipboardList',
  IconSearch: 'Search',
  IconSettings: 'Settings',
  IconUsers: 'Users',
  IconChevronDown: 'ChevronDown',
  IconChevronLeft: 'ChevronLeft',
  IconChevronRight: 'ChevronRight',
  IconChevronsLeft: 'ChevronsLeft',
  IconChevronsRight: 'ChevronsRight',
  IconCircleCheckFilled: 'CircleCheck',
  IconDotsVertical: 'EllipsisVertical',
  IconGripVertical: 'GripVertical',
  IconLayoutColumns: 'Columns3',
  IconLoader: 'Loader',
  IconPlus: 'Plus',
  IconTrendingUp: 'TrendingUp',
  IconTrendingDown: 'TrendingDown',
  IconDots: 'Ellipsis',
  IconShare3: 'Share',
  IconTrash: 'Trash2',
  IconCirclePlusFilled: 'CirclePlus',
  IconMail: 'Mail',
  IconCreditCard: 'CreditCard',
  IconLogout: 'LogOut',
  IconNotification: 'Bell',
  IconUserCircle: 'CircleUser',
  IconCheck: 'Check',
  IconInfoCircle: 'Info',
  IconFolderCode: 'FolderCode',
}

function tablerToLucide(code: string): string {
  return code.replace(/import\s*\{([^}]+)\}\s*from\s*["']@tabler\/icons-react["']/g, (_m, body: string) => {
    const parts = body
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const isType = p.startsWith('type ')
        const n = p.replace(/^type\s+/, '')
        const target = TABLER_TO_LUCIDE[n]
        if (!target) throw new Error(`ícono tabler sin mapeo: ${n}`)
        return `${isType ? 'type ' : ''}${target} as ${n}`
      })
    return `import {\n  ${parts.join(',\n  ')},\n} from "lucide-react"`
  })
}

const svgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`
const PLACEHOLDER = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset=".55" stop-color="#a855f7"/><stop offset="1" stop-color="#ec4899"/></linearGradient><radialGradient id="r" cx=".25" cy=".2" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1000" fill="url(#g)"/><rect width="800" height="1000" fill="url(#r)"/><circle cx="620" cy="760" r="220" fill="#fff" fill-opacity=".08"/><circle cx="180" cy="300" r="140" fill="#fff" fill-opacity=".1"/></svg>`,
)
const AVATAR = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#18181b"/><stop offset="1" stop-color="#52525b"/></linearGradient></defs><rect width="64" height="64" fill="url(#a)"/><text x="32" y="40" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#fff" text-anchor="middle">CN</text></svg>`,
)

function fixAssets(code: string): string {
  return code.replace(/(["'])\/placeholder\.svg\1/g, `"${PLACEHOLDER}"`).replace(/(["'])\/avatars\/[\w.-]+\.(?:jpg|png)\1/g, `"${AVATAR}"`)
}

/** sustituto local de `formatDateRange` de little-date (paquete no instalado) */
const LITTLE_DATE_SHIM = `function formatDateRange(from: Date, to: Date, opts: { includeTime?: boolean } = {}) {
  const day = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" })
  const time = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" })
  const sameDay = from.toDateString() === to.toDateString()
  const withTime = opts.includeTime ?? true
  if (sameDay) return withTime ? \`\${day.format(from)}, \${time.format(from)} – \${time.format(to)}\` : day.format(from)
  return \`\${day.format(from)} – \${day.format(to)}\`
}`

/**
 * Normaliza código de Next.js y dependencias no instaladas (idempotente; se aplica a todos los .tsx del item,
 * incluidos los demos que escribe importRegistryItem).
 */
export function postProcess(code: string): string {
  let c = tablerToLucide(code)
  // verbatimModuleSyntax: tipos importados sin `type` rompen en runtime (Vite conserva el import)
  c = c.replace(/import\s*\{([^}]+)\}\s*from\s*(["'][^"']+["'])/g, (m, body: string, from: string) => {
    const next = body.replace(/(^|,)(\s*)(DateRange|ChartConfig|Matcher)\b(?!\s+as)/g, (_x, a: string, ws: string, n: string) => `${a}${ws}type ${n}`)
    return next === body ? m : `import {${next}} from ${from}`
  })
  // react-day-picker ≥9 eliminó `initialFocus`
  c = c.replace(/\n\s*initialFocus\s*(?=\n)/g, '')
  if (/from\s+["']next\/link["']/.test(c)) {
    c = c.replace(/import\s+Link\s+from\s+["']next\/link["']\n?/, '').replace(/<Link\b/g, '<a').replace(/<\/Link>/g, '</a>')
  }
  if (/from\s+["']next\/image["']/.test(c)) {
    c = c
      .replace(/import\s+Image\s+from\s+["']next\/image["']\n?/, '')
      .replace(/<Image\b([^>]*?)\/>/gs, (_m, attrs: string) => `<img${attrs.replace(/\n\s*(fill|priority)\s*(?=\n)/g, '').replace(/\s(fill|priority)(?=[\s/])/g, '')}/>`)
  }
  if (/from\s+["']little-date["']/.test(c)) c = c.replace(/import\s*\{\s*formatDateRange\s*\}\s*from\s*["']little-date["']\n?/, '') + '\n' + LITTLE_DATE_SHIM + '\n'
  return fixAssets(c)
}

function postProcessItem(name: string) {
  const dir = join(ITEMS_DIR, LIB, name)
  if (!existsSync(join(dir, 'item.json'))) return
  for (const f of readdirSync(dir)) {
    if (!/\.(t|j)sx?$/.test(f)) continue
    const p = join(dir, f)
    const before = readFileSync(p, 'utf8')
    const after = postProcess(before)
    if (after !== before) writeFileSync(p, after)
  }
}

/** componentes que dependen de paquetes npm no instalados: no se importan */
const SKIP: Record<string, string> = {
  'message-scroller': '@shadcn/react',
  'calendar-29': 'chrono-node',
}

/** imports de blocks/charts/ejemplos → @reg/* o relativos */
function rewriteBlockImports(code: string, localFiles: Set<string>): string {
  return code.replace(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g, (_m, pre: string, q: string, spec: string) => {
    let out = spec
    const base = basename(spec).replace(/\.(t|j)sx?$/, '')
    if (spec === 'cn' || spec === '@/lib/utils' || /^@\/registry\/[^/]+\/lib\/utils$/.test(spec)) out = '@reg/lib/utils'
    else if (/^@\/registry\/[^/]+\/blocks\/[^/]+\/(components\/)?[^/]+$/.test(spec) || /^@\/registry\/[^/]+\/(charts|examples|internal)\/[^/]+$/.test(spec)) {
      if (localFiles.has(base)) out = `./${base}`
      else throw new Error(`import interno no resuelto: ${spec}`)
    } else if (/^@\/registry\/[^/]+\/ui\/[^/]+$/.test(spec) || /^@\/components\/ui\/[^/]+$/.test(spec)) out = `@reg/shadcn/${base}/${base}`
    else if (/^@\/(registry\/[^/]+\/)?hooks\/[^/]+$/.test(spec)) out = `@reg/lib/hooks/${base}`
    else if (spec.startsWith('@/')) throw new Error(`alias no soportado: ${spec}`)
    return `${pre}${q}${out}${q}`
  })
}

/** export default function X() → export function <Name>() + export default <Name> */
function ensureNamedExport(code: string, exportName: string): string {
  if (new RegExp(`export\\s+(function|const)\\s+${exportName}\\b`).test(code)) return code
  const re = /export\s+default\s+function\s+([A-Za-z_$][\w$]*)\s*\(/
  const m = code.match(re)
  if (!m) return code
  return code.replace(re, `export function ${exportName}(`) + `\nexport default ${exportName}\n`
}

const resolveDep = (d: string): string | null => {
  if (d === 'utils' || d === 'cn' || /^use-/.test(d)) return null
  if (/^https?:/.test(d)) return `${LIB}/${kebab(basename(d).replace(/\.json$/, ''))}`
  return `${LIB}/${kebab(d.replace(/^@shadcn\//, ''))}`
}

type BlockOpts = {
  name: string
  url: string
  title: string
  description: string
  categories: Category[]
  tags?: string[]
  preview: ItemInput['preview']
  sourceUrl: string
}

async function importBlock(o: BlockOpts): Promise<'new' | 'skip'> {
  const dir = join(ITEMS_DIR, LIB, o.name)
  if (existsSync(join(dir, 'item.json')) && !force) return 'skip'
  const reg = await fetchJson<RegItem>(o.url)
  const files = (reg.files ?? []).filter((f) => f.content != null)
  if (!files.length) throw new Error(`${o.url}: sin archivos`)
  const exportName = pascal(o.name)
  // archivo principal: page.tsx (blocks) / el que coincide con el nombre / el primero
  const mainSrc = files.find((f) => basename(f.path) === 'page.tsx') ?? files.find((f) => basename(f.path).replace(/\.\w+$/, '') === o.name) ?? files[0]!
  const ordered = [mainSrc, ...files.filter((f) => f !== mainSrc)]
  const localFiles = new Set(ordered.map((f) => basename(f.path).replace(/\.(t|j)sx?$/, '')))
  const out: { fname: string; content: string }[] = []
  for (const f of ordered) {
    let fname = basename(f.path)
    if (f === mainSrc && /\.tsx$/.test(fname)) fname = `${o.name}.tsx`
    if (out.some((x) => x.fname === fname)) throw new Error(`${o.name}: archivo duplicado ${fname}`)
    let content = f.content!
    if (/\.(t|j)sx?$/.test(fname)) {
      content = postProcess(rewriteBlockImports(content, localFiles))
      if (f === mainSrc) content = ensureNamedExport(content, exportName)
    }
    out.push({ fname, content })
  }
  if (existsSync(dir)) rmSync(dir, { recursive: true })
  mkdirSync(dir, { recursive: true })
  for (const f of out) writeFileSync(join(dir, f.fname), f.content)
  const main = out[0]!
  const finalExport = new RegExp(`export\\s+(function|const)\\s+${exportName}\\b`).test(main.content) ? exportName : detectExportName(main.content, o.name)
  const deps = [...new Set((reg.dependencies ?? []).filter((d) => d !== 'cn').map((d) => (d.startsWith('@tabler/') ? 'lucide-react' : d.replace(/(.)@.*$/, '$1'))))]
  const item: ItemInput = {
    name: o.name,
    title: o.title,
    description: o.description,
    library: LIB,
    categories: o.categories,
    tags: o.tags ?? [],
    platforms: ['web'],
    runtime: 'react',
    exportName: finalExport,
    files: out.filter((f) => /\.(t|j)sx?$|\.json$/.test(f.fname)).map((f) => f.fname),
    dependencies: deps,
    registryDependencies: [...new Set((reg.registryDependencies ?? []).map(resolveDep).filter((d): d is string => !!d))],
    props: detectProps(main.content, finalExport),
    defaultProps: {},
    preview: o.preview,
    source: { url: o.sourceUrl, repo: REPO, license: 'MIT', licenseKind: 'permissive', author: 'shadcn' },
    status: 'untested',
    addedAt: new Date().toISOString().slice(0, 10),
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  return 'new'
}

/**
 * Items base que ya existían (semilla u otros importers): solo sincroniza metadatos (título, descripción en
 * español, categorías, tags, fuente). No toca archivos, props, preview ni status (pueden tener arreglos manuales).
 */
function syncUiMeta(name: string, meta: (typeof UI)[string]) {
  const p = join(ITEMS_DIR, LIB, name, 'item.json')
  const it = JSON.parse(readFileSync(p, 'utf8')) as ItemInput
  const next: ItemInput = {
    ...it,
    title: titleCase(name),
    description: meta.es,
    categories: meta.cat,
    tags: [...new Set([...(it.tags ?? []), ...(meta.tags ?? [])])],
    source: { ...it.source, url: `https://ui.shadcn.com/docs/components/${name}`, repo: REPO, license: 'MIT', licenseKind: 'permissive', author: 'shadcn' },
  }
  if (JSON.stringify(next) !== JSON.stringify(it)) writeFileSync(p, JSON.stringify(next, null, 2) + '\n')
}

// ---------------------------------------------------------------------------------------------
async function pool<T>(xs: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < xs.length) await fn(xs[i++]!)
    }),
  )
}

const stats = { new: 0, skip: 0, fail: [] as string[] }
const run = async (label: string, f: () => Promise<'new' | 'skip'>) => {
  try {
    const r = await f()
    stats[r]++
    console.log(`${r === 'new' ? '+' : '='} ${label}`)
  } catch (e) {
    stats.fail.push(`${label}: ${(e as Error).message}`)
    console.error(`✖ ${label}: ${(e as Error).message}`)
  }
}
const want = (group: string, name: string) => !SKIP[name] && (!only || only === group) && (!onlyName || onlyName === name)

async function main() {
  const reg = await fetchJson<{ items: RegItem[] }>(`${V4}/registry.json`)
  const examples = new Set(reg.items.filter((i) => i.type === 'registry:example' || i.type === 'registry:internal').map((i) => i.name))
  const ui = reg.items.filter((i) => i.type === 'registry:ui')
  const blocks = reg.items.filter((i) => i.type === 'registry:block')

  // 1) componentes base
  await pool(
    ui.filter((u) => want('ui', u.name)),
    6,
    (u) =>
      run(`ui ${u.name}`, async () => {
        const meta = UI[u.name] ?? { cat: ['misc'] as Category[], es: u.description ?? '' }
        const demoName = examples.has(`${u.name}-demo`) ? `${u.name}-demo` : DEMO_ALIAS[u.name]
        const r = await importRegistryItem({
          library: LIB,
          url: `${V4}/${u.name}.json`,
          demoUrl: demoName ? `${V4}/${demoName}.json` : null,
          title: titleCase(u.name),
          description: meta.es,
          categories: meta.cat,
          tags: meta.tags ?? [],
          sourceUrl: `https://ui.shadcn.com/docs/components/${u.name}`,
          license: LICENSE,
          preview: { height: meta.height ?? 320, layout: 'centered', theme: 'both' },
          force,
          resolveRegistryDep: resolveDep,
        })
        if (r.skipped) syncUiMeta(u.name, meta)
        return r.skipped ? 'skip' : 'new'
      }),
  )

  // 2) blocks (dashboard, sidebar, login, signup)
  const pageBlocks = blocks.filter((b) => !b.name.startsWith('chart-'))
  await pool(
    pageBlocks.filter((b) => want('blocks', b.name)),
    6,
    (b) =>
      run(`block ${b.name}`, () => {
        const n = b.name
        const num = n.split('-').pop()!
        let categories: Category[] = ['layout']
        let description = b.description ?? ''
        let title = titleCase(n)
        let preview: ItemInput['preview'] = { height: 720, layout: 'fill', theme: 'both' }
        if (n.startsWith('dashboard')) {
          categories = ['dashboard', 'layout']
          description = 'Dashboard completo: barra lateral, tarjetas de métricas, gráfico interactivo y tabla de datos.'
          title = `Dashboard ${num}`
          preview = { height: 900, layout: 'fill', theme: 'both' }
        } else if (n.startsWith('sidebar')) {
          categories = ['navigation', 'layout', 'dashboard']
          description = SIDEBAR_ES[num] ?? description
          title = `Sidebar ${num}`
        } else if (n.startsWith('login') || n.startsWith('signup')) {
          categories = ['auth', 'form']
          description = AUTH_ES[n] ?? description
          title = `${n.startsWith('login') ? 'Login' : 'Registro'} ${num}`
        }
        return importBlock({ name: n, url: `${V4}/${n}.json`, title, description, categories, preview, tags: ['block'], sourceUrl: `https://ui.shadcn.com/blocks#${n}` })
      }),
  )

  // 3) charts
  await pool(
    blocks.filter((b) => b.name.startsWith('chart-') && want('charts', b.name)),
    6,
    (b) =>
      run(`chart ${b.name}`, () => {
        const [, kind, ...rest] = b.name.split('-')
        const variant = rest.join('-')
        const title = `${CHART_KIND[kind!] ?? 'Gráfico'} ${CHART_VARIANT[variant] ?? variant}`.trim()
        const interactive = variant === 'interactive'
        return importBlock({
          name: b.name,
          url: `${V4}/${b.name}.json`,
          title,
          description: `${title[0]!.toUpperCase()}${title.slice(1)} (Recharts) dentro de una tarjeta, con tema claro/oscuro.`,
          categories: kind === 'tooltip' ? ['chart', 'feedback'] : ['chart'],
          tags: ['chart', 'recharts', kind!],
          preview: { height: interactive ? 560 : 520, layout: 'padded', theme: 'both' },
          sourceUrl: `https://ui.shadcn.com/charts/${kind}#${b.name}`,
        })
      }),
  )

  // 4) calendar-* (estilo new-york v3; reescrito a la ui de v4)
  const v3 = await fetchJson<{ items: RegItem[] }>(`${V3}/registry.json`)
  await pool(
    v3.items.filter((i) => i.type === 'registry:block' && /^calendar-\d+$/.test(i.name) && want('calendar', i.name)),
    6,
    (b) =>
      run(`calendar ${b.name}`, () => {
        const num = b.name.split('-').pop()!
        return importBlock({
          name: b.name,
          url: `${V3}/${b.name}.json`,
          title: `Calendar ${num}`,
          description: CALENDAR_ES[num] ?? b.description ?? '',
          categories: ['input', 'form'],
          tags: ['calendar', 'fecha', 'block'],
          preview: { height: 460, layout: 'centered', theme: 'both' },
          sourceUrl: `https://ui.shadcn.com/blocks/calendar#${b.name}`,
        })
      }),
  )

  // 5) extras: ejemplos con identidad propia
  await pool(
    EXTRAS.filter((e) => want('extras', e.name)),
    4,
    (e) =>
      run(`extra ${e.name}`, () =>
        importBlock({
          name: e.name,
          url: `${V4}/${e.example}.json`,
          title: e.title,
          description: e.es,
          categories: e.cat,
          preview: { height: e.height ?? 360, layout: e.layout ?? 'centered', theme: 'both' },
          sourceUrl: `https://ui.shadcn.com/docs/components/${e.name.replace(/-with-.*$/, '')}`,
        }),
      ),
  )

  // pasada final idempotente sobre todos los items de shadcn (demos incluidos)
  for (const n of readdirSync(join(ITEMS_DIR, LIB))) postProcessItem(n)
  for (const [n, pkg] of Object.entries(SKIP)) console.log(`- ${n}: omitido (requiere ${pkg}, no instalado)`)

  console.log(`\n${stats.new} nuevos · ${stats.skip} ya existían · ${stats.fail.length} fallidos`)
  if (stats.fail.length) console.log('  - ' + stats.fail.join('\n  - '))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

