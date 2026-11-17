/// <reference path="./vanta-env.d.ts" />
import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@reg/lib/utils'

/**
 * Helper compartido por los componentes `Vanta<Efecto>`: monta un efecto de Vanta.js
 * en un div con import dinámico del bundle + three, pasa `THREE` explícito y llama
 * `effect.destroy()` al desmontar o cuando cambian las opciones.
 *
 * topology y trunk no están: dependen de p5 (no instalado).
 */

/** Cargadores con string literal para que Vite pueda resolver y code-splittear cada bundle. */
const LOADERS = {
  birds: () => import('vanta/dist/vanta.birds.min'),
  cells: () => import('vanta/dist/vanta.cells.min'),
  clouds: () => import('vanta/dist/vanta.clouds.min'),
  clouds2: () => import('vanta/dist/vanta.clouds2.min'),
  dots: () => import('vanta/dist/vanta.dots.min'),
  fog: () => import('vanta/dist/vanta.fog.min'),
  globe: () => import('vanta/dist/vanta.globe.min'),
  halo: () => import('vanta/dist/vanta.halo.min'),
  net: () => import('vanta/dist/vanta.net.min'),
  rings: () => import('vanta/dist/vanta.rings.min'),
  ripple: () => import('vanta/dist/vanta.ripple.min'),
  waves: () => import('vanta/dist/vanta.waves.min'),
} as const

export type VantaEffectName = keyof typeof LOADERS
export const VANTA_EFFECTS = Object.keys(LOADERS) as VantaEffectName[]

export type VantaOptions = Record<string, string | number | boolean | undefined>

type VantaInstance = { destroy: () => void; resize?: () => void }
type VantaFactory = (opts: Record<string, unknown>) => VantaInstance

/** "#ff3f81" → 0xff3f81 (Vanta espera números). Acepta también "#f38". */
export function toVantaColor(color: string | number | undefined, fallback = 0x000000): number {
  if (typeof color === 'number') return color
  if (!color) return fallback
  let hex = color.trim().replace(/^#/, '')
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
  const n = Number.parseInt(hex.slice(0, 6), 16)
  return Number.isNaN(n) ? fallback : n
}

/** Los bundles UMD llegan con distintas formas según el interop de CJS del bundler. */
function pickFactory(mod: unknown, effect: VantaEffectName): VantaFactory | null {
  const seen = new Set<unknown>()
  let cur: unknown = mod
  while (cur && !seen.has(cur)) {
    if (typeof cur === 'function') return cur as VantaFactory
    seen.add(cur)
    cur = (cur as { default?: unknown }).default
  }
  // Fallback: todos los bundles se registran en window.VANTA.<EFECTO>
  const reg = (globalThis as { VANTA?: Record<string, unknown> }).VANTA
  const fromWindow = reg?.[effect.toUpperCase()]
  return typeof fromWindow === 'function' ? (fromWindow as VantaFactory) : null
}

let noiseUrl: string | null = null
/**
 * Textura de ruido para `clouds2` (upstream la carga de ./gallery/noise.png, que no viene
 * en el paquete npm). Se genera una vez en un canvas y se pasa como data URL.
 */
export function vantaNoiseTexture(size = 256): string {
  if (noiseUrl) return noiseUrl
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = Math.random() * 255
    img.data[i + 1] = Math.random() * 255
    img.data[i + 2] = Math.random() * 255
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  noiseUrl = canvas.toDataURL('image/png')
  return noiseUrl
}

/**
 * Vanta se escribió contra three r1xx: three moderno ya no trae `RGBFormat` (lo usa halo) ni las
 * clases `*BufferGeometry` (birds usa PlaneBufferGeometry). Se agregan como alias.
 */
function compatThree(THREE: Record<string, unknown>): Record<string, unknown> {
  const three: Record<string, unknown> = { ...THREE }
  if (three.RGBFormat === undefined) three.RGBFormat = three.RGBAFormat
  for (const k of Object.keys(THREE))
    if (k.endsWith('Geometry') && k !== 'BufferGeometry') {
      const legacy = k.replace(/Geometry$/, 'BufferGeometry')
      if (three[legacy] === undefined) three[legacy] = THREE[k]
    }
  return three
}

/**
 * Monta el efecto `effect` en el div del ref devuelto. Se recrea cuando cambian las opciones
 * (comparadas por valor), y se destruye al desmontar.
 */
export function useVanta<T extends HTMLElement = HTMLDivElement>(effect: VantaEffectName, options: VantaOptions = {}) {
  const ref = useRef<T>(null)
  const key = JSON.stringify(options)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let cancelled = false
    let instance: VantaInstance | null = null

    // dots y birds leen window.THREE al evaluar su bundle: three se carga, se adapta y se publica antes del efecto
    import('three')
      .then(async (THREE) => {
        const three = compatThree(THREE as unknown as Record<string, unknown>)
        const g = globalThis as { THREE?: unknown }
        if (!g.THREE) g.THREE = three
        return [await LOADERS[effect](), three] as const
      })
      .then(([mod, three]) => {
        if (cancelled || !ref.current) return
        const factory = pickFactory(mod, effect)
        if (!factory) throw new Error(`[vanta] no se encontró el efecto "${effect}"`)
        instance = factory({
          el,
          THREE: three,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          // clouds2 necesita una textura de ruido (upstream: ./gallery/noise.png, no viene en npm)
          ...(effect === 'clouds2' ? { texturePath: vantaNoiseTexture() } : {}),
          ...(JSON.parse(key) as VantaOptions),
        })
      })
      .catch((err: unknown) => {
        if (!cancelled) console.error(err)
      })

    return () => {
      cancelled = true
      try {
        instance?.destroy()
      } catch {
        /* el efecto ya estaba destruido */
      }
      instance = null
    }
  }, [effect, key])

  return ref
}

export type VantaBackgroundProps = {
  /** Efecto de Vanta a montar. */
  effect?: VantaEffectName
  /** Opciones crudas del efecto (colores como número o "#hex" ya convertido). */
  options?: VantaOptions
  /** Contenido encima del fondo. */
  children?: ReactNode
  className?: string
  contentClassName?: string
  style?: CSSProperties
}

/**
 * Contenedor genérico: el efecto vive en una capa absoluta propia (Vanta reordena los hijos
 * de su `el`, así que nunca se le pasa el contenedor del contenido).
 */
export function VantaBackground({ effect = 'net', options, children, className, contentClassName, style }: VantaBackgroundProps) {
  const ref = useVanta(effect, options)
  return createElement(
    'div',
    { className: cn('relative isolate h-full min-h-80 w-full overflow-hidden', className), style },
    createElement('div', { ref, 'aria-hidden': true, className: 'absolute inset-0 -z-10' }),
    createElement('div', { className: cn('relative z-10 h-full w-full', contentClassName) }, children),
  )
}
