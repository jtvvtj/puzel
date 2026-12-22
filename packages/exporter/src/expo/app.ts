/**
 * Data de Puck → `App.tsx` de Expo (React Native puro, sin react-native-web).
 * - Items del registry con `runtime: "react-native"` → `import { X } from "@/components/<lib>/<name>/<archivo>"`.
 * - Primitivas de layout/contenido → View / Text / Image / Pressable con `StyleSheet.create`.
 * - Items solo-web, Ícono (Iconify) y Custom JSX → se omiten con un comentario y un aviso.
 */
import { jsxAttr, jsxElement, jsxText } from '../jsx'
import { pascalCase, safeUrl } from '../primitives'
import { exclusionMessage, HEIGHT_PROP, INTERNAL_PROPS, isFillItem, migrarPuckData, resolveView, slotKeys, type ExclusionInfo } from '../registry-node'
import type { ManifestEntry, ManifestLike, PuckData, PuckNode } from '../types'

export type ExpoTheme = 'light' | 'dark'

export interface OmittedNode {
  type: string
  reason: 'web-only' | 'custom-jsx' | 'icon' | 'unknown' | 'restricted'
  title?: string
}

export interface ExpoAppSource {
  /** TSX sin formatear */
  code: string
  /** items del registry usados directamente (solo react-native) */
  items: { item: ManifestEntry; view: 'component' | 'demo' }[]
  omitted: OmittedNode[]
  warnings: string[]
}

/** Un item se puede exportar a Expo si su runtime es react-native. */
export const isNativeItem = (item: ManifestEntry) => item.runtime === 'react-native'

/** Paleta (tokens shadcn "neutral") para las primitivas en nativo. */
export const EXPO_COLORS = {
  light: {
    background: '#ffffff',
    foreground: '#0a0a0a',
    card: '#ffffff',
    muted: '#f5f5f5',
    mutedForeground: '#737373',
    primary: '#171717',
    primaryForeground: '#fafafa',
    secondary: '#f5f5f5',
    secondaryForeground: '#171717',
    destructive: '#e7000b',
    border: '#e5e5e5',
    dark: '#09090b',
    darkForeground: '#fafafa',
  },
  dark: {
    background: '#0a0a0a',
    foreground: '#fafafa',
    card: '#171717',
    muted: '#262626',
    mutedForeground: '#a1a1a1',
    primary: '#e5e5e5',
    primaryForeground: '#171717',
    secondary: '#262626',
    secondaryForeground: '#fafafa',
    destructive: '#ff6467',
    border: 'rgba(255,255,255,0.12)',
    dark: '#09090b',
    darkForeground: '#fafafa',
  },
} as const
type Palette = { [K in keyof (typeof EXPO_COLORS)['light']]: string }

/* ───────────────────────── escalas (px, valores de móvil) ───────────────────────── */

const str = (v: unknown, d = '') => (typeof v === 'string' ? v : v == null ? d : String(v))
const pick = <T>(map: Record<string, T>, v: unknown, d: string): T => (str(v) in map ? map[str(v)]! : map[d]!)

