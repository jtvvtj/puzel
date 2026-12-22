/**
 * Modelo del canvas libre: una mesa de trabajo (ancho del dispositivo) con elementos en posición absoluta.
 * Lo guardado no es confiable (IndexedDB, JSON importado): `sanitizeFree` lo reconstruye campo por campo.
 */
import { safeColor, safeUrl } from '@puzel/exporter/primitives'
import { idNuevo, propsNuevas } from '@puzel/exporter/registry-node'
import { t } from '@/lib/idioma'

export type FreeDevice = 'phone' | 'tablet' | 'desktop'
export const DEVICES: Record<FreeDevice, { label: string; width: number; height: number }> = {
  phone: { get label() { return t('pantalla-barrido.dispositivo.phone') }, width: 390, height: 844 },
  tablet: { get label() { return t('pantalla-barrido.dispositivo.tablet') }, width: 768, height: 1024 },
  desktop: { get label() { return t('pantalla-barrido.dispositivo.desktop') }, width: 1280, height: 800 },
}

export type ElType = 'text' | 'image' | 'shape' | 'button' | 'component'

export interface FreeEl {
  id: string
  type: ElType
  x: number
  y: number
  w: number
  h: number
  /** text: text,size,weight,color,align,font? · image: src,alt,radius,fit (+icono,iconoColor,iconoTrazo si es un ícono) · shape: fill,radius · button: label,href,background,color,size,radius · component: item (id del registry) + props */
  props: Record<string, unknown>
}

export interface FreeDoc {
  v: 1
  device: FreeDevice
  /** alto de la mesa (crece al agregar cosas abajo) */
  height: number
  background: string
  elements: FreeEl[]
}

export const emptyDoc = (device: FreeDevice = 'desktop'): FreeDoc => ({ v: 1, device, height: DEVICES[device].height, background: '#ffffff', elements: [] })

export const newId = (type: string) => `${type}-${Math.random().toString(36).slice(2, 9)}`

export const DEFAULTS: Record<Exclude<ElType, 'component'>, { w: number; h: number; props: Record<string, unknown> }> = {
  text: { w: 420, h: 64, props: { get text() { return t('pantalla-barrido.mesa.escribe') }, size: 40, weight: '700', color: '#18181b', align: 'left' } },
  image: { w: 480, h: 300, props: { src: '', alt: '', radius: 16, fit: 'cover' } },
  shape: { w: 220, h: 220, props: { fill: '#f97316', radius: 24 } },
  button: { w: 160, h: 48, props: { get label() { return t('pantalla-barrido.mesa.comenzar') }, href: '', background: '#18181b', color: '#ffffff', size: 15, radius: 12 } },
}

/** Presets de texto del panel «Agregar». */
export const TEXT_PRESETS = {
  title: { w: 560, h: 64, props: { get text() { return t('pantalla-barrido.mesa.titulo') }, size: 48, weight: '800', color: '#18181b', align: 'left' } },
  subtitle: { w: 520, h: 40, props: { get text() { return t('pantalla-barrido.mesa.subtitulo') }, size: 24, weight: '600', color: '#3f3f46', align: 'left' } },
  body: { w: 460, h: 80, props: { get text() { return t('pantalla-barrido.mesa.parrafo') }, size: 17, weight: '400', color: '#52525b', align: 'left' } },
} as const

/**
 * Las letras que se pueden poner en textos y botones (panel «Íconos y letras»): todas de uso libre (OFL), las mismas
 * de escritorio/letras.ts. El nombre es lo que se guarda; al dibujar y exportar se usa su familia con un respaldo.
 */
export const FUENTES: Record<string, string> = {
  Inter: '"Inter Variable", "Inter", system-ui, sans-serif',
  Nunito: '"Nunito Variable", "Nunito", system-ui, sans-serif',
  Montserrat: '"Montserrat Variable", "Montserrat", system-ui, sans-serif',
  'Space Grotesk': '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif',
  Lora: '"Lora Variable", "Lora", Georgia, serif',
  'Playfair Display': '"Playfair Display Variable", "Playfair Display", Georgia, serif',
  Caveat: '"Caveat Variable", "Caveat", cursive',
}
/** La familia CSS de una letra guardada ('' = la de siempre). */
export const fuenteCss = (nombre: unknown): string => (typeof nombre === 'string' && Object.hasOwn(FUENTES, nombre) ? FUENTES[nombre]! : '')
/** Grosor de la línea de un ícono de la mesa. */
export const TRAZOS = { fina: 1.25, normal: 2, gruesa: 2.75 } as const
export type Trazo = keyof typeof TRAZOS
const fuente = (v: unknown) => (fuenteCss(v) ? { font: v as string } : {})

