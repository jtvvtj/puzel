/**
 * Primitivas de layout del canvas (no viven en el registry).
 *
 * Fuente única de verdad: el canvas (React) y el exportador (TSX en texto) usan la MISMA
 * descripción declarativa (`ElementSpec`) y las MISMAS clases Tailwind, así que lo que se ve
 * en el canvas es exactamente lo que se exporta.
 *
 * IMPORTANTE: todas las clases Tailwind están escritas como strings literales completos
 * (nada de `grid-cols-${n}`) para que el escáner de Tailwind las detecte tanto en el Studio
 * como en el proyecto exportado.
 */

import { DEFAULT_ICON, safeIconName } from './icons'

/* ───────────────────────────── tipos ───────────────────────────── */

export type Option = { label: string; value: string | number | boolean }

export type PrimitiveField =
  | { type: 'text'; label: string; placeholder?: string }
  | { type: 'textarea'; label: string; placeholder?: string }
  | { type: 'number'; label: string; min?: number; max?: number; step?: number }
  | { type: 'select'; label: string; options: Option[] }
  | { type: 'radio'; label: string; options: Option[] }
  | { type: 'color'; label: string }
  | { type: 'slot'; label: string; disallow?: string[] }
  /** editor de código (Custom JSX) */
  | { type: 'code'; label: string }
  /** nombre de ícono Iconify (`set:nombre`) con buscador */
  | { type: 'icon'; label: string }

/** Ícono Iconify: se renderiza con `<Icon />` de `@iconify/react`. */
export type IconSpec = { icon: string; width?: number; height?: number; color?: string; className?: string }

/** Elemento HTML declarativo. Si `slot` está definido, sus hijos son el contenido de ese slot. */
export interface ElementSpec {
  tag: string
  className?: string
  attrs?: Record<string, string | number | boolean | undefined>
  style?: Record<string, string>
  slot?: string
  children?: SpecChild[]
}

export type SpecChild = string | ElementSpec | { iconify: IconSpec }

export type PrimitiveCategory = 'layout' | 'content' | 'advanced' | 'free'

export interface PrimitiveDef {
  name: string
  label: string
  description: string
  category: PrimitiveCategory
  /** nombre lucide del ícono para el panel de componentes */
  icon: string
  fields: Record<string, PrimitiveField>
  defaultProps: Record<string, unknown>
  /** Describe el render. `custom` = Custom JSX (se maneja aparte). */
  spec?: (props: Record<string, unknown>) => SpecChild
}

/* ──────────────────────────── helpers ──────────────────────────── */

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : v == null ? d : String(v))
const pick = <T extends Record<string, string>>(map: T, v: unknown, d: keyof T): string => map[str(v) as keyof T] ?? map[d]!
const opts = (map: Record<string, string>, labels: Record<string, string>): Option[] =>
  Object.keys(map).map((k) => ({ value: k, label: labels[k] ?? k }))

/**
 * URL segura para href/src: http(s), mailto, tel, anclas (#), rutas relativas y data:image.
 * Cualquier otro esquema (javascript:, vbscript:, data:text/html…) se descarta.
 */
export function safeUrl(v: unknown, kind: 'href' | 'src' = 'href'): string {
  const s = str(v).trim()
  if (!s) return ''
  // quitar caracteres de control/espacios que los navegadores ignoran dentro del esquema
  const probe = s.replace(/[\u0000-\u001f\u007f\s]+/g, '').toLowerCase()
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(probe)?.[1]
  if (!scheme) return s
  if (scheme === 'http' || scheme === 'https') return s
  if (kind === 'href' && (scheme === 'mailto' || scheme === 'tel')) return s
  if (kind === 'src' && /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml)[;,]/.test(probe)) return s
  return ''
}

