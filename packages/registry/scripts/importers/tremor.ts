/**
 * Importer de Tremor Raw (https://tremor.so · github.com/tremorlabs/tremor, Apache-2.0).
 * Solo los componentes gratuitos copy-paste de `src/components/*` (NO los blocks/templates de pago).
 *
 *   tsx scripts/importers/tremor.ts            → importa los que falten (no pisa item.json/demo.tsx)
 *   tsx scripts/importers/tremor.ts --force    → reescribe el código y el item.json (conserva demo.tsx y status)
 *   tsx scripts/importers/tremor.ts --only button,badge
 *
 * Adaptaciones al registry:
 *  - `tailwind-variants` (no instalado) → shim `tv()` propio en `tremor-utils.ts` (base/slots/variants/defaultVariants).
 *  - `@radix-ui/react-*` → paquete unificado `radix-ui`.
 *  - `@remixicon/react` (no instalado) → `lucide-react` con alias (los nombres Ri* se mantienen en el código).
 *  - `../../utils/*` y `../../hooks/useOnWindowResize` → `./tremor-utils` (copia local por item, autocontenida).
 *  - `../X/X` → `@reg/tremor/<x>/<x>`.
 *  - animaciones de globals.css → theme.css con prefijo `tremor-` para no chocar con otras librerías.
 *  - Calendar y DatePicker se omiten: requieren react-day-picker v8 y @react-aria/@react-stately (no instalados).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'

const LIB = 'tremor'
const REPO = 'tremorlabs/tremor'
const LIB_DIR = join(ITEMS_DIR, LIB)
const force = process.argv.includes('--force')
const onlyArg = process.argv.indexOf('--only')
const only = onlyArg >= 0 ? new Set(process.argv[onlyArg + 1]!.split(',')) : null

const SKIP: Record<string, string> = {
  Calendar: 'requiere react-day-picker v8 (instalado v10)',
  DatePicker: 'requiere @react-aria/datepicker, @react-stately/datepicker e @internationalized/date',
}

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

const gh = (path: string) =>
  execFileSync('gh', ['api', `repos/${REPO}/contents/${path}`, '-H', 'Accept: application/vnd.github.raw'], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  })

const listComponents = (): string[] => {
  const out = execFileSync('gh', ['api', `repos/${REPO}/git/trees/main?recursive=1`, '--jq', '.tree[].path'], { encoding: 'utf8' })
  return out
    .split('\n')
    .map((p) => p.match(/^src\/components\/([A-Z][A-Za-z]+)\/\1\.tsx$/)?.[1])
    .filter((x): x is string => !!x)
}

// ---------- metadatos por componente (títulos/descr. en español, props editables, defaults para el canvas) ----------
type Meta = {
  title: string
  description: string
  categories: Category[]
  tags?: string[]
  exportName?: string
  props?: Record<string, PropField>
  defaultProps?: Record<string, unknown>
  preview?: ItemInput['preview']
}
const salesData = [
  { mes: 'Ene', Ventas: 2890, Gastos: 2338 },
  { mes: 'Feb', Ventas: 2756, Gastos: 2103 },
  { mes: 'Mar', Ventas: 3322, Gastos: 2194 },
  { mes: 'Abr', Ventas: 3470, Gastos: 2108 },
  { mes: 'May', Ventas: 3475, Gastos: 1812 },
  { mes: 'Jun', Ventas: 3129, Gastos: 1726 },
  { mes: 'Jul', Ventas: 3490, Gastos: 1982 },
  { mes: 'Ago', Ventas: 2903, Gastos: 2012 },
]
const chartProps: Record<string, PropField> = {
  showLegend: { type: 'boolean', label: 'Leyenda', default: true },
  showXAxis: { type: 'boolean', label: 'Eje X', default: true },
  showYAxis: { type: 'boolean', label: 'Eje Y', default: true },
  showGridLines: { type: 'boolean', label: 'Líneas de cuadrícula', default: true },
  showTooltip: { type: 'boolean', label: 'Tooltip', default: true },
  yAxisWidth: { type: 'number', label: 'Ancho eje Y', default: 56, min: 20, max: 120 },
}
const chartDefaults = { data: salesData, index: 'mes', categories: ['Ventas', 'Gastos'], className: 'h-72 w-full' }
const variantSelect = (opts: string[], def: string, label = 'Variante'): PropField => ({ type: 'select', label, options: opts, default: def })

const META: Record<string, Meta> = {
  Accordion: { title: 'Accordion', description: 'Secciones plegables accesibles (Radix) con icono +/− animado.', categories: ['faq', 'list'], tags: ['acordeón', 'radix'] },
  AreaChart: {
    title: 'Area Chart',
    description: 'Gráfico de áreas sobre Recharts con leyenda paginable, tooltip y modos apilado/porcentaje.',
    categories: ['chart', 'dashboard'],
    tags: ['recharts', 'gráfico'],
    props: {
      ...chartProps,
      type: variantSelect(['default', 'stacked', 'percent'], 'default', 'Tipo'),
      fill: variantSelect(['gradient', 'solid', 'none'], 'gradient', 'Relleno'),
      connectNulls: { type: 'boolean', label: 'Conectar nulos', default: false },
    },
    defaultProps: chartDefaults,
    preview: { height: 360, layout: 'padded', theme: 'both' },
  },
  Badge: {
    title: 'Badge',
    description: 'Etiqueta compacta con variantes semánticas (default, neutral, success, error, warning).',
    categories: ['badge'],
    props: { children: { type: 'slot', label: 'Contenido' }, variant: variantSelect(['default', 'neutral', 'success', 'error', 'warning'], 'default') },
    defaultProps: { children: 'Activo' },
  },
  BarChart: {
    title: 'Bar Chart',
    description: 'Gráfico de barras vertical u horizontal, apilado o porcentual, con leyenda y tooltip.',
    categories: ['chart', 'dashboard'],
    tags: ['recharts', 'gráfico'],
    props: {
      ...chartProps,
      type: variantSelect(['default', 'stacked', 'percent'], 'default', 'Tipo'),
      layout: variantSelect(['horizontal', 'vertical'], 'horizontal', 'Orientación'),
      barCategoryGap: { type: 'text', label: 'Separación de categorías', default: '10%' },
    },
    defaultProps: chartDefaults,
    preview: { height: 360, layout: 'padded', theme: 'both' },
  },
  BarList: {
    title: 'Bar List',
    description: 'Lista de barras horizontales con nombre y valor, ordenable y clicable.',
    categories: ['chart', 'list', 'dashboard'],
    props: {
      sortOrder: variantSelect(['descending', 'ascending', 'none'], 'descending', 'Orden'),
      showAnimation: { type: 'boolean', label: 'Animación', default: false },
    },
    defaultProps: {
      data: [
        { name: '/inicio', value: 843 },
        { name: '/precios', value: 384 },
        { name: '/blog', value: 109 },
        { name: '/contacto', value: 46 },
      ],
      className: 'w-80',
    },
  },
  Button: {
    title: 'Button',
    description: 'Botón con variantes primary/secondary/light/ghost/destructive y estado de carga.',
    categories: ['button'],
    props: {
      children: { type: 'slot', label: 'Contenido' },
      variant: variantSelect(['primary', 'secondary', 'light', 'ghost', 'destructive'], 'primary'),
      isLoading: { type: 'boolean', label: 'Cargando', default: false },
      loadingText: { type: 'text', label: 'Texto de carga', default: 'Guardando…' },
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
    defaultProps: { children: 'Guardar cambios' },
  },
  Callout: {
    title: 'Callout',
    description: 'Bloque de aviso con título, icono opcional y variantes de color.',
    categories: ['feedback'],
    props: {
      title: { type: 'text', label: 'Título', default: 'Pago pendiente' },
      children: { type: 'slot', label: 'Contenido' },
      variant: variantSelect(['default', 'success', 'error', 'warning', 'neutral'], 'default'),
    },
    defaultProps: { children: 'Tu factura de noviembre vence en 3 días. Actualiza tu método de pago para evitar interrupciones.', className: 'max-w-md' },
  },
  Card: {
    title: 'Card',
    description: 'Contenedor con borde, sombra suave y padding, base de los dashboards de Tremor.',
    categories: ['card', 'layout'],
    props: { children: { type: 'slot', label: 'Contenido' } },
    defaultProps: { className: 'max-w-sm' },
  },
  CategoryBar: {
    title: 'Category Bar',
    description: 'Barra segmentada por categorías con marcador y etiquetas de rango.',
    categories: ['chart', 'dashboard'],
    props: { showLabels: { type: 'boolean', label: 'Etiquetas', default: true } },
    defaultProps: { values: [40, 30, 20, 10], colors: ['emerald', 'lime', 'amber', 'pink'], marker: { value: 72, tooltip: '72%', showAnimation: true }, className: 'w-80' },
  },
  Checkbox: {
    title: 'Checkbox',
    description: 'Casilla de verificación Radix con estado indeterminado.',
    categories: ['input', 'form', 'toggle'],
    props: { defaultChecked: { type: 'boolean', label: 'Marcado', default: true }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
  },
  ComboChart: {
    title: 'Combo Chart',
    description: 'Combina barras y líneas en un mismo gráfico, con eje Y doble opcional.',
    categories: ['chart', 'dashboard'],
    tags: ['recharts', 'gráfico'],
    props: { enableBiaxial: { type: 'boolean', label: 'Eje Y doble', default: true }, showLegend: { type: 'boolean', label: 'Leyenda', default: true } },
    defaultProps: {
      data: salesData,
      index: 'mes',
      enableBiaxial: true,
      barSeries: { categories: ['Ventas'] },
      lineSeries: { categories: ['Gastos'], colors: ['amber'] },
      className: 'h-72 w-full',
    },
    preview: { height: 360, layout: 'padded', theme: 'both' },
  },
  Dialog: { title: 'Dialog', description: 'Modal accesible (Radix Dialog) con cabecera, descripción y pie.', categories: ['dialog'] },
  Divider: {
    title: 'Divider',
    description: 'Separador horizontal con texto o contenido centrado opcional.',
    categories: ['layout'],
    props: { children: { type: 'slot', label: 'Contenido' } },
    defaultProps: { children: 'O continúa con', className: 'w-80' },
  },
  DonutChart: {
    title: 'Donut Chart',
    description: 'Gráfico de dona o tarta con etiqueta central y tooltip.',
    categories: ['chart', 'dashboard'],
    tags: ['recharts', 'gráfico'],
    props: {
      variant: variantSelect(['donut', 'pie'], 'donut'),
      showLabel: { type: 'boolean', label: 'Etiqueta central', default: true },
      showTooltip: { type: 'boolean', label: 'Tooltip', default: true },
      label: { type: 'text', label: 'Texto central', default: '' },
    },
    defaultProps: {
      data: [
        { nombre: 'España', ventas: 4890 },
        { nombre: 'México', ventas: 2103 },
        { nombre: 'Argentina', ventas: 2050 },
        { nombre: 'Chile', ventas: 1300 },
        { nombre: 'Colombia', ventas: 1100 },
      ],
      category: 'nombre',
      value: 'ventas',
      showLabel: true,
    },
    preview: { height: 320, layout: 'centered', theme: 'both' },
  },
  Drawer: { title: 'Drawer', description: 'Panel lateral deslizante (Radix Dialog) con cabecera, cuerpo y pie.', categories: ['dialog', 'navigation'] },
  DropdownMenu: { title: 'Dropdown Menu', description: 'Menú desplegable con submenús, casillas, radios y atajos.', categories: ['menu'] },
  Input: {
    title: 'Input',
    description: 'Campo de texto con tipos search/password (mostrar/ocultar), estado de error y stepper.',
    categories: ['input', 'form'],
    props: {
      placeholder: { type: 'text', label: 'Placeholder', default: 'nombre@empresa.com' },
      type: variantSelect(['text', 'email', 'password', 'search', 'number'], 'text', 'Tipo'),
      hasError: { type: 'boolean', label: 'Error', default: false },
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
    defaultProps: { className: 'w-72' },
  },
  Label: {
    title: 'Label',
    description: 'Etiqueta de formulario (Radix Label) con estado deshabilitado.',
    categories: ['form'],
    props: { children: { type: 'slot', label: 'Contenido' }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
    defaultProps: { children: 'Correo electrónico' },
  },
  LineChart: {
    title: 'Line Chart',
    description: 'Gráfico de líneas con leyenda interactiva, tooltip y conexión de nulos.',
    categories: ['chart', 'dashboard'],
    tags: ['recharts', 'gráfico'],
    props: { ...chartProps, connectNulls: { type: 'boolean', label: 'Conectar nulos', default: false } },
    defaultProps: chartDefaults,
    preview: { height: 360, layout: 'padded', theme: 'both' },
  },
  Popover: { title: 'Popover', description: 'Contenido flotante anclado a un disparador (Radix Popover).', categories: ['dialog', 'menu'] },
  ProgressBar: {
    title: 'Progress Bar',
    description: 'Barra de progreso con variantes de color y etiqueta.',
    categories: ['feedback', 'loader'],
    props: {
      value: { type: 'number', label: 'Valor', default: 62, min: 0, max: 100 },
      label: { type: 'text', label: 'Etiqueta', default: '62%' },
      variant: variantSelect(['default', 'neutral', 'warning', 'error', 'success'], 'default'),
      showAnimation: { type: 'boolean', label: 'Animación', default: true },
    },
    defaultProps: { className: 'w-80' },
  },
  ProgressCircle: {
    title: 'Progress Circle',
    description: 'Indicador de progreso circular SVG con contenido central.',
    categories: ['feedback', 'loader', 'chart'],
    props: {
      value: { type: 'number', label: 'Valor', default: 75, min: 0, max: 100 },
      radius: { type: 'number', label: 'Radio', default: 40, min: 10, max: 120 },
      strokeWidth: { type: 'number', label: 'Grosor', default: 8, min: 1, max: 30 },
      variant: variantSelect(['default', 'neutral', 'warning', 'error', 'success'], 'default'),
      showAnimation: { type: 'boolean', label: 'Animación', default: true },
      children: { type: 'slot', label: 'Contenido central' },
    },
  },
  RadioCardGroup: { title: 'Radio Card Group', description: 'Grupo de opciones tipo tarjeta seleccionable (Radix RadioGroup).', categories: ['input', 'form', 'pricing'] },
  RadioGroup: { title: 'Radio Group', description: 'Botones de radio accesibles (Radix RadioGroup).', categories: ['input', 'form'] },
  Select: { title: 'Select', description: 'Selector desplegable Radix con grupos, separadores y estado de error.', categories: ['input', 'form'] },
  SelectNative: {
    title: 'Select Native',
    description: 'Select HTML nativo con el estilo de Tremor.',
    categories: ['input', 'form'],
    props: { hasError: { type: 'boolean', label: 'Error', default: false }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
  },
  Slider: {
    title: 'Slider',
    description: 'Deslizador de valor o rango (Radix Slider).',
    categories: ['input', 'form'],
    props: { max: { type: 'number', label: 'Máximo', default: 100 }, step: { type: 'number', label: 'Paso', default: 1 }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
    defaultProps: { defaultValue: [40], className: 'w-72' },
  },
  SparkChart: {
    title: 'Spark Chart',
    description: 'Mini gráficos sin ejes (área, línea y barras) para KPIs y tablas.',
    categories: ['chart', 'dashboard'],
    exportName: 'SparkAreaChart',
    props: { fill: variantSelect(['gradient', 'solid', 'none'], 'gradient', 'Relleno'), type: variantSelect(['default', 'stacked', 'percent'], 'default', 'Tipo') },
    defaultProps: { data: salesData, index: 'mes', categories: ['Ventas'], className: 'h-10 w-36' },
  },
  Switch: {
    title: 'Switch',
    description: 'Interruptor on/off (Radix Switch) en dos tamaños.',
    categories: ['toggle', 'input'],
    props: {
      defaultChecked: { type: 'boolean', label: 'Activado', default: true },
      size: variantSelect(['default', 'small'], 'default', 'Tamaño'),
      disabled: { type: 'boolean', label: 'Deshabilitado', default: false },
    },
  },
  TabNavigation: { title: 'Tab Navigation', description: 'Navegación por pestañas para enlaces de página (Radix NavigationMenu).', categories: ['navigation', 'tabs'] },
  Table: { title: 'Table', description: 'Primitivas de tabla con cabecera, pie y scroll horizontal.', categories: ['table', 'dashboard'] },
  Tabs: { title: 'Tabs', description: 'Pestañas Radix en variantes line y solid.', categories: ['tabs'] },
  Textarea: {
    title: 'Textarea',
    description: 'Área de texto con estado de error.',
    categories: ['input', 'form'],
    props: { placeholder: { type: 'text', label: 'Placeholder', default: 'Escribe tu mensaje…' }, hasError: { type: 'boolean', label: 'Error', default: false }, disabled: { type: 'boolean', label: 'Deshabilitado', default: false } },
    defaultProps: { className: 'w-80' },
  },
  Toast: {
    title: 'Toast',
    description: 'Notificaciones tipo toast (Radix Toast) con variantes, acción y hook useToast.',
    categories: ['feedback'],
    exportName: 'Toaster',
  },
  Toggle: { title: 'Toggle', description: 'Botón conmutador y grupo de toggles (Radix Toggle/ToggleGroup).', categories: ['toggle', 'button'] },
  Tooltip: {
    title: 'Tooltip',
    description: 'Tooltip con flecha y retardo configurable (Radix Tooltip).',
    categories: ['feedback'],
    props: {
      content: { type: 'text', label: 'Contenido', default: 'Información adicional' },
      side: variantSelect(['top', 'right', 'bottom', 'left'], 'top', 'Lado'),
      showArrow: { type: 'boolean', label: 'Flecha', default: true },
      children: { type: 'slot', label: 'Disparador' },
    },
    defaultProps: { children: 'Pasa el cursor' },
  },
  Tracker: {
    title: 'Tracker',
    description: 'Barra de bloques de estado (uptime) con tooltip por bloque.',
    categories: ['chart', 'dashboard', 'feedback'],
    props: { hoverEffect: { type: 'boolean', label: 'Efecto hover', default: true } },
    defaultProps: {
      data: Array.from({ length: 40 }, (_, i) =>
        i === 12 || i === 27 ? { color: 'bg-red-500', tooltip: 'Caída' } : i === 33 ? { color: 'bg-amber-500', tooltip: 'Degradado' } : { color: 'bg-emerald-500', tooltip: 'Operativo' },
      ),
      className: 'w-96',
    },
  },
}

// ---------- reescritura de código ----------
const ICONS: Record<string, string> = {
  RiAddLine: 'Plus',
  RiArrowDownSLine: 'ChevronDown',
  RiArrowLeftDoubleLine: 'ChevronsLeft',
  RiArrowLeftSLine: 'ChevronLeft',
  RiArrowRightDoubleLine: 'ChevronsRight',
  RiArrowRightSLine: 'ChevronRight',
  RiArrowUpSLine: 'ChevronUp',
  RiCalendar2Fill: 'Calendar',
  RiCheckLine: 'Check',
  RiCheckboxBlankCircleLine: 'Circle',
  RiCheckboxCircleFill: 'CircleCheck',
  RiCloseCircleFill: 'CircleX',
  RiCloseLine: 'X',
  RiErrorWarningFill: 'CircleAlert',
  RiExpandUpDownLine: 'ChevronsUpDown',
  RiEyeFill: 'Eye',
  RiEyeOffFill: 'EyeOff',
  RiInformationFill: 'Info',
  RiLoader2Fill: 'LoaderCircle',
  RiRadioButtonFill: 'CircleDot',
  RiSearchLine: 'Search',
  RiSubtractFill: 'Minus',
}
const ANIMS = [
  'hide',
  'slide-down-and-fade',
  'slide-left-and-fade',
  'slide-up-and-fade',
  'slide-right-and-fade',
  'accordion-open',
  'accordion-close',
  'dialog-overlay-show',
  'dialog-content-show',
  'drawer-slide-left-and-fade',
  'drawer-slide-right-and-fade',
]
const radixName = (pkg: string) => pkg.replace(/^@radix-ui\/react-/, '').split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')

export function rewriteTremor(code: string, localFiles: Record<string, string>): string {
  let out = code
  // radix
  out = out.replace(/import \{ Slot \} from ["']@radix-ui\/react-slot["']/g, 'import { Slot as SlotPrimitive } from "radix-ui"\n\nconst Slot = SlotPrimitive.Slot')
  out = out.replace(/import \* as (\w+) from ["'](@radix-ui\/react-[a-z-]+)["']/g, (_m, alias: string, pkg: string) => `import { ${radixName(pkg)} as ${alias} } from "radix-ui"`)
  // remixicon → lucide
  out = out.replace(/import \{([^}]+)\} from ["']@remixicon\/react["']/g, (_m, names: string) => {
    const parts = names
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => {
        const target = ICONS[n]
        if (!target) throw new Error(`icono remix sin mapear: ${n}`)
        return `${target} as ${n}`
      })
    return `import { ${parts.join(', ')} } from "lucide-react"`
  })
  // tailwind-variants → shim
  out = out.replace(/import \{ tv, (?:type )?VariantProps \} from ["']tailwind-variants["']/g, 'import { tv, type VariantProps } from "./tremor-utils"')
  // utils / hooks
  out = out.replace(/from ["']\.\.\/\.\.\/(utils\/\w+|hooks\/useOnWindowResize)["']/g, 'from "./tremor-utils"')
  out = out.replace(/from ["']\.\.\/\.\.\/hooks\/useToast["']/g, 'from "./use-toast"')
  out = out.replace(/from ["']\.\.\/components\/Toast\/Toast["']/g, 'from "./toast"')
  // archivos locales del mismo item
  for (const [orig, local] of Object.entries(localFiles)) out = out.replace(new RegExp(`from ["']\\./${orig}(\\.tsx)?["']`, 'g'), `from "./${local}"`)
  // otros componentes
  out = out.replace(/from ["']\.\.\/([A-Z]\w+)\/\1["']/g, (_m, c: string) => `from "@reg/${LIB}/${kebab(c)}/${kebab(c)}"`)
  // animaciones con prefijo
  for (const a of ANIMS) out = out.replace(new RegExp(`\\banimate-${a}\\b`, 'g'), `animate-tremor-${a}`)
  return tidyImports(out)
}

/** Une los imports de ./tremor-utils en uno y coloca `const Slot` tras el último import. */
function tidyImports(code: string): string {
  let out = code
  const utilRe = /^import \{([^}]+)\} from "\.\/tremor-utils"\n/gm
  const names = [...out.matchAll(utilRe)].flatMap((m) => m[1]!.split(',').map((n) => n.trim()).filter(Boolean))
  if (names.length) {
    let first = true
    out = out.replace(utilRe, () => {
      if (!first) return ''
      first = false
      return `import { ${[...new Set(names)].join(', ')} } from "./tremor-utils"\n`
    })
  }
  const slotLine = '\n\nconst Slot = SlotPrimitive.Slot'
  if (out.includes(slotLine)) {
    out = out.replace(slotLine, '')
    const lines = out.split('\n')
    let last = -1
    lines.forEach((l, i) => {
      if (/^import .* from ["']/.test(l) || /^\} from ["']/.test(l)) last = i
    })
    lines.splice(last + 1, 0, '', 'const Slot = SlotPrimitive.Slot')
    out = lines.join('\n')
  }
  return out.replace(/\n{3,}/g, '\n\n')
}

export function themeCss(globals: string): string {
  const theme = globals.match(/@theme\s*\{([\s\S]*)\n\}\n/)?.[1]
  if (!theme) throw new Error('globals.css: no se encontró @theme')
  let css = theme
  for (const a of ANIMS) css = css.replace(new RegExp(`--animate-${a}:`, 'g'), `--animate-tremor-${a}:`)
  // renombra keyframes (camelCase) con prefijo
  const kf = [...css.matchAll(/@keyframes (\w+)/g)].map((m) => m[1]!)
  for (const k of kf) css = css.replace(new RegExp(`\\b${k}\\b`, 'g'), `tremor${k[0]!.toUpperCase()}${k.slice(1)}`)
  return `/* Tremor Raw — animaciones (de src/globals.css, Apache-2.0), con prefijo tremor- */\n@theme {${css}\n}\n`
}

const UTILS_HEADER = `/**
 * Utilidades de Tremor Raw (Apache-2.0) agrupadas en un solo archivo por item:
 * cx, focusRing, focusInput, hasErrorInput, chartColors, getYAxisDomain,
 * hasOnlyOneValueForKey, useOnWindowResize + un shim mínimo de \`tailwind-variants\`
 * (tv con base/slots/variants/defaultVariants) para no depender de ese paquete.
 */
`
const TV_SHIM = `
// ---- shim de tailwind-variants (subset usado por Tremor Raw) ----
type ClassProp = { class?: ClassValue; className?: ClassValue }
type VariantValue = ClassValue | Record<string, ClassValue>
type VariantsConfig = Record<string, Record<string, VariantValue>>
type StringToBoolean<T> = T extends "true" | "false" ? boolean : T
type VariantSelection<V extends VariantsConfig> = {
  [K in keyof V]?: StringToBoolean<keyof V[K]> | null | undefined
}
type SlotFns<S> = { [K in keyof S | "base"]: (opts?: ClassProp) => string }

type TVConfig<V extends VariantsConfig, S extends Record<string, ClassValue> | undefined> = {
  base?: ClassValue
  slots?: S
  variants?: V
  defaultVariants?: VariantSelection<V>
}

export function tv<V extends VariantsConfig, S extends Record<string, ClassValue>>(
  config: TVConfig<V, S> & { slots: S },
): (props?: VariantSelection<V>) => SlotFns<S>
export function tv<V extends VariantsConfig>(
  config: TVConfig<V, undefined>,
): (props?: VariantSelection<V> & ClassProp) => string
export function tv(config: TVConfig<VariantsConfig, Record<string, ClassValue> | undefined>) {
  const { base, slots, variants = {}, defaultVariants = {} } = config
  const isSlotMap = (v: VariantValue): v is Record<string, ClassValue> =>
    !!slots && typeof v === "object" && v !== null && !Array.isArray(v)
  const pick = (props: Record<string, unknown> | undefined) =>
    Object.keys(variants).map((key) => {
      const sel = props?.[key] ?? (defaultVariants as Record<string, unknown>)[key]
      return sel == null ? undefined : variants[key]![String(sel)]
    })
  if (!slots) {
    return (props?: Record<string, unknown> & ClassProp) =>
      cx(base, ...pick(props).map((v) => v as ClassValue), props?.class, props?.className)
  }
  return (props?: Record<string, unknown>) => {
    const chosen = pick(props)
    const result: Record<string, (opts?: ClassProp) => string> = {}
    for (const slot of ["base", ...Object.keys(slots)]) {
      const slotBase = slot === "base" ? base : slots[slot]
      const fromVariants = chosen.map((v) =>
        v == null ? undefined : isSlotMap(v) ? v[slot] : slot === "base" ? v : undefined,
      )
      result[slot] = (opts?: ClassProp) => cx(slotBase, ...fromVariants, opts?.class, opts?.className)
    }
    return result
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type VariantProps<T extends (...args: any) => any> = Omit<
  NonNullable<Parameters<T>[0]>,
  "class" | "className"
>
`

function buildUtils(files: Record<string, string>): string {
  const strip = (code: string) =>
    code
      .replace(/^\/\/ Tremor .*\n/m, '')
      .replace(/^\/\* eslint-disable[^*]*\*\/\n/m, '')
      .replace(/^import .*\n/gm, '')
      .trim()
  const order = ['utils/cx.ts', 'utils/focusRing.ts', 'utils/focusInput.ts', 'utils/hasErrorInput.ts', 'utils/chartColors.ts', 'utils/getYAxisDomain.ts', 'utils/hasOnlyOneValueForKey.ts', 'hooks/useOnWindowResize.ts']
  return (
    UTILS_HEADER +
    `/* eslint-disable @typescript-eslint/no-explicit-any */\nimport * as React from "react"\nimport { clsx, type ClassValue } from "clsx"\nimport { twMerge } from "tailwind-merge"\n\n` +
    order.map((p) => `// ---- ${p.replace(/^.*\//, '').replace(/\.ts$/, '')} ----\n${strip(files[p]!)}`).join('\n\n') +
    '\n' +
    TV_SHIM
  )
}

// ---------- main ----------
async function main() {
  mkdirSync(LIB_DIR, { recursive: true })
  if (!existsSync(join(LIB_DIR, 'LICENSE'))) writeFileSync(join(LIB_DIR, 'LICENSE'), gh('LICENSE'))
  writeFileSync(
    join(LIB_DIR, 'library.json'),
    JSON.stringify(
      {
        library: LIB,
        title: 'Tremor',
        url: 'https://tremor.so',
        repo: 'https://github.com/tremorlabs/tremor',
        license: 'Apache-2.0',
        licenseKind: 'permissive',
        notes:
          'Tremor Raw: solo componentes gratuitos copy-paste (src/components). Excluidos Tremor Blocks/Templates (pago). tailwind-variants → shim propio; remixicon → lucide-react. Omitidos Calendar y DatePicker (react-day-picker v8 / react-aria no instalados).',
      },
      null,
      2,
    ) + '\n',
  )

  const utilsSrc: Record<string, string> = {}
  for (const p of ['utils/cx.ts', 'utils/focusRing.ts', 'utils/focusInput.ts', 'utils/hasErrorInput.ts', 'utils/chartColors.ts', 'utils/getYAxisDomain.ts', 'utils/hasOnlyOneValueForKey.ts', 'hooks/useOnWindowResize.ts'])
    utilsSrc[p] = gh(`src/${p}`)
  const utils = buildUtils(utilsSrc)
  const theme = themeCss(gh('src/globals.css'))

  const comps = listComponents()
  const done: string[] = []
  const skipped: string[] = []
  for (const comp of comps) {
    const name = kebab(comp)
    if (only && !only.has(name)) continue
    if (SKIP[comp]) {
      skipped.push(`${name}: ${SKIP[comp]}`)
      continue
    }
    const meta = META[comp]
    if (!meta) {
      skipped.push(`${name}: sin metadatos en META (componente nuevo en upstream)`)
      continue
    }
    const dir = join(LIB_DIR, name)
    const itemJson = join(dir, 'item.json')
    if (existsSync(itemJson) && !force) {
      skipped.push(`${name}: ya existe`)
      continue
    }
    mkdirSync(dir, { recursive: true })

    // archivos del componente
    const sources: { orig: string; file: string; code: string }[] = [{ orig: comp, file: `${name}.tsx`, code: gh(`src/components/${comp}/${comp}.tsx`) }]
    if (comp === 'Toast') {
      sources.unshift({ orig: 'Toaster', file: 'toaster.tsx', code: gh('src/components/Toast/Toaster.tsx') })
      sources.push({ orig: 'useToast', file: 'use-toast.ts', code: gh('src/hooks/useToast.ts') })
    }
    const localFiles = Object.fromEntries(sources.map((s) => [s.orig, s.file.replace(/\.tsx?$/, '')]))
    let usesTheme = false
    for (const s of sources) {
      const code = rewriteTremor(s.code, localFiles)
      if (/animate-tremor-/.test(code)) usesTheme = true
      writeFileSync(join(dir, s.file), code)
    }
    writeFileSync(join(dir, 'tremor-utils.ts'), utils)
    if (usesTheme) writeFileSync(join(dir, 'theme.css'), theme)

    const allCode = sources.map((s) => rewriteTremor(s.code, localFiles)).join('\n')
    const regDeps = [...new Set([...allCode.matchAll(/@reg\/tremor\/([a-z-]+)\//g)].map((m) => `${LIB}/${m[1]}`))]
    const deps = ['clsx', 'tailwind-merge']
    if (/from "radix-ui"/.test(allCode)) deps.push('radix-ui')
    if (/from "lucide-react"/.test(allCode)) deps.push('lucide-react')
    if (/from "recharts/.test(allCode)) deps.push('recharts')

    const prev = existsSync(itemJson) ? (JSON.parse(readFileSync(itemJson, 'utf8')) as ItemInput) : null
    const demoExists = existsSync(join(dir, 'demo.tsx'))
    const exportName = meta.exportName ?? comp
    const item: ItemInput = {
      name,
      title: meta.title,
      description: meta.description,
      library: LIB,
      categories: meta.categories,
      tags: ['tremor', 'dashboard', ...(meta.tags ?? [])],
      platforms: ['web'],
      runtime: 'react',
      exportName,
      files: [...sources.map((s) => s.file), 'tremor-utils.ts'],
      ...(demoExists ? { demo: 'demo.tsx' } : {}),
      ...(usesTheme ? { tailwindCss: 'theme.css' } : {}),
      dependencies: deps,
      registryDependencies: regDeps,
      props: meta.props ?? {},
      defaultProps: meta.defaultProps ?? {},
      preview: meta.preview ?? { height: 320, layout: 'centered', theme: 'both' },
      source: {
        url: `https://tremor.so/docs/${/Chart|BarList|CategoryBar|Tracker/.test(comp) ? 'visualizations' : 'ui'}/${name.replace(/^spark-chart$/, 'spark-charts')}`,
        repo: 'https://github.com/tremorlabs/tremor',
        license: 'Apache-2.0',
        licenseKind: 'permissive',
        author: 'Tremor Labs',
      },
      status: prev?.status === 'ok' && !force ? 'ok' : 'untested',
      addedAt: prev?.addedAt ?? new Date().toISOString().slice(0, 10),
    }
    writeFileSync(itemJson, JSON.stringify(item, null, 2) + '\n')
    done.push(name)
  }
  console.log(`+ ${done.length} importados: ${done.join(', ')}`)
  if (skipped.length) console.log(`= omitidos:\n  - ${skipped.join('\n  - ')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