const num = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d
}
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')
const oneOf = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d)

/** Saneo de las props según el tipo: solo los campos conocidos, con límites. */
export function cleanProps(type: ElType, p: Record<string, unknown>, isItem: (id: string) => boolean): Record<string, unknown> | null {
  switch (type) {
    case 'text':
      return { text: str(p.text, 5000), size: num(p.size, 24, 8, 200), weight: oneOf(String(p.weight), ['400', '500', '600', '700', '800'] as const, '400'), color: safeColor(p.color) || '#18181b', align: oneOf(p.align, ['left', 'center', 'right'] as const, 'left'), ...fuente(p.font) }
    case 'image':
      // data:image (subidas) o http(s); 6 MB como máximo por imagen
      return {
        src: str(p.src, 6_000_000) && safeUrl(p.src, 'src'), alt: str(p.alt, 300), radius: num(p.radius, 0, 0, 999), fit: oneOf(p.fit, ['cover', 'contain'] as const, 'cover'),
        // un ícono: su nombre (lucide), color y grosor, para volver a dibujarlo al cambiarlos
        ...(typeof p.icono === 'string' && /^[A-Z][A-Za-z0-9]{1,40}$/.test(p.icono) ? { icono: p.icono, iconoColor: safeColor(p.iconoColor) || '#18181b', iconoTrazo: oneOf(p.iconoTrazo, ['fina', 'normal', 'gruesa'] as const, 'normal') } : {}),
      }
    case 'shape':
      return { fill: safeColor(p.fill) || '#f97316', radius: num(p.radius, 0, 0, 999) }
    case 'button':
      return { label: str(p.label, 120), href: safeUrl(str(p.href, 500)), background: safeColor(p.background) || '#18181b', color: safeColor(p.color) || '#ffffff', size: num(p.size, 15, 8, 64), radius: num(p.radius, 12, 0, 999), ...fuente(p.font) }
    case 'component': {
      const item = idNuevo(str(p.item, 200)) // tgh-mobile/… de antes de llamarse Puzel
      if (!isItem(item)) return null
      const props: Record<string, unknown> = {}
      const raw = p.props && typeof p.props === 'object' ? propsNuevas(p.props as Record<string, unknown>) : {}
      for (const [k, v] of Object.entries(raw)) if (/^[a-zA-Z_][\w]*$/.test(k) && ['string', 'number', 'boolean'].includes(typeof v)) props[k] = typeof v === 'string' ? v.slice(0, 2000) : v
      return { item, props }
    }
  }
}

export function sanitizeFree(raw: unknown, isItem: (id: string) => boolean): FreeDoc | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const device = oneOf(r.device, ['phone', 'tablet', 'desktop'] as const, 'desktop')
  const elements: FreeEl[] = []
  for (const e of Array.isArray(r.elements) ? r.elements.slice(0, 400) : []) {
    if (!e || typeof e !== 'object') continue
    const x = e as Record<string, unknown>
    const type = oneOf(x.type, ['text', 'image', 'shape', 'button', 'component'] as const, 'text')
    const props = cleanProps(type, x.props && typeof x.props === 'object' ? (x.props as Record<string, unknown>) : {}, isItem)
    if (!props) continue
    elements.push({ id: str(x.id, 60) || newId(type), type, x: num(x.x, 0, -2000, 8000), y: num(x.y, 0, -2000, 40000), w: num(x.w, 100, 8, 8000), h: num(x.h, 40, 8, 40000), props })
  }
  return { v: 1, device, height: num(r.height, DEVICES[device].height, 200, 40000), background: safeColor(r.background) || '#ffffff', elements }
}

/** Alto necesario: lo más bajo de los elementos + un margen. */
export const contentBottom = (d: FreeDoc) => Math.max(DEVICES[d.device].height, ...d.elements.map((e) => e.y + e.h + 80))

/**
 * Al agregar con clic (sin punto de soltado), baja el elemento hasta que no tape a ninguno de los existentes:
 * así lo nuevo no queda encima de lo anterior y se puede seguir tomando con el mouse.
 */
export function freeSpot<T extends Pick<FreeEl, 'x' | 'y' | 'w' | 'h'>>(el: T, existing: readonly Pick<FreeEl, 'x' | 'y' | 'w' | 'h'>[], gap = 24): T {
  let y = el.y
  for (let i = 0; i <= existing.length; i++) {
    const hit = existing.filter((o) => el.x < o.x + o.w && el.x + el.w > o.x && y < o.y + o.h && y + el.h > o.y)
    if (!hit.length) break
    y = Math.max(...hit.map((o) => o.y + o.h)) + gap
  }
  return { ...el, y }
}