const GAP: Record<string, number> = { '0': 0, '1': 4, '2': 8, '3': 12, '4': 16, '6': 24, '8': 32, '10': 40, '12': 48, '16': 64 }
const ALIGN: Record<string, string> = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' }
const JUSTIFY: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
}
const PAD_Y: Record<string, number> = { none: 0, sm: 32, md: 48, lg: 64, xl: 96 }
const PAD_X: Record<string, number> = { none: 0, sm: 16, md: 16, lg: 24 }
const MAX_W: Record<string, number | null> = { sm: 576, md: 768, lg: 1024, xl: 1152, '2xl': 1280, full: null }
const SPACER: Record<string, number> = { xs: 8, sm: 16, md: 32, lg: 48, xl: 64, '2xl': 96 }
const HEADING_AUTO: Record<string, number> = { h1: 36, h2: 30, h3: 24, h4: 20 }
const HEADING_SIZE: Record<string, number> = { sm: 18, md: 20, lg: 24, xl: 30, '2xl': 36, '3xl': 36, '4xl': 48 }
const TEXT_SIZE: Record<string, number | null> = { inherit: null, xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24 }
const WEIGHT: Record<string, string | null> = { normal: null, medium: '500', semibold: '600', bold: '700', extrabold: '800' }
const TEXT_MAXW: Record<string, number | null> = { none: null, prose: 640, narrow: 448, wide: 672 }
const ASPECT: Record<string, number> = { auto: 16 / 9, square: 1, video: 16 / 9, portrait: 3 / 4, wide: 21 / 9 }
const ROUNDED: Record<string, number> = { none: 0, md: 6, lg: 8, xl: 12, '2xl': 16, full: 9999 }
const IMG_MAXW: Record<string, number | null> = { full: null, auto: null, sm: 320, md: 448 }
const BTN_SIZE: Record<string, { height: number; paddingHorizontal: number; fontSize: number }> = {
  sm: { height: 32, paddingHorizontal: 12, fontSize: 14 },
  md: { height: 40, paddingHorizontal: 16, fontSize: 14 },
  lg: { height: 44, paddingHorizontal: 24, fontSize: 16 },
}
const FILL_H: Record<string, number | 'screen' | null> = { auto: null, sm: 320, md: 480, lg: 640, screen: 'screen' }

type Style = Record<string, string | number>

const clean = (s: Record<string, string | number | null | undefined>): Style =>
  Object.fromEntries(Object.entries(s).filter(([, v]) => v !== null && v !== undefined && v !== '')) as Style

/* ───────────────────────── imports + estilos ───────────────────────── */

type ImportEntry = { def?: string; named: Map<string, string> }

class ImportSet {
  private mods = new Map<string, ImportEntry>()
  private used = new Set<string>(['App', 'React', 'styles', 'colors', 'height'])
  alloc(...candidates: string[]): string {
    for (const c of candidates) if (!this.used.has(c)) return this.used.add(c), c
    const base = candidates[candidates.length - 1]!
    for (let i = 2; ; i++) if (!this.used.has(`${base}${i}`)) return this.used.add(`${base}${i}`), `${base}${i}`
  }
  reserve(name: string) {
    this.used.add(name)
  }
  named(mod: string, imported: string, local: string) {
    const m: ImportEntry = this.mods.get(mod) ?? { named: new Map() }
    m.named.set(local, imported)
    this.mods.set(mod, m)
  }
  default(mod: string, local: string) {
    const m: ImportEntry = this.mods.get(mod) ?? { named: new Map() }
    m.def = local
    this.mods.set(mod, m)
  }
  render(): string {
    const entries = [...this.mods.entries()]
    const line = ([mod, { def, named }]: (typeof entries)[number]) => {
      const n = [...named.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([loc, imp]) => (loc === imp ? loc : `${imp} as ${loc}`))
      return `import ${[def, n.length ? `{ ${n.join(', ')} }` : null].filter(Boolean).join(', ')} from "${mod}"`
    }
    const ext = entries.filter(([m]) => !m.startsWith('@/') && !m.startsWith('.')).sort(([a], [b]) => a.localeCompare(b))
    const local = entries.filter(([m]) => m.startsWith('@/') || m.startsWith('.')).sort(([a], [b]) => a.localeCompare(b))
    return [ext.map(line).join('\n'), local.map(line).join('\n')].filter(Boolean).join('\n\n')
  }
}

class StyleSet {
  private byKey = new Map<string, string>()
  private list: [string, Style][] = []
  private counters = new Map<string, number>()
  /** Registra un estilo (deduplicado) y devuelve `styles.<nombre>`. */
  add(kind: string, style: Style): string {
    const key = JSON.stringify(style)
    let name = this.byKey.get(key)
    if (!name) {
      const n = (this.counters.get(kind) ?? 0) + 1
      this.counters.set(kind, n)
      name = `${kind}${n}`
      this.byKey.set(key, name)
      this.list.push([name, style])
    }
    return `styles.${name}`
  }
  render(): string {
    const body = this.list.map(([n, s]) => `  ${n}: ${styleLiteral(s)},`).join('\n')
    return `const styles = StyleSheet.create({\n${body}\n})\n`
  }
}