/** Una lista de letras CSS («"Lora Variable", Georgia, serif»): solo nombres, comillas y comas; nada más pasa. */
export function safeFont(v: unknown): string {
  const s = str(v).trim().slice(0, 200)
  return /^[\w\s"',-]+$/.test(s) ? s : ''
}

const BOOL: Option[] = [
  { label: 'Sí', value: true },
  { label: 'No', value: false },
]

/* ─────────────────────────── escalas ──────────────────────────── */

const GAP = {
  '0': 'gap-0',
  '1': 'gap-1',
  '2': 'gap-2',
  '3': 'gap-3',
  '4': 'gap-4',
  '6': 'gap-6',
  '8': 'gap-8',
  '10': 'gap-10',
  '12': 'gap-12',
  '16': 'gap-16',
}
const GAP_LABELS: Record<string, string> = { '0': '0', '1': '4 px', '2': '8 px', '3': '12 px', '4': '16 px', '6': '24 px', '8': '32 px', '10': '40 px', '12': '48 px', '16': '64 px' }

const ALIGN = { start: 'items-start', center: 'items-center', end: 'items-end', stretch: 'items-stretch', baseline: 'items-baseline' }
const ALIGN_LABELS = { start: 'Inicio', center: 'Centro', end: 'Final', stretch: 'Estirar', baseline: 'Línea base' }
const JUSTIFY = { start: 'justify-start', center: 'justify-center', end: 'justify-end', between: 'justify-between', around: 'justify-around', evenly: 'justify-evenly' }
const JUSTIFY_LABELS = { start: 'Inicio', center: 'Centro', end: 'Final', between: 'Separados', around: 'Alrededor', evenly: 'Uniforme' }
const TEXT_ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' }
const TEXT_ALIGN_LABELS = { left: 'Izquierda', center: 'Centro', right: 'Derecha' }

const SECTION_BG = {
  none: '',
  muted: 'bg-muted/50',
  card: 'bg-card text-card-foreground',
  primary: 'bg-primary text-primary-foreground',
  dark: 'bg-zinc-950 text-zinc-50',
  gradient: 'bg-gradient-to-b from-background via-muted/40 to-background',
}
const SECTION_BG_LABELS = { none: 'Ninguno', muted: 'Suave', card: 'Card', primary: 'Primario', dark: 'Oscuro', gradient: 'Degradado' }
const PAD_Y = { none: '', sm: 'py-8', md: 'py-12 md:py-16', lg: 'py-16 md:py-24', xl: 'py-24 md:py-32' }
const PAD_X = { none: '', sm: 'px-4', md: 'px-4 md:px-6', lg: 'px-6 md:px-8' }
const SIZE_LABELS = { none: 'Ninguno', xs: 'XS', sm: 'S', md: 'M', lg: 'L', xl: 'XL', '2xl': '2XL' }
const MIN_H = { auto: '', half: 'min-h-[50vh]', screen: 'min-h-screen' }
const MIN_H_LABELS = { auto: 'Automática', half: 'Media pantalla', screen: 'Pantalla completa' }

const MAX_W = {
  sm: 'max-w-xl',
  md: 'max-w-3xl',
  lg: 'max-w-5xl',
  xl: 'max-w-6xl',
  '2xl': 'max-w-7xl',
  full: 'max-w-none',
}
const MAX_W_LABELS = { sm: '576 px', md: '768 px', lg: '1024 px', xl: '1152 px', '2xl': '1280 px', full: 'Completo' }

const DIRECTION = { vertical: 'flex-col', horizontal: 'flex-row', responsive: 'flex-col md:flex-row' }
const DIRECTION_LABELS = { vertical: 'Vertical', horizontal: 'Horizontal', responsive: 'Vertical → horizontal (≥ tablet)' }

const COLS_BASE = { '1': 'grid-cols-1', '2': 'grid-cols-2' }
const COLS_MD = { '1': 'md:grid-cols-1', '2': 'md:grid-cols-2', '3': 'md:grid-cols-3', '4': 'md:grid-cols-4' }
const COLS_LG = { '1': 'lg:grid-cols-1', '2': 'lg:grid-cols-2', '3': 'lg:grid-cols-3', '4': 'lg:grid-cols-4', '5': 'lg:grid-cols-5', '6': 'lg:grid-cols-6' }

const COLUMNS_LAYOUT = {
  '1-1': 'md:grid-cols-2',
  '1-2': 'md:grid-cols-[1fr_2fr]',
  '2-1': 'md:grid-cols-[2fr_1fr]',
  '1-3': 'md:grid-cols-[1fr_3fr]',
  '3-1': 'md:grid-cols-[3fr_1fr]',
  '1-1-1': 'md:grid-cols-3',
  '1-2-1': 'md:grid-cols-[1fr_2fr_1fr]',
}
const COLUMNS_LABELS = { '1-1': '50 / 50', '1-2': '33 / 66', '2-1': '66 / 33', '1-3': '25 / 75', '3-1': '75 / 25', '1-1-1': '33 / 33 / 33', '1-2-1': '25 / 50 / 25' }

const SPACER = { xs: 'h-2', sm: 'h-4', md: 'h-8', lg: 'h-12', xl: 'h-16', '2xl': 'h-24' }

const HEADING_SIZE = {
  auto: '',
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl md:text-3xl',
  xl: 'text-3xl md:text-4xl',
  '2xl': 'text-4xl md:text-5xl',
  '3xl': 'text-4xl md:text-5xl lg:text-6xl',
  '4xl': 'text-5xl md:text-6xl lg:text-7xl',
}
const HEADING_AUTO: Record<string, string> = {
  h1: 'text-4xl md:text-5xl lg:text-6xl',
  h2: 'text-3xl md:text-4xl',
  h3: 'text-2xl',
  h4: 'text-xl',
}
const WEIGHT = { normal: '', medium: 'font-medium', semibold: 'font-semibold', bold: 'font-bold', extrabold: 'font-extrabold' }
const WEIGHT_LABELS = { normal: 'Normal', medium: 'Media', semibold: 'Seminegrita', bold: 'Negrita', extrabold: 'Extra negrita' }
const TONE = {
  default: '',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  destructive: 'text-destructive',
  gradient: 'bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent',
}
const TONE_LABELS = { default: 'Normal', muted: 'Atenuado', primary: 'Primario', destructive: 'Peligro', gradient: 'Degradado' }

const TEXT_SIZE = { inherit: '', xs: 'text-xs', sm: 'text-sm', base: 'text-base', lg: 'text-lg', xl: 'text-xl', '2xl': 'text-2xl' }
const TEXT_SIZE_LABELS = { inherit: 'Heredado', xs: 'XS', sm: 'S', base: 'Base', lg: 'L', xl: 'XL', '2xl': '2XL' }
const TEXT_MAXW = { none: '', prose: 'max-w-prose', narrow: 'max-w-md', wide: 'max-w-2xl' }
const TEXT_MAXW_LABELS = { none: 'Sin límite', prose: 'Lectura (65ch)', narrow: 'Angosto', wide: 'Ancho' }

const ASPECT = { auto: '', square: 'aspect-square', video: 'aspect-video', portrait: 'aspect-[3/4]', wide: 'aspect-[21/9]' }
const ASPECT_LABELS = { auto: 'Original', square: '1:1', video: '16:9', portrait: '3:4', wide: '21:9' }
const FIT = { cover: 'object-cover', contain: 'object-contain' }
const ROUNDED = { none: '', md: 'rounded-md', lg: 'rounded-lg', xl: 'rounded-xl', '2xl': 'rounded-2xl', full: 'rounded-full' }
const IMG_W = { full: 'w-full', auto: 'w-auto max-w-full', sm: 'w-full max-w-xs', md: 'w-full max-w-md' }
const IMG_W_LABELS = { full: '100 %', auto: 'Original', sm: 'Pequeña', md: 'Mediana' }

const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50'
const BTN_VARIANT = {
  default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
  ghost: 'hover:bg-accent hover:text-accent-foreground',
  link: 'text-primary underline-offset-4 hover:underline',
  destructive: 'bg-destructive text-white shadow-sm hover:bg-destructive/90',
}
const BTN_VARIANT_LABELS = { default: 'Primario', secondary: 'Secundario', outline: 'Contorno', ghost: 'Fantasma', link: 'Enlace', destructive: 'Peligro' }
const BTN_SIZE = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm', lg: 'h-11 px-6 text-base' }
const BTN_SIZE_LABELS = { sm: 'Pequeño', md: 'Mediano', lg: 'Grande' }

const CARD_PAD = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8' }
const CARD_VARIANT = {
  default: 'border bg-card text-card-foreground shadow-sm',
  muted: 'bg-muted/60',
  outline: 'border border-dashed',
  elevated: 'border bg-card text-card-foreground shadow-xl',
  primary: 'bg-primary text-primary-foreground shadow-sm',
}
const CARD_VARIANT_LABELS = { default: 'Tarjeta', muted: 'Suave', outline: 'Contorno punteado', elevated: 'Elevada', primary: 'Primaria' }
const CARD_ROUNDED = { md: 'rounded-md', lg: 'rounded-lg', xl: 'rounded-xl', '2xl': 'rounded-2xl', '3xl': 'rounded-3xl' }

const BADGE_BASE = 'inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap'
const BADGE_VARIANT = {
  default: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  outline: 'border text-foreground',
  success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  destructive: 'bg-destructive/15 text-destructive',
}
const BADGE_VARIANT_LABELS = { default: 'Primaria', secondary: 'Secundaria', outline: 'Contorno', success: 'Éxito', warning: 'Aviso', destructive: 'Peligro' }

const DIVIDER_SPACING = { none: '', sm: 'my-2', md: 'my-6', lg: 'my-10' }

const INPUT_BASE =
  'w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const INPUT_TYPES = { text: 'text', email: 'email', password: 'password', search: 'search', tel: 'tel', url: 'url', number: 'number', date: 'date', textarea: 'textarea' }
const INPUT_TYPE_LABELS = { text: 'Texto', email: 'Email', password: 'Contraseña', search: 'Búsqueda', tel: 'Teléfono', url: 'URL', number: 'Número', date: 'Fecha', textarea: 'Área de texto' }

/* ─────────────────────────── primitivas ─────────────────────────── */

export const DEFAULT_CUSTOM_JSX = `export default function BloquePersonalizado() {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <p className="text-lg font-semibold">Bloque JSX personalizado</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Edita el código en el panel derecho. Puedes usar Tailwind y React.
      </p>
    </div>
  )
}
`

export const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80'

export const PRIMITIVES: PrimitiveDef[] = [
  {
    name: 'Section',
    label: 'Sección',
    description: 'Bloque de página a todo el ancho con fondo y espaciado vertical.',
    category: 'layout',
    icon: 'rectangle-horizontal',
    fields: {
      children: { type: 'slot', label: 'Contenido' },
      background: { type: 'select', label: 'Fondo', options: opts(SECTION_BG, SECTION_BG_LABELS) },
      paddingY: { type: 'select', label: 'Espaciado vertical', options: opts(PAD_Y, SIZE_LABELS) },
      paddingX: { type: 'select', label: 'Espaciado horizontal', options: opts(PAD_X, SIZE_LABELS) },
      minHeight: { type: 'select', label: 'Altura mínima', options: opts(MIN_H, MIN_H_LABELS) },
      anchor: { type: 'text', label: 'Ancla (id)', placeholder: 'ej. precios' },
    },
    defaultProps: { children: [], background: 'none', paddingY: 'lg', paddingX: 'md', minHeight: 'auto', anchor: '' },
    spec: (p) => ({
      tag: 'section',
      attrs: { id: str(p.anchor) || undefined },
      className: cx('relative w-full', pick(SECTION_BG, p.background, 'none'), pick(PAD_Y, p.paddingY, 'lg'), pick(PAD_X, p.paddingX, 'md'), pick(MIN_H, p.minHeight, 'auto')),
      slot: 'children',
    }),
  },
  {
    name: 'Container',
    label: 'Contenedor',
    description: 'Centra el contenido con un ancho máximo.',
    category: 'layout',
    icon: 'square-dashed',
    fields: {
      children: { type: 'slot', label: 'Contenido' },
      maxWidth: { type: 'select', label: 'Ancho máximo', options: opts(MAX_W, MAX_W_LABELS) },
      paddingX: { type: 'select', label: 'Espaciado horizontal', options: opts(PAD_X, SIZE_LABELS) },
    },
    defaultProps: { children: [], maxWidth: 'xl', paddingX: 'none' },
    spec: (p) => ({ tag: 'div', className: cx('mx-auto w-full', pick(MAX_W, p.maxWidth, 'xl'), pick(PAD_X, p.paddingX, 'none')), slot: 'children' }),
  },
  {
    name: 'Stack',
    label: 'Pila',
    description: 'Apila elementos en fila o columna (flexbox).',
    category: 'layout',
    icon: 'rows-3',
    fields: {
      items: { type: 'slot', label: 'Elementos' },
      direction: { type: 'select', label: 'Dirección', options: opts(DIRECTION, DIRECTION_LABELS) },
      gap: { type: 'select', label: 'Separación', options: opts(GAP, GAP_LABELS) },
      align: { type: 'select', label: 'Alinear (eje cruzado)', options: opts(ALIGN, ALIGN_LABELS) },
      justify: { type: 'select', label: 'Justificar (eje principal)', options: opts(JUSTIFY, JUSTIFY_LABELS) },
      wrap: { type: 'radio', label: 'Permitir salto de línea', options: BOOL },
    },
    defaultProps: { items: [], direction: 'vertical', gap: '4', align: 'stretch', justify: 'start', wrap: false },
    spec: (p) => ({
      tag: 'div',
      className: cx('flex', pick(DIRECTION, p.direction, 'vertical'), pick(GAP, p.gap, '4'), pick(ALIGN, p.align, 'stretch'), pick(JUSTIFY, p.justify, 'start'), p.wrap === true && 'flex-wrap'),
      slot: 'items',
    }),
  },
  {
    name: 'Grid',
    label: 'Grilla',
    description: 'Grilla responsive: columnas distintas para móvil, tablet y escritorio.',
    category: 'layout',
    icon: 'layout-grid',
    fields: {
      items: { type: 'slot', label: 'Celdas' },
      colsMobile: { type: 'select', label: 'Columnas en móvil', options: opts(COLS_BASE, {}) },
      colsTablet: { type: 'select', label: 'Columnas en tablet (≥ 768 px)', options: opts(COLS_MD, {}) },
      colsDesktop: { type: 'select', label: 'Columnas en escritorio (≥ 1024 px)', options: opts(COLS_LG, {}) },
      gap: { type: 'select', label: 'Separación', options: opts(GAP, GAP_LABELS) },
    },
    defaultProps: { items: [], colsMobile: '1', colsTablet: '2', colsDesktop: '3', gap: '6' },
    spec: (p) => ({
      tag: 'div',
      className: cx('grid', pick(COLS_BASE, p.colsMobile, '1'), pick(COLS_MD, p.colsTablet, '2'), pick(COLS_LG, p.colsDesktop, '3'), pick(GAP, p.gap, '6')),
      slot: 'items',
    }),
  },
  {
    name: 'Columns',
    label: 'Columnas',
    description: 'Dos o tres columnas con proporciones; se apilan en móvil.',
    category: 'layout',
    icon: 'columns-3',
    fields: {
      layout: { type: 'select', label: 'Proporción', options: opts(COLUMNS_LAYOUT, COLUMNS_LABELS) },
      gap: { type: 'select', label: 'Separación', options: opts(GAP, GAP_LABELS) },
      align: { type: 'select', label: 'Alineación vertical', options: opts({ start: '', center: '', end: '', stretch: '' }, ALIGN_LABELS) },
      col1: { type: 'slot', label: 'Columna 1' },
      col2: { type: 'slot', label: 'Columna 2' },
      col3: { type: 'slot', label: 'Columna 3 (solo layouts de 3)' },
    },
    defaultProps: { layout: '1-1', gap: '8', align: 'stretch', col1: [], col2: [], col3: [] },
    spec: (p) => {
      const layout = str(p.layout, '1-1')
      const three = layout.split('-').length === 3
      const col = (slot: string): ElementSpec => ({ tag: 'div', className: 'flex min-w-0 flex-col gap-4', slot })
      return {
        tag: 'div',
        className: cx('grid grid-cols-1', pick(COLUMNS_LAYOUT, layout, '1-1'), pick(GAP, p.gap, '8'), pick(ALIGN, p.align, 'stretch')),
        children: three ? [col('col1'), col('col2'), col('col3')] : [col('col1'), col('col2')],
      }
    },
  },
  {
    name: 'Spacer',
    label: 'Espaciador',
    description: 'Espacio vertical en blanco.',
    category: 'layout',
    icon: 'separator-horizontal',
    fields: { size: { type: 'select', label: 'Alto', options: opts(SPACER, { xs: '8 px', sm: '16 px', md: '32 px', lg: '48 px', xl: '64 px', '2xl': '96 px' }) } },
    defaultProps: { size: 'md' },
    spec: (p) => ({ tag: 'div', attrs: { 'aria-hidden': 'true' }, className: pick(SPACER, p.size, 'md') }),
  },
  {
    name: 'Heading',
    label: 'Título',
    description: 'Encabezado h1–h4 con tamaño responsive.',
    category: 'content',
    icon: 'heading',
    fields: {
      text: { type: 'textarea', label: 'Texto' },
      level: { type: 'select', label: 'Nivel', options: ['h1', 'h2', 'h3', 'h4'].map((v) => ({ label: v.toUpperCase(), value: v })) },
      size: { type: 'select', label: 'Tamaño', options: opts(HEADING_SIZE, { auto: 'Según nivel', sm: 'S', md: 'M', lg: 'L', xl: 'XL', '2xl': '2XL', '3xl': '3XL', '4xl': '4XL' }) },
      weight: { type: 'select', label: 'Peso', options: opts(WEIGHT, WEIGHT_LABELS) },
      tone: { type: 'select', label: 'Color', options: opts(TONE, TONE_LABELS) },
      align: { type: 'radio', label: 'Alineación', options: opts(TEXT_ALIGN, TEXT_ALIGN_LABELS) },
    },
    defaultProps: { text: 'Construye más rápido con componentes listos', level: 'h2', size: 'auto', weight: 'bold', tone: 'default', align: 'left' },
    spec: (p) => {
      const level = ['h1', 'h2', 'h3', 'h4'].includes(str(p.level)) ? str(p.level) : 'h2'
      const size = str(p.size, 'auto') === 'auto' ? HEADING_AUTO[level]! : pick(HEADING_SIZE, p.size, 'auto')
      const text = str(p.text)
      return {
        tag: level,
        className: cx('tracking-tight text-balance', size, pick(WEIGHT, p.weight, 'bold'), pick(TONE, p.tone, 'default'), pick(TEXT_ALIGN, p.align, 'left'), text.includes('\n') && 'whitespace-pre-line'),
        children: [text],
      }
    },
  },
  {
    name: 'Text',
    label: 'Texto',
    description: 'Párrafo o texto en línea.',
    category: 'content',
    icon: 'pilcrow',
    fields: {
      text: { type: 'textarea', label: 'Texto' },
      as: { type: 'select', label: 'Etiqueta', options: ['p', 'span', 'div', 'small', 'strong'].map((v) => ({ label: `<${v}>`, value: v })) },
      size: { type: 'select', label: 'Tamaño', options: opts(TEXT_SIZE, TEXT_SIZE_LABELS) },
      weight: { type: 'select', label: 'Peso', options: opts(WEIGHT, WEIGHT_LABELS) },
      tone: { type: 'select', label: 'Color', options: opts(TONE, TONE_LABELS) },
      align: { type: 'radio', label: 'Alineación', options: opts(TEXT_ALIGN, TEXT_ALIGN_LABELS) },
      maxWidth: { type: 'select', label: 'Ancho máximo', options: opts(TEXT_MAXW, TEXT_MAXW_LABELS) },
    },
    defaultProps: {
      text: 'Arrastra componentes desde el panel izquierdo, edita sus propiedades a la derecha y exporta un proyecto listo para producción.',
      as: 'p',
      size: 'base',
      weight: 'normal',
      tone: 'muted',
      align: 'left',
      maxWidth: 'none',
    },
    spec: (p) => {
      const tag = ['p', 'span', 'div', 'small', 'strong'].includes(str(p.as)) ? str(p.as) : 'p'
      const text = str(p.text)
      const align = str(p.align, 'left') === 'left' ? '' : pick(TEXT_ALIGN, p.align, 'left')
      const className = cx(pick(TEXT_SIZE, p.size, 'inherit'), pick(WEIGHT, p.weight, 'normal'), pick(TONE, p.tone, 'default'), align, pick(TEXT_MAXW, p.maxWidth, 'none'), text.includes('\n') && 'whitespace-pre-line')
      // texto en línea "desnudo" (p. ej. children de un botón): se exporta como texto plano
      if (tag === 'span' && !className) return text
      return { tag, className: className || undefined, children: [text] }
    },
  },
  {
    name: 'Image',
    label: 'Imagen',
    description: 'Imagen responsive con proporción y bordes.',
    category: 'content',
    icon: 'image',
    fields: {
      src: { type: 'text', label: 'URL de la imagen', placeholder: 'https://…' },
      alt: { type: 'text', label: 'Texto alternativo' },
      aspect: { type: 'select', label: 'Proporción', options: opts(ASPECT, ASPECT_LABELS) },
      fit: { type: 'radio', label: 'Ajuste', options: [{ label: 'Cubrir', value: 'cover' }, { label: 'Contener', value: 'contain' }] },
      width: { type: 'select', label: 'Ancho', options: opts(IMG_W, IMG_W_LABELS) },
      rounded: { type: 'select', label: 'Bordes redondeados', options: opts(ROUNDED, { none: 'Ninguno', md: 'M', lg: 'L', xl: 'XL', '2xl': '2XL', full: 'Círculo' }) },
      shadow: { type: 'radio', label: 'Sombra', options: BOOL },
    },
    defaultProps: { src: PLACEHOLDER_IMAGE, alt: 'Persona programando en una laptop', aspect: 'video', fit: 'cover', width: 'full', rounded: 'xl', shadow: false },
    spec: (p) => ({
      tag: 'img',
      attrs: { src: safeUrl(p.src, 'src') || PLACEHOLDER_IMAGE, alt: str(p.alt), loading: 'lazy' },
      className: cx('block h-auto', pick(IMG_W, p.width, 'full'), pick(ASPECT, p.aspect, 'auto'), pick(FIT, p.fit, 'cover'), pick(ROUNDED, p.rounded, 'none'), p.shadow === true && 'shadow-lg'),
    }),
  },
  {
    name: 'Button',
    label: 'Botón',
    description: 'Botón o enlace con estilos shadcn (Tailwind plano, sin dependencias).',
    category: 'content',
    icon: 'mouse-pointer-click',
    fields: {
      label: { type: 'text', label: 'Texto' },
      href: { type: 'text', label: 'Enlace (vacío = <button>)', placeholder: '#precios' },
      variant: { type: 'select', label: 'Variante', options: opts(BTN_VARIANT, BTN_VARIANT_LABELS) },
      size: { type: 'radio', label: 'Tamaño', options: opts(BTN_SIZE, BTN_SIZE_LABELS) },
      icon: { type: 'icon', label: 'Ícono (opcional)' },
      fullWidth: { type: 'radio', label: 'Ancho completo', options: BOOL },
    },
    defaultProps: { label: 'Comenzar', href: '', variant: 'default', size: 'md', icon: '', fullWidth: false },
    spec: (p) => {
      const href = safeUrl(p.href)
      const icon = safeIconName(p.icon, '')
      const children: SpecChild[] = []
      if (icon) children.push({ iconify: { icon, width: 16, height: 16 } })
      children.push(str(p.label))
      return {
        tag: href ? 'a' : 'button',
        attrs: href ? { href } : { type: 'button' },
        className: cx(BTN_BASE, pick(BTN_VARIANT, p.variant, 'default'), pick(BTN_SIZE, p.size, 'md'), p.fullWidth === true && 'w-full'),
        children,
      }
    },
  },
  {
    name: 'Card',
    label: 'Tarjeta',
    description: 'Caja con borde y fondo de tarjeta (estilo shadcn) que contiene otros bloques.',
    category: 'layout',
    icon: 'square',
    fields: {
      children: { type: 'slot', label: 'Contenido' },
      padding: { type: 'select', label: 'Relleno', options: opts(CARD_PAD, SIZE_LABELS) },
      gap: { type: 'select', label: 'Separación interna', options: opts(GAP, GAP_LABELS) },
      variant: { type: 'select', label: 'Estilo', options: opts(CARD_VARIANT, CARD_VARIANT_LABELS) },
      rounded: { type: 'select', label: 'Bordes redondeados', options: opts(CARD_ROUNDED, { md: 'M', lg: 'L', xl: 'XL', '2xl': '2XL', '3xl': '3XL' }) },
    },
    defaultProps: { children: [], padding: 'md', gap: '4', variant: 'default', rounded: 'xl' },
    spec: (p) => ({
      tag: 'div',
      className: cx('flex min-w-0 flex-col', pick(CARD_VARIANT, p.variant, 'default'), pick(CARD_PAD, p.padding, 'md'), pick(GAP, p.gap, '4'), pick(CARD_ROUNDED, p.rounded, 'xl')),
      slot: 'children',
    }),
  },
  {
    name: 'Badge',
    label: 'Insignia',
    description: 'Etiqueta pequeña (estado, novedad, categoría).',
    category: 'content',
    icon: 'badge',
    fields: {
      text: { type: 'text', label: 'Texto' },
      variant: { type: 'select', label: 'Variante', options: opts(BADGE_VARIANT, BADGE_VARIANT_LABELS) },
      icon: { type: 'icon', label: 'Ícono (opcional)' },
    },
    defaultProps: { text: 'Nuevo', variant: 'secondary', icon: '' },
    spec: (p) => {
      const icon = safeIconName(p.icon, '')
      const children: SpecChild[] = []
      if (icon) children.push({ iconify: { icon, width: 12, height: 12 } })
      children.push(str(p.text))
      return { tag: 'span', className: cx(BADGE_BASE, pick(BADGE_VARIANT, p.variant, 'secondary')), children }
    },
  },
  {
    name: 'Divider',
    label: 'Separador',
    description: 'Línea horizontal para separar contenido.',
    category: 'layout',
    icon: 'minus',
    fields: { spacing: { type: 'select', label: 'Margen vertical', options: opts(DIVIDER_SPACING, SIZE_LABELS) } },
    defaultProps: { spacing: 'md' },
    spec: (p) => ({ tag: 'hr', className: cx('w-full border-0 border-t border-border', pick(DIVIDER_SPACING, p.spacing, 'md')) }),
  },
  {
    name: 'Input',
    label: 'Campo de texto',
    description: 'Campo de formulario con etiqueta (texto, email, contraseña, búsqueda…).',
    category: 'content',
    icon: 'text-cursor-input',
    fields: {
      label: { type: 'text', label: 'Etiqueta (vacío = sin etiqueta)' },
      name: { type: 'text', label: 'Nombre (name)' },
      inputType: { type: 'select', label: 'Tipo', options: opts(INPUT_TYPES, INPUT_TYPE_LABELS) },
      placeholder: { type: 'text', label: 'Texto de ejemplo' },
      hint: { type: 'text', label: 'Ayuda (opcional)' },
      required: { type: 'radio', label: 'Obligatorio', options: BOOL },
    },
    defaultProps: { label: 'Correo electrónico', name: 'email', inputType: 'email', placeholder: 'tu@correo.com', hint: '', required: false },
    spec: (p) => {
      const type = Object.hasOwn(INPUT_TYPES, str(p.inputType)) ? str(p.inputType) : 'text'
      const name = str(p.name).replace(/[^\w-]/g, '').slice(0, 60)
      const label = str(p.label)
      const hint = str(p.hint)
      const input: ElementSpec =
        type === 'textarea'
          ? { tag: 'textarea', attrs: { name: name || undefined, placeholder: str(p.placeholder) || undefined, required: p.required === true || undefined, rows: 4 }, className: cx(INPUT_BASE, 'min-h-24 py-2') }
          : { tag: 'input', attrs: { type, name: name || undefined, placeholder: str(p.placeholder) || undefined, required: p.required === true || undefined }, className: cx(INPUT_BASE, 'h-10') }
      const children: SpecChild[] = []
      if (label) children.push({ tag: 'span', className: 'text-sm font-medium', children: [label] })
      children.push(input)
      if (hint) children.push({ tag: 'span', className: 'text-xs text-muted-foreground', children: [hint] })
      return { tag: 'label', className: 'flex w-full flex-col gap-1.5', children }
    },
  },
  {
    name: 'Icon',
    label: 'Ícono',
    description: 'Ícono de Iconify: más de 150 000 íconos de sets con licencia permisiva (MIT, ISC, Apache, CC0).',
    category: 'content',
    icon: 'smile',
    fields: {
      icon: { type: 'icon', label: 'Ícono' },
      size: { type: 'number', label: 'Tamaño (px)', min: 8, max: 256, step: 4 },
      color: { type: 'color', label: 'Color (vacío = color del texto)' },
    },
    defaultProps: { icon: 'lucide:sparkles', size: 32, color: '' },
    spec: (p) => {
      const size = typeof p.size === 'number' && p.size > 0 ? p.size : 32
      return { iconify: { icon: safeIconName(p.icon, DEFAULT_ICON), width: size, height: size, color: str(p.color) || undefined } }
    },
  },
  {
    name: 'CustomJSX',
    label: 'JSX personalizado',
    description: 'Escribe tu propio componente React + Tailwind (se compila en el navegador).',
    category: 'advanced',
    icon: 'code-xml',
    fields: {
      componentName: { type: 'text', label: 'Nombre del componente', placeholder: 'MiBloque' },
      code: { type: 'code', label: 'Código (TSX)' },
    },
    defaultProps: { componentName: 'BloquePersonalizado', code: DEFAULT_CUSTOM_JSX },
  },
]

/* ───────────────────────── primitivas del modo libre ─────────────────────────
 * Las genera «Convertir en página» desde el canvas libre: medidas exactas en px (estilos en línea) para respetar
 * la disposición que armó la persona. No aparecen en el panel de bloques (categoría `free`).
 */
const num = (v: unknown, d: number, min = 0, max = 4000) => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d
}
const px = (v: unknown, d = 0) => `${num(v, d)}px`
/** Solo colores literales (sin url(), var() ni expresiones): nada que inyectar en el estilo. */
export const safeColor = (v: unknown): string => {
  const c = str(v).trim()
  return /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(,\s*[\d.]+\s*)?\)|transparent)$/.test(c) ? c : ''
}
const sizeStyle = (p: Record<string, unknown>): Record<string, string> => {
  const out: Record<string, string> = {}
  if (num(p.width, 0) > 0) Object.assign(out, { width: px(p.width), maxWidth: '100%' })
  return out
}
const FLEX = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', between: 'space-between' } as Record<string, string>
const flexOpts = (keys: string[]): Option[] => keys.map((k) => ({ label: { start: 'Inicio', center: 'Centro', end: 'Final', stretch: 'Estirar', between: 'Separados' }[k] ?? k, value: k }))