function styleLiteral(s: Style): string {
  const parts = Object.entries(s).map(([k, v]) => `${k}: ${typeof v === 'number' ? String(Number(v.toFixed(4))) : JSON.stringify(v)}`)
  return `{ ${parts.join(', ')} }`
}

const comment = (text: string) => `{/* ${text.replace(/\*\//g, '* /').replace(/[\r\n]+/g, ' ')} */}`

/* ───────────────────────── generador ───────────────────────── */

export function generateExpoAppSource(data: PuckData, manifest: ManifestLike, opts: { theme?: ExpoTheme; title?: string; exclude?: Map<string, ExclusionInfo> } = {}): ExpoAppSource {
  data = migrarPuckData(data)
  const theme: ExpoTheme = opts.theme ?? 'light'
  const C: Palette = EXPO_COLORS[theme]
  const itemsById = new Map(manifest.items.map((i) => [i.id, i]))
  const imports = new ImportSet()
  const styles = new StyleSet()
  const rn = new Set<string>(['ScrollView', 'StyleSheet'])
  const warnings: string[] = []
  const omitted: OmittedNode[] = []
  const usedItems = new Map<string, { item: ManifestEntry; view: 'component' | 'demo' }>()
  const compNames = new Map<string, string>()
  let usesHeight = false
  let usesLinking = false

  // los nombres de react-native quedan reservados para no chocar con items (p. ej. un "Text" del registry)
  const RN_NAMES = ['View', 'Text', 'Image', 'Pressable', 'ScrollView', 'StyleSheet', 'Linking', 'useWindowDimensions']
  const useRn = (name: string) => {
    rn.add(name)
    return name
  }
  for (const n of RN_NAMES) imports.reserve(n)
  imports.reserve('StatusBar')
  imports.reserve('SafeAreaProvider')
  imports.reserve('SafeAreaView')

  const omit = (node: PuckNode, reason: OmittedNode['reason'], text: string, title?: string) => {
    omitted.push({ type: node.type, reason, ...(title ? { title } : {}) })
    return comment(text)
  }

  const registryLocal = (item: ManifestEntry, view: 'component' | 'demo') => {
    const key = `${item.id}#${view}`
    const cached = compNames.get(key)
    if (cached) return cached
    const libP = pascalCase(item.library)
    const nameP = pascalCase(item.name)
    const stripExt = (f: string) => f.replace(/\.(tsx|ts|jsx|js)$/, '')
    const path = (f: string) => `@/components/${item.library}/${item.name}/${stripExt(f)}`
    let local: string
    if (view === 'demo') {
      local = imports.alloc(`${nameP}Demo`, `${libP}${nameP}Demo`)
      imports.default(path(item.demo!), local)
    } else {
      const exp = item.exportName === 'default' ? null : item.exportName
      local = imports.alloc(exp ?? nameP, `${libP}${exp ?? nameP}`)
      if (exp) imports.named(path(item.files[0]!), exp, local)
      else imports.default(path(item.files[0]!), local)
    }
    compNames.set(key, local)
    if (!usedItems.has(key)) usedItems.set(key, { item, view })
    return local
  }

  const nodesOf = (v: unknown): PuckNode[] =>
    Array.isArray(v) ? (v.filter((n) => n && typeof n === 'object' && typeof (n as PuckNode).type === 'string') as PuckNode[]) : []
  const emitNodes = (nodes: PuckNode[]): string[] => nodes.map(emitNode).filter((s) => s !== '')

  const view = (kind: string, style: Style, children: string[], extraStyle?: string) => {
    const ref = Object.keys(style).length ? styles.add(kind, style) : null
    const styleAttr = ref && extraStyle ? `style={[${ref}, ${extraStyle}]}` : ref ? `style={${ref}}` : extraStyle ? `style={${extraStyle}}` : null
    return jsxElement(useRn('View'), [styleAttr], children)
  }

  const textColor = (tone: unknown) =>
    ({ default: C.foreground, muted: C.mutedForeground, primary: C.primary, destructive: C.destructive, gradient: C.foreground })[str(tone, 'default')] ?? C.foreground

  const emitPrimitive = (node: PuckNode): string | null => {
    const p = node.props ?? {}
    switch (node.type) {
      case 'Section': {
        const bg = { none: null, muted: C.muted, card: C.card, primary: C.primary, dark: C.dark, gradient: C.muted }[str(p.background, 'none')] ?? null
        const minH = str(p.minHeight, 'auto')
        if (minH !== 'auto') usesHeight = true
        const style = clean({
          width: '100%',
          backgroundColor: bg,
          paddingVertical: pick(PAD_Y, p.paddingY, 'lg') || null,
          paddingHorizontal: pick(PAD_X, p.paddingX, 'md') || null,
        })
        const extra = minH === 'half' ? '{ minHeight: height * 0.5 }' : minH === 'screen' ? '{ minHeight: height }' : undefined
        return view('section', style, emitNodes(nodesOf(p.children)), extra)
      }
      case 'Container':
        return view(
          'container',
          clean({ width: '100%', alignSelf: 'center', maxWidth: pick(MAX_W, p.maxWidth, 'xl'), paddingHorizontal: pick(PAD_X, p.paddingX, 'none') || null }),
          emitNodes(nodesOf(p.children)),
        )
      case 'Stack': {
        const dir = str(p.direction, 'vertical') === 'horizontal' ? 'row' : 'column'
        return view(
          'stack',
          clean({
            flexDirection: dir,
            gap: pick(GAP, p.gap, '4') || null,
            alignItems: pick(ALIGN, p.align, 'stretch'),
            justifyContent: pick(JUSTIFY, p.justify, 'start'),
            flexWrap: p.wrap === true ? 'wrap' : null,
          }),
          emitNodes(nodesOf(p.items)),
        )
      }
      case 'Grid': {
        const cols = str(p.colsMobile, '1') === '2' ? 2 : 1
        const gap = pick(GAP, p.gap, '6')
        const children = emitNodes(nodesOf(p.items))
        if (cols === 1) return view('grid', clean({ flexDirection: 'column', gap: gap || null }), children)
        const cell = styles.add('cell', { flexBasis: '45%', flexGrow: 1 })
        return view(
          'grid',
          clean({ flexDirection: 'row', flexWrap: 'wrap', gap: gap || null }),
          children.map((c) => (c.startsWith('{/*') ? c : jsxElement(useRn('View'), [`style={${cell}}`], [c]))),
        )
      }
      case 'Columns': {
        // en móvil las columnas se apilan (igual que la versión web bajo 768 px)
        const three = str(p.layout, '1-1').split('-').length === 3
        const cols = (three ? ['col1', 'col2', 'col3'] : ['col1', 'col2']).map((k) => view('column', { gap: 16 }, emitNodes(nodesOf(p[k]))))
        return view('columns', clean({ flexDirection: 'column', gap: pick(GAP, p.gap, '8') || null }), cols)
      }
      case 'Spacer':
        return view('spacer', { height: pick(SPACER, p.size, 'md') }, [])
      case 'Heading': {
        const level = ['h1', 'h2', 'h3', 'h4'].includes(str(p.level)) ? str(p.level) : 'h2'
        const size = str(p.size, 'auto') === 'auto' ? HEADING_AUTO[level]! : pick(HEADING_SIZE, p.size, 'md')
        const style = clean({
          fontSize: size,
          lineHeight: Math.round(size * 1.15),
          fontWeight: pick(WEIGHT, p.weight, 'bold'),
          letterSpacing: -0.5,
          color: textColor(p.tone),
          textAlign: str(p.align, 'left') === 'left' ? null : pick({ center: 'center', right: 'right', left: 'left' }, p.align, 'left'),
        })
        return jsxElement(useRn('Text'), ['accessibilityRole="header"', `style={${styles.add('heading', style)}}`], [jsxText(str(p.text))])
      }
      case 'Text': {
        const size = pick(TEXT_SIZE, p.size, 'inherit')
        const style = clean({
          fontSize: size,
          lineHeight: size ? Math.round(size * 1.5) : null,
          fontWeight: pick(WEIGHT, p.weight, 'normal'),
          color: textColor(p.tone),
          textAlign: str(p.align, 'left') === 'left' ? null : pick({ center: 'center', right: 'right', left: 'left' }, p.align, 'left'),
          maxWidth: pick(TEXT_MAXW, p.maxWidth, 'none'),
        })
        return jsxElement(useRn('Text'), [`style={${styles.add('text', style)}}`], [jsxText(str(p.text))])
      }
      case 'Image': {
        const src = safeUrl(p.src, 'src') || 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80'
        const style = clean({
          width: '100%',
          maxWidth: pick(IMG_MAXW, p.width, 'full'),
          aspectRatio: pick(ASPECT, p.aspect, 'auto'),
          borderRadius: pick(ROUNDED, p.rounded, 'none') || null,
        })
        return jsxElement(
          useRn('Image'),
          [`source={{ uri: ${JSON.stringify(src)} }}`, jsxAttr('accessibilityLabel', str(p.alt)), `resizeMode="${str(p.fit) === 'contain' ? 'contain' : 'cover'}"`, `style={${styles.add('image', style)}}`],
          [],
        )
      }
      case 'Button': {
        const variant = str(p.variant, 'default')
        const size = pick(BTN_SIZE, p.size, 'md')
        const bg = { default: C.primary, secondary: C.secondary, outline: C.background, ghost: null, link: null, destructive: C.destructive }[variant] ?? C.primary
        const fg = { default: C.primaryForeground, secondary: C.secondaryForeground, outline: C.foreground, ghost: C.foreground, link: C.primary, destructive: '#ffffff' }[variant] ?? C.primaryForeground
        const box = clean({
          height: size.height,
          paddingHorizontal: size.paddingHorizontal,
          borderRadius: 6,
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: p.fullWidth === true ? 'stretch' : 'flex-start',
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1 : null,
          borderColor: variant === 'outline' ? C.border : null,
        })
        const label = clean({ color: fg, fontSize: size.fontSize, fontWeight: '500', textDecorationLine: variant === 'link' ? 'underline' : null })
        const href = str(p.href)
        const attrs = ['accessibilityRole="button"', `style={${styles.add('button', box)}}`]
        if (/^(https?:|mailto:|tel:)/i.test(href)) {
          usesLinking = true
          attrs.push(`onPress={() => ${useRn('Linking')}.openURL(${JSON.stringify(href)})}`)
        } else if (href) warnings.push(`Botón "${str(p.label)}": el enlace interno "${href}" no tiene equivalente en una sola pantalla de Expo; se exportó sin acción.`)
        if (str(p.icon)) warnings.push(`Botón "${str(p.label)}": el ícono de Iconify (${str(p.icon)}) no se exporta a React Native.`)
        return jsxElement(useRn('Pressable'), attrs, [jsxElement(useRn('Text'), [`style={${styles.add('buttonLabel', label)}}`], [jsxText(str(p.label))])])
      }
      case 'Icon':
        warnings.push(`Ícono "${str(p.icon)}": Iconify es solo web; se omitió (usa @expo/vector-icons si lo necesitas).`)
        return omit(node, 'icon', `Ícono omitido (Iconify es solo web): ${str(p.icon)}`)
      case 'CustomJSX': {
        const name = str(p.componentName, 'BloquePersonalizado')
        warnings.push(`El bloque de JSX personalizado "${name}" es HTML + Tailwind (web) y se omitió del proyecto Expo.`)
        return omit(node, 'custom-jsx', `JSX personalizado omitido (solo web): ${name}`)
      }
      default:
        return null
    }
  }

  const emitRegistryElement = (item: ManifestEntry, local: string, props: Record<string, unknown>): string => {
    const slots = new Set(slotKeys(item))
    const keys = [...new Set([...Object.keys(item.props), ...Object.keys(props)])]
    const attrs: (string | null)[] = []
    let children: string[] = []
    for (const k of keys) {
      if (INTERNAL_PROPS.has(k) || !(k in props)) continue
      const v = props[k]
      if (slots.has(k)) {
        const inner = emitNodes(nodesOf(v)).filter((s) => !s.startsWith('{/*'))
        if (k === 'children') children = inner
        else if (inner.length === 1) attrs.push(`${k}={${inner[0]}}`)
        else if (inner.length) attrs.push(`${k}={<>${inner.join('\n')}</>}`)
        continue
      }
      if (k === 'children') {
        if (typeof v === 'string') children = [jsxText(v)]
        continue
      }
      attrs.push(jsxAttr(k, v))
    }
    return jsxElement(local, attrs, children)
  }

  const emitNode = (node: PuckNode): string => {
    const prim = emitPrimitive(node)
    if (prim !== null) return prim
    const item = itemsById.get(node.type)
    if (!item) {
      warnings.push(`Componente desconocido "${node.type}": se omitió del código exportado.`)
      return omit(node, 'unknown', `Componente no disponible: ${node.type}`)
    }
    const ex = opts.exclude?.get(item.id)
    if (ex) {
      warnings.push(exclusionMessage(item.id, ex))
      return omit(node, 'restricted', `Componente omitido (licencia restringida): ${item.id}`, item.title)
    }
    if (!isNativeItem(item)) {
      warnings.push(`${item.id} es solo web (runtime ${item.runtime}); se omitió del proyecto Expo.`)
      return omit(node, 'web-only', `Omitido: ${item.id} es un componente solo web (${item.runtime})`, item.title)
    }
    if (item.status === 'broken') warnings.push(`${item.id} está marcado como "broken" en el registry; revisa que compile.`)
    const props = node.props ?? {}
    const v = resolveView(item, props)
    const local = registryLocal(item, v)
    const out = v === 'demo' ? `<${local} />` : emitRegistryElement(item, local, props)
    if (!isFillItem(item)) return out
    const raw = str(props[HEIGHT_PROP], 'md')
    const h = raw in FILL_H ? FILL_H[raw]! : 480
    if (h === null) return out
    if (h === 'screen') {
      usesHeight = true
      return view('fill', { width: '100%', overflow: 'hidden', position: 'relative' }, [out], '{ height }')
    }
    return view('fill', { width: '100%', height: h, overflow: 'hidden', position: 'relative' }, [out])
  }

  if (data.zones && Object.keys(data.zones).length) warnings.push('El proyecto usa zonas legacy (DropZone); solo se exporta el contenido principal y los slots.')
  const body = emitNodes(nodesOf(data.content))
  if (!body.some((b) => !b.startsWith('{/*'))) {
    body.push(
      jsxElement(useRn('Text'), [`style={${styles.add('text', { fontSize: 16, lineHeight: 24, color: C.mutedForeground })}}`], [
        jsxText('No hay componentes móviles en este proyecto todavía. Agrega componentes React Native desde el canvas.'),
      ]),
    )
  }
  if (usesHeight) useRn('useWindowDimensions')
  if (usesLinking) useRn('Linking')

  imports.named('expo-status-bar', 'StatusBar', 'StatusBar')
  imports.named('react-native-safe-area-context', 'SafeAreaProvider', 'SafeAreaProvider')
  imports.named('react-native-safe-area-context', 'SafeAreaView', 'SafeAreaView')
  for (const n of rn) imports.named('react-native', n, n)

  const safe = styles.add('safeArea', { flex: 1, backgroundColor: C.background })
  const content = styles.add('content', { flexGrow: 1, gap: 16, paddingBottom: 32 })
  const tree = jsxElement(
    'SafeAreaProvider',
    [],
    [
      jsxElement(
        'SafeAreaView',
        [`style={${safe}}`],
        [jsxElement('ScrollView', [`contentContainerStyle={${content}}`, 'contentInsetAdjustmentBehavior="automatic"'], body), `<StatusBar style="${theme === 'dark' ? 'light' : 'dark'}" />`],
      ),
    ],
  )
  const title = (opts.title ?? '').replace(/\*\//g, '')
  const code = [
    imports.render(),
    '',
    title ? `/** ${title} — pantalla generada con el Canvas de Puzel (Expo / React Native). */` : '/** Pantalla generada con el Canvas de Puzel (Expo / React Native). */',
    'export default function App() {',
    usesHeight ? '  const { height } = useWindowDimensions()' : '',
    `  return (\n${tree}\n  )`,
    '}',
    '',
    styles.render(),
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n')
  return { code, items: [...usedItems.values()], omitted, warnings }
}