const FREE_PRIMITIVES: PrimitiveDef[] = [
  {
    name: 'FreeGroup',
    label: 'Grupo',
    description: 'Fila o columna con la separación y alineación exactas que tenían los elementos.',
    category: 'free',
    icon: 'rows-3',
    fields: {
      items: { type: 'slot', label: 'Elementos' },
      direction: { type: 'radio', label: 'Dirección', options: [{ label: 'Fila', value: 'row' }, { label: 'Columna', value: 'column' }] },
      gap: { type: 'number', label: 'Separación (px)', min: 0, max: 400 },
      padding: { type: 'number', label: 'Relleno (px)', min: 0, max: 400 },
      align: { type: 'select', label: 'Alinear', options: flexOpts(['start', 'center', 'end', 'stretch']) },
      justify: { type: 'select', label: 'Distribuir', options: flexOpts(['start', 'center', 'end', 'between']) },
      stackOnMobile: { type: 'radio', label: 'Apilar en móvil', options: BOOL },
      width: { type: 'number', label: 'Ancho (px, 0 = automático)', min: 0, max: 4000 },
    },
    defaultProps: { items: [], direction: 'column', gap: 16, padding: 0, align: 'start', justify: 'start', stackOnMobile: true, width: 0 },
    spec: (p) => {
      const row = p.direction === 'row'
      return {
        tag: 'div',
        className: cx('flex min-w-0', row ? (p.stackOnMobile === false ? 'flex-row' : 'flex-col sm:flex-row') : 'flex-col'),
        style: { gap: px(p.gap, 16), padding: px(p.padding), alignItems: FLEX[str(p.align)] ?? 'flex-start', justifyContent: FLEX[str(p.justify)] ?? 'flex-start', ...sizeStyle(p) },
        slot: 'items',
      }
    },
  },
  {
    name: 'FreeLayer',
    label: 'Capa',
    description: 'Caja con fondo (color o imagen) que contiene otros elementos encima.',
    category: 'free',
    icon: 'layers',
    fields: {
      children: { type: 'slot', label: 'Contenido' },
      width: { type: 'number', label: 'Ancho (px, 0 = todo)', min: 0, max: 4000 },
      minHeight: { type: 'number', label: 'Alto mínimo (px)', min: 0, max: 4000 },
      padding: { type: 'number', label: 'Relleno (px)', min: 0, max: 400 },
      background: { type: 'color', label: 'Color de fondo' },
      image: { type: 'text', label: 'Imagen de fondo (URL)' },
      radius: { type: 'number', label: 'Bordes redondeados (px)', min: 0, max: 999 },
      align: { type: 'select', label: 'Contenido vertical', options: flexOpts(['start', 'center', 'end']) },
    },
    defaultProps: { children: [], width: 0, minHeight: 0, padding: 24, background: '', image: '', radius: 0, align: 'start' },
    spec: (p) => {
      const img = safeUrl(p.image, 'src')
      const style: Record<string, string> = { padding: px(p.padding, 24), borderRadius: px(p.radius), justifyContent: FLEX[str(p.align)] ?? 'flex-start', ...sizeStyle(p) }
      if (num(p.minHeight, 0) > 0) style.minHeight = px(p.minHeight)
      const bg = safeColor(p.background)
      if (bg) style.backgroundColor = bg
      if (img) Object.assign(style, { backgroundImage: `url(${JSON.stringify(img)})`, backgroundSize: 'cover', backgroundPosition: 'center' })
      return { tag: 'div', className: 'relative flex min-w-0 flex-col overflow-hidden', style, slot: 'children' }
    },
  },
  {
    name: 'FreeText',
    label: 'Texto libre',
    description: 'Texto con tamaño, peso y color exactos.',
    category: 'free',
    icon: 'type',
    fields: {
      text: { type: 'textarea', label: 'Texto' },
      tag: { type: 'select', label: 'Etiqueta', options: ['h1', 'h2', 'h3', 'p'].map((v) => ({ label: `<${v}>`, value: v })) },
      size: { type: 'number', label: 'Tamaño (px)', min: 8, max: 200 },
      weight: { type: 'select', label: 'Peso', options: ['400', '500', '600', '700', '800'].map((v) => ({ label: v, value: v })) },
      color: { type: 'color', label: 'Color' },
      align: { type: 'radio', label: 'Alineación', options: opts(TEXT_ALIGN, TEXT_ALIGN_LABELS) },
      width: { type: 'number', label: 'Ancho (px, 0 = automático)', min: 0, max: 4000 },
      font: { type: 'text', label: 'Tipo de letra (vacío = el de la página)' },
    },
    defaultProps: { text: 'Texto', tag: 'p', size: 16, weight: '400', color: '', align: 'left', width: 0, font: '' },
    spec: (p) => {
      const tag = ['h1', 'h2', 'h3', 'p'].includes(str(p.tag)) ? str(p.tag) : 'p'
      const style: Record<string, string> = { margin: '0', fontSize: px(p.size, 16), fontWeight: String(num(p.weight, 400, 100, 900)), lineHeight: num(p.size, 16) >= 28 ? '1.15' : '1.5', textAlign: ['left', 'center', 'right'].includes(str(p.align)) ? str(p.align) : 'left', whiteSpace: 'pre-wrap', ...sizeStyle(p) }
      const c = safeColor(p.color)
      if (c) style.color = c
      const f = safeFont(p.font)
      if (f) style.fontFamily = f
      return { tag, style, children: [str(p.text)] }
    },
  },
  {
    name: 'FreeImage',
    label: 'Imagen libre',
    description: 'Imagen con ancho, alto y bordes exactos.',
    category: 'free',
    icon: 'image',
    fields: {
      src: { type: 'text', label: 'URL de la imagen' },
      alt: { type: 'text', label: 'Texto alternativo' },
      width: { type: 'number', label: 'Ancho (px)', min: 1, max: 4000 },
      height: { type: 'number', label: 'Alto (px)', min: 1, max: 4000 },
      radius: { type: 'number', label: 'Bordes redondeados (px)', min: 0, max: 999 },
      fit: { type: 'radio', label: 'Ajuste', options: [{ label: 'Cubrir', value: 'cover' }, { label: 'Contener', value: 'contain' }] },
    },
    defaultProps: { src: PLACEHOLDER_IMAGE, alt: '', width: 320, height: 200, radius: 0, fit: 'cover' },
    spec: (p) => ({
      tag: 'img',
      attrs: { src: safeUrl(p.src, 'src') || PLACEHOLDER_IMAGE, alt: str(p.alt), loading: 'lazy' },
      style: { display: 'block', width: px(p.width, 320), maxWidth: '100%', height: 'auto', aspectRatio: `${num(p.width, 320, 1)} / ${num(p.height, 200, 1)}`, objectFit: p.fit === 'contain' ? 'contain' : 'cover', borderRadius: px(p.radius) },
    }),
  },
  {
    name: 'FreeShape',
    label: 'Forma',
    description: 'Rectángulo o círculo de color.',
    category: 'free',
    icon: 'square',
    fields: {
      width: { type: 'number', label: 'Ancho (px)', min: 1, max: 4000 },
      height: { type: 'number', label: 'Alto (px)', min: 1, max: 4000 },
      fill: { type: 'color', label: 'Relleno' },
      radius: { type: 'number', label: 'Bordes redondeados (px, 999 = círculo)', min: 0, max: 999 },
    },
    defaultProps: { width: 160, height: 160, fill: '#f97316', radius: 16 },
    spec: (p) => ({ tag: 'div', attrs: { 'aria-hidden': true }, style: { width: px(p.width, 160), maxWidth: '100%', height: px(p.height, 160), borderRadius: px(p.radius, 16), backgroundColor: safeColor(p.fill) || '#f97316', flexShrink: '0' } }),
  },
  {
    name: 'FreeButton',
    label: 'Botón libre',
    description: 'Botón o enlace con colores y medidas exactas.',
    category: 'free',
    icon: 'mouse-pointer-click',
    fields: {
      label: { type: 'text', label: 'Texto' },
      href: { type: 'text', label: 'Enlace (vacío = <button>)' },
      background: { type: 'color', label: 'Fondo' },
      color: { type: 'color', label: 'Texto' },
      size: { type: 'number', label: 'Tamaño de letra (px)', min: 8, max: 64 },
      radius: { type: 'number', label: 'Bordes redondeados (px)', min: 0, max: 999 },
      width: { type: 'number', label: 'Ancho (px, 0 = automático)', min: 0, max: 4000 },
      height: { type: 'number', label: 'Alto (px)', min: 16, max: 400 },
      font: { type: 'text', label: 'Tipo de letra (vacío = el de la página)' },
    },
    defaultProps: { label: 'Comenzar', href: '', background: '#18181b', color: '#ffffff', size: 15, radius: 10, width: 0, height: 44, font: '' },
    spec: (p) => {
      const href = safeUrl(p.href)
      return {
        tag: href ? 'a' : 'button',
        attrs: href ? { href } : { type: 'button' },
        className: 'inline-flex items-center justify-center font-semibold transition-opacity hover:opacity-90',
        style: { backgroundColor: safeColor(p.background) || '#18181b', color: safeColor(p.color) || '#ffffff', fontSize: px(p.size, 15), borderRadius: px(p.radius, 10), height: px(p.height, 44), padding: `0 ${Math.round(num(p.height, 44) * 0.5)}px`, ...sizeStyle(p), ...(safeFont(p.font) && { fontFamily: safeFont(p.font) }) },
        children: [str(p.label)],
      }
    },
  },
]
PRIMITIVES.push(...FREE_PRIMITIVES)

export const PRIMITIVES_BY_NAME = new Map(PRIMITIVES.map((p) => [p.name, p]))
export const isPrimitive = (type: string) => PRIMITIVES_BY_NAME.has(type)

export const PRIMITIVE_CATEGORY_LABELS: Record<PrimitiveCategory, string> = {
  layout: 'Layout',
  content: 'Contenido',
  advanced: 'Avanzado',
  free: 'Libre',
}

/** Crea un nodo Text en línea (para convertir defaults string → slot). */
export const inlineTextNode = (text: string) => ({
  type: 'Text',
  props: { ...PRIMITIVES_BY_NAME.get('Text')!.defaultProps, text, as: 'span', size: 'inherit', weight: 'normal', tone: 'default', align: 'left', maxWidth: 'none' },
})

/** PascalCase seguro para identificadores JS. */
export function pascalCase(s: string): string {
  const out = s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toUpperCase())
  return /^[A-Za-z_]/.test(out) ? out : `C${out}`
}
