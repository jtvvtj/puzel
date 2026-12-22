/**
 * Importer de Aceternity UI (solo componentes GRATUITOS).
 *
 *   tsx scripts/importers/aceternity.ts [--force] [--only a,b,c]
 *
 * Fuente: https://ui.aceternity.com/registry.json (índice) + /registry/<name>.json (item)
 *         + /registry/<name>-demo.json (demo). Los items Pro responden 401 → se excluyen.
 *
 * Normalización:
 *  - @/lib/utils | @/utils/cn → @reg/lib/utils;  @/components/ui/<x> → @reg/aceternity/<x>/<x>
 *  - @/hooks/<x> → archivo local ./<x> (el item queda autocontenido)
 *  - @tabler/icons-react (no instalado) → ./icons.tsx generado con equivalentes de lucide-react + SVG de marcas
 *  - @radix-ui/react-<x> → paquete unificado `radix-ui`
 *  - next/image → <img> (shim local que descarta props de Next) · next/link → <a>
 *  - qss → URLSearchParams · simplex-noise / react-dropzone / react-icons → shims locales (SHIMS)
 *  - si tras reescribir queda un paquete npm no instalado → el componente se salta (o solo la demo)
 *  - OVERRIDES: props/defaultProps/preview/demo a mano para los más visuales
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { detectExportName, detectProps, fetchJson, registryCssToTailwind } from './shadcn-registry'

const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LIB = 'aceternity'
const OUT = join(REG_ROOT, 'items', LIB)
const BASE = 'https://ui.aceternity.com/registry'
const args = process.argv.slice(2)
const FORCE = args.includes('--force')
const ONLY = (() => {
  const i = args.indexOf('--only')
  return i >= 0 ? new Set(args[i + 1]!.split(',')) : null
})()

const LICENSE = {
  license: 'Aceternity UI License',
  licenseKind: 'restricted' as const,
  author: 'Manu Arora',
  attribution: 'Aceternity UI (Manu Arora) — uso permitido en proyectos, prohibido redistribuir los archivos fuente',
}

type RegFile = { path: string; content?: string; type?: string }
type RegItem = {
  name: string
  title?: string
  description?: string
  type?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RegFile[]
  cssVars?: { theme?: Record<string, string> }
  css?: Record<string, unknown>
}

const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8'))
const INSTALLED = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
const pkgName = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)

// ---------------------------------------------------------------------------------------------
// Íconos Tabler → lucide-react (lucide 1.x ya no trae marcas: esas van como SVG inline)
const TABLER_TO_LUCIDE: Record<string, string> = {
  IconAdjustmentsBolt: 'SlidersHorizontal',
  IconAppWindow: 'AppWindow',
  IconArrowLeft: 'ArrowLeft',
  IconArrowNarrowLeft: 'MoveLeft',
  IconArrowNarrowRight: 'MoveRight',
  IconArrowRight: 'ArrowRight',
  IconArrowWaveRightUp: 'ArrowUpRight',
  IconBoxAlignRightFilled: 'PanelRight',
  IconBoxAlignTopLeft: 'LayoutPanelTop',
  IconBrightnessDown: 'SunDim',
  IconBrightnessUp: 'Sun',
  IconCheck: 'Check',
  IconChevronUp: 'ChevronUp',
  IconClipboard: 'Clipboard',
  IconClipboardCopy: 'ClipboardCopy',
  IconCloud: 'Cloud',
  IconCommand: 'Command',
  IconCopy: 'Copy',
  IconCurrencyDollar: 'DollarSign',
  IconDotsVertical: 'EllipsisVertical',
  IconEaseInOut: 'Spline',
  IconExchange: 'ArrowLeftRight',
  IconFileBroken: 'FileX',
  IconHeart: 'Heart',
  IconHelp: 'CircleQuestionMark',
  IconHome: 'House',
  IconLayoutNavbarCollapse: 'PanelTopClose',
  IconMenu2: 'Menu',
  IconMessage: 'MessageSquare',
  IconMicrophone: 'Mic',
  IconMoon: 'Moon',
  IconNewSection: 'SquarePlus',
  IconPlayerSkipForward: 'SkipForward',
  IconPlayerTrackNext: 'FastForward',
  IconPlayerTrackPrev: 'Rewind',
  IconRouteAltLeft: 'Route',
  IconSearch: 'Search',
  IconSettings: 'Settings',
  IconSignature: 'Signature',
  IconSquareRoundedX: 'SquareX',
  IconTable: 'Table',
  IconTableColumn: 'Columns3',
  IconTerminal2: 'SquareTerminal',
  IconUpload: 'Upload',
  IconUser: 'User',
  IconUserBolt: 'UserCog',
  IconVolume: 'Volume2',
  IconVolume2: 'Volume1',
  IconVolume3: 'VolumeX',
  IconWorld: 'Globe',
  IconX: 'X',
}
/** SVG (viewBox 24) para marcas y carets rellenos. */
const TABLER_SVG: Record<string, { fill?: boolean; d: string }> = {
  IconBrandGithub: {
    d: 'M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5',
  },
  IconBrandX: { d: 'M4 4l11.733 16h4.267l-11.733 -16z M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772' },
  IconBrandTabler: { d: 'M8 9l3 3l-3 3 M13 15l3 0 M4 4m0 4a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4z' },
  IconBrandYoutubeFilled: {
    fill: true,
    d: 'M18 3a5 5 0 0 1 5 5v8a5 5 0 0 1 -5 5h-12a5 5 0 0 1 -5 -5v-8a5 5 0 0 1 5 -5zm-9 6v6a1 1 0 0 0 1.514 .857l5 -3a1 1 0 0 0 0 -1.714l-5 -3a1 1 0 0 0 -1.514 .857z',
  },
  IconCaretDownFilled: { fill: true, d: 'M18 9c.852 0 1.297 .986 .783 1.623l-.076 .084l-6 6a1 1 0 0 1 -1.32 .083l-.094 -.083l-6 -6l-.083 -.094l-.054 -.077l-.054 -.096l-.017 -.036l-.027 -.067l-.032 -.108l-.01 -.053l-.01 -.06l-.004 -.057v-.118l.005 -.058l.009 -.06l.01 -.052l.032 -.108l.027 -.067l.07 -.132l.065 -.09l.073 -.081l.094 -.083l.077 -.054l.096 -.054l.036 -.017l.067 -.027l.108 -.032l.053 -.01l.06 -.01l.057 -.004l12.059 -.002z' },
  IconCaretUpFilled: { fill: true, d: 'M11.293 7.293a1 1 0 0 1 1.32 -.083l.094 .083l6 6l.083 .094l.054 .077l.054 .096l.017 .036l.027 .067l.032 .108l.01 .053l.01 .06l.004 .057l.002 .059l-.002 .059l-.005 .058l-.009 .06l-.01 .052l-.032 .108l-.027 .067l-.07 .132l-.065 .09l-.073 .081l-.094 .083l-.077 .054l-.096 .054l-.036 .017l-.067 .027l-.108 .032l-.053 .01l-.06 .01l-.057 .004l-.059 .002h-12c-.852 0 -1.297 -.986 -.783 -1.623l.076 -.084l6 -6z' },
  IconCaretLeftFilled: { fill: true, d: 'M13.883 5.007l.058 -.005h.118l.058 .005l.06 .009l.052 .01l.108 .032l.067 .027l.132 .07l.09 .065l.081 .073l.083 .094l.054 .077l.054 .096l.017 .036l.027 .067l.032 .108l.01 .053l.01 .06l.004 .057l.002 .059v12c0 .852 -.986 1.297 -1.623 .783l-.084 -.076l-6 -6a1 1 0 0 1 -.083 -1.32l.083 -.094l6 -6l.094 -.083l.077 -.054l.096 -.054l.036 -.017l.067 -.027l.108 -.032l.053 -.01l.06 -.01z' },
  IconCaretRightFilled: { fill: true, d: 'M9 6c0 -.852 .986 -1.297 1.623 -.783l.084 .076l6 6a1 1 0 0 1 .083 1.32l-.083 .094l-6 6l-.094 .083l-.077 .054l-.096 .054l-.036 .017l-.067 .027l-.108 .032l-.053 .01l-.06 .01l-.057 .004l-.059 .002l-.059 -.002l-.058 -.005l-.06 -.009l-.052 -.01l-.108 -.032l-.067 -.027l-.132 -.07l-.09 -.065l-.081 -.073l-.083 -.094l-.054 -.077l-.054 -.096l-.017 -.036l-.027 -.067l-.032 -.108l-.01 -.053l-.01 -.06l-.004 -.057l-.002 -12.059z' },
}

function iconsModule(names: string[]): string {
  const lucide = [...new Set(names.filter((n) => TABLER_TO_LUCIDE[n]).map((n) => TABLER_TO_LUCIDE[n]!))].sort()
  const lines = [
    '/**',
    ' * Equivalentes locales de los íconos de @tabler/icons-react que usa este componente',
    ' * (generado por scripts/importers/aceternity.ts: lucide-react + SVG de marcas).',
    ' */',
    "import type { SVGProps } from 'react'",
    lucide.length ? `import { ${lucide.map((l) => `${l} as Lucide${l}`).join(', ')} } from 'lucide-react'` : '',
    '',
    'export type IconProps = Omit<SVGProps<SVGSVGElement>, "stroke"> & { size?: number | string; stroke?: number | string; color?: string }',
    '',
  ]
  for (const n of [...new Set(names)].sort()) {
    if (TABLER_TO_LUCIDE[n]) {
      lines.push(
        `export const ${n} = ({ stroke = 2, ...props }: IconProps) => <Lucide${TABLER_TO_LUCIDE[n]} strokeWidth={stroke} {...(props as object)} />`,
      )
    } else if (TABLER_SVG[n]) {
      const s = TABLER_SVG[n]
      lines.push(
        `export const ${n} = ({ size = 24, stroke = 2, color = 'currentColor', ...props }: IconProps) => (`,
        `  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill=${s.fill ? '{color}' : '"none"'} stroke=${s.fill ? '"none"' : '{color}'} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" {...props}>`,
        `    <path d="${s.d}" />`,
        '  </svg>',
        ')',
      )
    } else throw new Error(`ícono Tabler sin equivalente: ${n}`)
  }
  return lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n') + '\n'
}

// ---------------------------------------------------------------------------------------------
const NEXT_IMAGE_SHIM = `
/** Sustituto de next/image: <img> nativo (descarta props exclusivas de Next). */
type ImageProps = Omit<__ImgProps<'img'>, 'src'> & { src: string; fill?: boolean; priority?: boolean; quality?: number; placeholder?: string; blurDataURL?: string; unoptimized?: boolean; loader?: unknown }
const Image = ({ fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...props }: ImageProps) => (
  <img {...props} loading={priority ? 'eager' : props.loading} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style} />
)
`


/** Reemplazos locales de paquetes npm no instalados (pequeños, sin dependencias). */
const SHIMS: Record<string, { file: string; content: string }> = {
  'simplex-noise': {
    file: 'simplex-noise.ts',
    content: `/**
 * createNoise3D compatible con el paquete simplex-noise (algoritmo de ruido simplex de Ken Perlin,
 * implementación de dominio público de Stefan Gustavson). Generado por el importer de Puzel.
 */
const F3 = 1 / 3
const G3 = 1 / 6
const GRAD3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1])

export type NoiseFunction3D = (x: number, y: number, z: number) => number

export function createNoise3D(random: () => number = Math.random): NoiseFunction3D {
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i++) p[i] = i
  for (let i = 255; i > 0; i--) {
    const r = Math.floor(random() * (i + 1))
    const t = p[i]!
    p[i] = p[r]!
    p[r] = t
  }
  const perm = new Uint8Array(512)
  const permMod12 = new Uint8Array(512)
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255]!
    permMod12[i] = perm[i]! % 12
  }
  return (x, y, z) => {
    let n0 = 0, n1 = 0, n2 = 0, n3 = 0
    const s = (x + y + z) * F3
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s)
    const t = (i + j + k) * G3
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t)
    let i1, j1, k1, i2, j2, k2
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1 }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1 }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1 }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1 }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3
    const ii = i & 255, jj = j & 255, kk = k & 255
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0
    if (t0 >= 0) {
      const g = permMod12[ii + perm[jj + perm[kk]!]!]! * 3
      t0 *= t0
      n0 = t0 * t0 * (GRAD3[g]! * x0 + GRAD3[g + 1]! * y0 + GRAD3[g + 2]! * z0)
    }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1
    if (t1 >= 0) {
      const g = permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]!]!]! * 3
      t1 *= t1
      n1 = t1 * t1 * (GRAD3[g]! * x1 + GRAD3[g + 1]! * y1 + GRAD3[g + 2]! * z1)
    }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2
    if (t2 >= 0) {
      const g = permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]!]!]! * 3
      t2 *= t2
      n2 = t2 * t2 * (GRAD3[g]! * x2 + GRAD3[g + 1]! * y2 + GRAD3[g + 2]! * z2)
    }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3
    if (t3 >= 0) {
      const g = permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]!]!]! * 3
      t3 *= t3
      n3 = t3 * t3 * (GRAD3[g]! * x3 + GRAD3[g + 1]! * y3 + GRAD3[g + 2]! * z3)
    }
    return 32 * (n0 + n1 + n2 + n3)
  }
}
`,
  },
  'react-dropzone': {
    file: 'use-dropzone.ts',
    content: `/**
 * Subconjunto mínimo de useDropzone (react-dropzone) que usa FileUpload: arrastrar y soltar,
 * isDragActive y multiple. Generado por el importer de Puzel.
 */
import { useCallback, useRef, useState, type DragEvent } from 'react'

type Options = {
  multiple?: boolean
  noClick?: boolean
  onDrop?: (accepted: File[]) => void
  onDropRejected?: (rejections: { file: File; errors: { code: string; message: string }[] }[]) => void
}

export function useDropzone({ multiple = true, onDrop, onDropRejected }: Options = {}) {
  const [isDragActive, setActive] = useState(false)
  const depth = useRef(0)
  const stop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }
  const getRootProps = useCallback(
    () => ({
      onDragEnter: (e: DragEvent) => {
        stop(e)
        depth.current++
        setActive(true)
      },
      onDragOver: (e: DragEvent) => stop(e),
      onDragLeave: (e: DragEvent) => {
        stop(e)
        if (--depth.current <= 0) setActive(false)
      },
      onDrop: (e: DragEvent) => {
        stop(e)
        depth.current = 0
        setActive(false)
        const files = Array.from(e.dataTransfer?.files ?? [])
        if (!multiple && files.length > 1) {
          onDropRejected?.(files.map((file) => ({ file, errors: [{ code: 'too-many-files', message: 'Too many files' }] })))
          return
        }
        onDrop?.(files)
      },
    }),
    [multiple, onDrop, onDropRejected],
  )
  return { getRootProps, isDragActive }
}
`,
  },
  'react-icons/go': {
    file: 'react-icons.tsx',
    content: `/** Equivalentes lucide-react de los íconos de react-icons usados (generado por el importer de Puzel). */
import { Bot } from 'lucide-react'
import type { ComponentProps } from 'react'

export const GoCopilot = (props: ComponentProps<typeof Bot>) => <Bot {...props} />
`,
  },
}

type Ctx = { localHooks: Set<string>; tabler: Set<string>; missing: Set<string>; aceNames: Set<string>; unresolved: Set<string>; shims: Set<string> }

function rewrite(code: string, ctx: Ctx): string {
  let out = code
  let needsImage = false
  // next/image (con o sin ImageProps)
  out = out.replace(/import\s+Image(\s*,\s*\{[^}]*\})?\s+from\s+['"]next\/image['"];?\n/g, () => {
    needsImage = true
    return ''
  })
  // next/link → <a>
  if (/from\s+['"]next\/link['"]/.test(out)) {
    out = out.replace(/import\s+Link\s+from\s+['"]next\/link['"];?\n/g, '')
    out = out.replace(/<Link(\s|>)/g, '<a$1').replace(/<\/Link>/g, '</a>')
  }
  // qss → URLSearchParams
  out = out.replace(/import\s*\{\s*encode\s*\}\s*from\s*['"]qss['"];?\n/, () =>
    "const encode = (o: Record<string, unknown>) => new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)])).toString();\n",
  )
  // radix por paquete → radix-ui
  out = out.replace(/import\s+\*\s+as\s+(\w+)\s+from\s+['"]@radix-ui\/react-([a-z-]+)['"]/g, (_m, alias: string, p: string) => {
    const comp = p.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')
    return `import { ${comp} as ${alias} } from "radix-ui"`
  })
  // tabler → ./icons
  out = out.replace(/import\s*\{([^}]*)\}\s*from\s*['"]@tabler\/icons-react['"]/g, (_m, names: string) => {
    for (const n of names.split(',').map((s) => s.trim()).filter(Boolean)) ctx.tabler.add(n.replace(/^type\s+/, ''))
    return `import {${names}} from "./icons"`
  })
  // aliases @/
  out = out.replace(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g, (m, pre: string, q: string, spec: string) => {
    let s = spec
    if (SHIMS[spec]) {
      ctx.shims.add(spec)
      s = './' + SHIMS[spec].file.replace(/\.\w+$/, '')
    } else if (spec === '@/lib/utils' || spec === '@/utils/cn' || spec === 'cn') s = '@reg/lib/utils'
    else if (spec.startsWith('@/components/ui/')) {
      const n = basename(spec)
      if (!ctx.aceNames.has(n)) ctx.unresolved.add(spec)
      s = `@reg/${LIB}/${n}/${n}`
    } else if (spec.startsWith('@/hooks/')) {
      ctx.localHooks.add(basename(spec))
      s = `./${basename(spec)}`
    } else if (spec.startsWith('@/')) ctx.unresolved.add(spec)
    else if (!spec.startsWith('.') && !spec.startsWith('@reg/')) {
      const p = pkgName(spec)
      if (!INSTALLED.has(p) && p !== 'react' && p !== 'react-dom') ctx.missing.add(p)
    }
    return `${pre}${q}${s}${q}`
  })
  if (needsImage) {
    // inserta el shim tras el último import
    const lines = out.split('\n')
    let last = -1
    let inImport = false
    lines.forEach((l, i) => {
      if (/^import\s/.test(l)) inImport = true
      if (inImport && /from\s+['"][^'"]+['"];?\s*$|^import\s+['"][^'"]+['"];?\s*$/.test(l)) {
        last = i
        inImport = false
      }
    })
    lines.splice(last + 1, 0, NEXT_IMAGE_SHIM)
    out = lines.join('\n')
    out = `import type { ComponentProps as __ImgProps } from "react";\n` + out
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// Categorías (nombre → enum CATEGORIES)
const CAT: Record<string, Category[]> = {
  '3d-card': ['card', '3d'], '3d-globe': ['3d', 'background'], '3d-marquee': ['3d', 'media'], '3d-pin': ['card', '3d'],
  'animated-modal': ['dialog'], 'animated-testimonials': ['testimonial', 'carousel'], 'animated-tooltip': ['avatar', 'effect'],
  'apple-cards-carousel': ['carousel', 'card'], 'ascii-art': ['effect', 'media'], 'aurora-background': ['background', 'hero'],
  'bento-grid': ['layout', 'feature'], 'canvas-reveal-effect': ['effect', 'background'], 'canvas-text': ['text-animation'],
  'card-hover-effect': ['card', 'feature'], 'card-spotlight': ['card', 'effect'], 'card-stack': ['card', 'testimonial'],
  'cards-demo-1': ['card'], 'cards-demo-2': ['card'], 'cards-demo-3': ['card'], carousel: ['carousel', 'media'],
  'chromatic-image': ['media', 'effect'], 'cloud-shader': ['background', 'effect'], 'code-block': ['media'],
  'colourful-text': ['text-animation'], 'comet-card': ['card', '3d'], compare: ['media'],
  'container-scroll-animation': ['scroll', 'hero'], 'container-text-flip': ['text-animation'], cover: ['text-animation', 'effect'],
  'direction-aware-hover': ['card', 'media'], 'dither-shader': ['background', 'effect'], 'dotted-glow-background': ['background'],
  'draggable-card': ['card', 'media'], 'encrypted-text': ['text-animation'], 'evervault-card': ['card', 'effect'],
  'features-section-demo-1': ['feature'], 'features-section-demo-2': ['feature'], 'features-section-demo-3': ['feature', 'layout'],
  'file-upload': ['input', 'form'], 'flip-words': ['text-animation'], 'floating-dock': ['navigation', 'menu'],
  'floating-navbar': ['navigation'], 'focus-cards': ['card', 'media'], 'following-pointer': ['cursor', 'card'],
  'glare-card': ['card', 'effect'], globe: ['3d'], 'glowing-effect': ['effect', 'card'], 'glowing-stars': ['card', 'background'],
  'gooey-input': ['input'], 'google-gemini-effect': ['scroll', 'effect'], grid: ['background'], 'hero-highlight': ['hero', 'text-animation'],
  'hero-parallax': ['hero', 'scroll'], 'hover-border-gradient': ['button'], 'image-generation-loader': ['loader', 'media'],
  'images-badge': ['badge', 'media'], 'images-slider': ['carousel', 'hero'], 'infinite-moving-cards': ['testimonial', 'carousel'],
  input: ['input', 'form'], keyboard: ['misc', '3d'], label: ['form'], lamp: ['hero', 'background'], 'layout-grid': ['layout', 'media'],
  'layout-text-flip': ['text-animation'], lens: ['media', 'effect'], 'link-preview': ['effect'], 'liquid-glass': ['effect', 'card'],
  loader: ['loader'], 'macbook-scroll': ['scroll', 'hero'], 'magnetic-button': ['button'], meteors: ['background', 'card'],
  'moving-border': ['button', 'effect'], 'moving-line': ['effect'], 'multi-step-loader': ['loader'], 'navbar-menu': ['navigation', 'menu'],
  'noise-background': ['background'], notch: ['navigation', 'mobile-screen'], 'parallax-hero-images': ['hero', 'media'],
  'parallax-scroll': ['scroll', 'media'], 'parallax-scroll-2': ['scroll', 'media'], 'pixelated-canvas': ['media', 'effect'],
  'placeholders-and-vanish-input': ['input'], 'pointer-highlight': ['text-animation'], 'resizable-navbar': ['navigation'],
  scales: ['misc'], 'shooting-stars': ['background'], sidebar: ['navigation', 'layout'], sparkles: ['background', 'effect'],
  spotlight: ['background', 'hero'], 'spotlight-new': ['background', 'hero'], 'squiggly-text': ['text-animation'],
  'stars-background': ['background'], 'stateful-button': ['button'], 'sticky-banner': ['feedback', 'navigation'],
  'sticky-scroll-reveal': ['scroll', 'feature'], 'svg-mask-effect': ['effect', 'hero'], tabs: ['tabs'],
  'tailwindcss-buttons': ['button'], terminal: ['media'], 'text-flipping-board': ['text-animation'],
  'text-generate-effect': ['text-animation'], 'text-hover-effect': ['text-animation'], 'text-reveal-card': ['card', 'text-animation'],
  timeline: ['list', 'scroll'], 'tooltip-card': ['effect'], 'tracing-beam': ['scroll'], 'typewriter-effect': ['text-animation'],
  vortex: ['background', 'hero'], 'wavy-background': ['background', 'hero'], 'webcam-pixel-grid': ['media', 'effect'],
  'wobble-card': ['card'], 'world-map': ['media'], 'background-beams': ['background'], 'background-beams-with-collision': ['background'],
  'background-boxes': ['background'], 'background-cubes-grid': ['background', '3d'], 'background-gradient': ['card', 'effect'],
  'background-gradient-animation': ['background', 'hero'], 'background-lines': ['background', 'hero'], 'background-ripple-effect': ['background'],
}
const FILL = new Set([
  '3d-globe', 'aurora-background', 'background-beams', 'background-beams-with-collision', 'background-boxes', 'background-cubes-grid',
  'background-gradient-animation', 'background-lines', 'background-ripple-effect', 'cloud-shader', 'dither-shader',
  'dotted-glow-background', 'lamp', 'shooting-stars', 'stars-background', 'sparkles', 'spotlight', 'spotlight-new', 'vortex',
  'wavy-background', 'hero-highlight', 'images-slider', 'canvas-reveal-effect', 'container-scroll-animation', 'macbook-scroll',
  'hero-parallax', 'google-gemini-effect', 'parallax-scroll', 'parallax-scroll-2', 'tracing-beam', 'sticky-scroll-reveal', 'timeline',
  'floating-navbar', 'resizable-navbar', 'sticky-banner', 'svg-mask-effect', 'grid', 'noise-background', 'webcam-pixel-grid',
  'features-section-demo-1', 'features-section-demo-2', 'features-section-demo-3', '3d-marquee', 'layout-grid', 'sidebar',
])

type Override = Partial<Pick<ItemInput, 'props' | 'defaultProps' | 'preview' | 'title' | 'description' | 'tags' | 'exportName'>>
const P = {
  text: (d: string, label?: string): PropField => ({ type: 'text', default: d, ...(label ? { label } : {}) }),
  area: (d: string, label?: string): PropField => ({ type: 'textarea', default: d, ...(label ? { label } : {}) }),
  num: (d: number, min: number, max: number, step: number, label?: string): PropField => ({ type: 'number', default: d, min, max, step, ...(label ? { label } : {}) }),
  bool: (d: boolean, label?: string): PropField => ({ type: 'boolean', default: d, ...(label ? { label } : {}) }),
  color: (d: string, label?: string): PropField => ({ type: 'color', default: d, ...(label ? { label } : {}) }),
  slot: (label = 'Contenido'): PropField => ({ type: 'slot', label }),
}
export const OVERRIDES: Record<string, Override> = {
  'text-generate-effect': {
    exportName: 'TextGenerateEffect',
    props: { words: P.area('Construye interfaces que se sienten vivas, palabra por palabra.', 'Texto'), duration: P.num(0.5, 0.1, 3, 0.1, 'Duración (s)'), filter: P.bool(true, 'Desenfoque') },
  },
  'flip-words': {
    exportName: 'FlipWords',
    props: { duration: P.num(3000, 500, 10000, 100, 'Intervalo (ms)') },
    defaultProps: { words: ['moderno', 'rápido', 'accesible', 'hermoso'] },
  },
  'typewriter-effect': { exportName: 'TypewriterEffectSmooth' },
  'colourful-text': { exportName: 'ColourfulText', props: { text: P.text('Puzel', 'Texto') } },
  'encrypted-text': {
    exportName: 'EncryptedText',
    props: { text: P.text('Bienvenido a la Matrix', 'Texto'), revealDelayMs: P.num(50, 10, 300, 5, 'Retardo por letra (ms)') },
  },
  'text-hover-effect': { exportName: 'TextHoverEffect', props: { text: P.text('PUZEL', 'Texto'), duration: P.num(0, 0, 2, 0.1, 'Duración') }, preview: { height: 320, layout: 'centered', theme: 'both' } },
  'container-text-flip': { exportName: 'ContainerTextFlip', props: { interval: P.num(3000, 500, 10000, 100, 'Intervalo (ms)'), animationDuration: P.num(700, 100, 3000, 50, 'Animación (ms)') }, defaultProps: { words: ['mejor', 'moderno', 'bonito', 'increíble'] } },
  'layout-text-flip': { exportName: 'LayoutTextFlip', props: { text: P.text('Crea interfaces ', 'Texto fijo'), duration: P.num(3000, 500, 10000, 100, 'Intervalo (ms)') }, defaultProps: { words: ['animadas', 'accesibles', 'rápidas', 'hermosas'] } },
  meteors: { exportName: 'Meteors', props: { number: P.num(20, 1, 80, 1, 'Cantidad') } },
  sparkles: {
    exportName: 'SparklesCore',
    props: {
      background: P.color('#000000', 'Fondo'),
      particleColor: P.color('#FFFFFF', 'Color partículas'),
      minSize: P.num(0.6, 0.1, 5, 0.1, 'Tamaño mín.'),
      maxSize: P.num(1.4, 0.1, 8, 0.1, 'Tamaño máx.'),
      particleDensity: P.num(100, 10, 1200, 10, 'Densidad'),
      speed: P.num(1, 0, 10, 0.1, 'Velocidad'),
    },
    preview: { height: 420, layout: 'fill', theme: 'dark' },
  },
  'wavy-background': { exportName: 'WavyBackground', props: { backgroundFill: P.color('#000000', 'Fondo'), blur: P.num(10, 0, 40, 1, 'Desenfoque'), waveWidth: P.num(50, 5, 150, 1, 'Grosor ola'), waveOpacity: P.num(0.5, 0, 1, 0.05, 'Opacidad'), speed: { type: 'select', options: ['slow', 'fast'], default: 'fast', label: 'Velocidad' }, children: P.slot() } },
  vortex: { exportName: 'Vortex', props: { backgroundColor: P.color('#000000', 'Fondo'), particleCount: P.num(500, 50, 2000, 50, 'Partículas'), baseHue: P.num(220, 0, 360, 1, 'Tono base'), rangeY: P.num(100, 10, 800, 10, 'Rango Y'), children: P.slot() } },
  'aurora-background': { exportName: 'AuroraBackground', props: { showRadialGradient: P.bool(true, 'Gradiente radial'), children: P.slot() } },
  'background-beams': { exportName: 'BackgroundBeams' },
  'background-gradient-animation': {
    exportName: 'BackgroundGradientAnimation',
    props: {
      gradientBackgroundStart: P.text('rgb(108, 0, 162)', 'Fondo inicio'),
      gradientBackgroundEnd: P.text('rgb(0, 17, 82)', 'Fondo fin'),
      size: P.text('80%', 'Tamaño burbujas'),
      interactive: P.bool(true, 'Sigue el puntero'),
      children: P.slot(),
    },
  },
  'shooting-stars': { exportName: 'ShootingStars', props: { starColor: P.color('#9E00FF', 'Color estrella'), trailColor: P.color('#2EB9DF', 'Color estela'), minSpeed: P.num(10, 1, 50, 1, 'Velocidad mín.'), maxSpeed: P.num(30, 1, 80, 1, 'Velocidad máx.'), minDelay: P.num(1200, 100, 5000, 100, 'Retardo mín. (ms)'), maxDelay: P.num(4200, 100, 10000, 100, 'Retardo máx. (ms)') }, preview: { height: 420, layout: 'fill', theme: 'dark' } },
  'stars-background': { exportName: 'StarsBackground', props: { starDensity: P.num(0.00015, 0.00001, 0.001, 0.00001, 'Densidad'), allStarsTwinkle: P.bool(true, 'Todas titilan'), twinkleProbability: P.num(0.7, 0, 1, 0.05, 'Prob. titileo') }, preview: { height: 420, layout: 'fill', theme: 'dark' } },
  'moving-border': { exportName: 'Button', props: { duration: P.num(3000, 500, 10000, 100, 'Duración (ms)'), borderRadius: P.text('1.75rem', 'Radio'), children: P.slot('Texto') }, defaultProps: { children: 'Borde en movimiento' } },
  'hover-border-gradient': { exportName: 'HoverBorderGradient', props: { duration: P.num(1, 0.2, 5, 0.1, 'Duración (s)'), clockwise: P.bool(true, 'Horario'), children: P.slot('Texto') }, defaultProps: { children: 'Empezar ahora' } },
  'magnetic-button': { exportName: 'MagneticButton' },
  'stateful-button': { exportName: 'Button' },
  'background-gradient': { exportName: 'BackgroundGradient', props: { animate: P.bool(true, 'Animado'), children: P.slot() } },
  'glowing-effect': { exportName: 'GlowingEffect' },
  'animated-tooltip': { exportName: 'AnimatedTooltip' },
  'infinite-moving-cards': { exportName: 'InfiniteMovingCards', props: { direction: { type: 'select', options: ['left', 'right'], default: 'right', label: 'Dirección' }, speed: { type: 'select', options: ['fast', 'normal', 'slow'], default: 'slow', label: 'Velocidad' }, pauseOnHover: P.bool(true, 'Pausar al pasar') } },
  'lamp': { exportName: 'LampContainer', props: { children: P.slot() } },
  'spotlight-new': { exportName: 'Spotlight', props: { duration: P.num(7, 1, 30, 0.5, 'Duración (s)'), xOffset: P.num(100, 0, 400, 5, 'Desplazamiento X'), width: P.num(560, 100, 1200, 10, 'Ancho'), height: P.num(1380, 200, 2400, 20, 'Alto') } },
  spotlight: { exportName: 'Spotlight', props: { fill: P.color('#ffffff', 'Color') } },
  'dotted-glow-background': { exportName: 'DottedGlowBackground' },
  'background-ripple-effect': { exportName: 'BackgroundRippleEffect', props: { rows: P.num(8, 2, 20, 1, 'Filas'), cols: P.num(27, 4, 60, 1, 'Columnas'), cellSize: P.num(56, 16, 120, 2, 'Tamaño celda') } },
  'noise-background': { exportName: 'NoiseBackground' },
  '3d-card': { exportName: 'CardContainer' },
  'evervault-card': { exportName: 'EvervaultCard', props: { text: P.text('hover', 'Texto') } },
  'card-spotlight': { exportName: 'CardSpotlight', props: { radius: P.num(350, 50, 800, 10, 'Radio'), color: P.color('#262626', 'Color'), children: P.slot() } },
  'wobble-card': { exportName: 'WobbleCard', props: { children: P.slot() } },
  'glare-card': { exportName: 'GlareCard', props: { children: P.slot() } },
  'comet-card': { exportName: 'CometCard', props: { rotateDepth: P.num(17.5, 0, 45, 0.5, 'Rotación'), translateDepth: P.num(20, 0, 60, 1, 'Profundidad'), children: P.slot() } },
  'pointer-highlight': { exportName: 'PointerHighlight', props: { children: P.slot('Texto') } },
  'hero-highlight': { exportName: 'HeroHighlight', props: { children: P.slot() } },
}


// ---------------------------------------------------------------------------------------------
// Animaciones/utilidades que Aceternity pide pegar en globals.css. Se renombran con prefijo `ace-`
// (evita choques con otras librerías del registry, p.ej. --animate-aurora de Magic UI) y se emiten
// en theme.css (Tailwind v4, compilado global) del item que las usa.
const ACE_THEME: Record<string, string> = {
  aurora: `--animate-ace-aurora: ace-aurora 60s linear infinite;
  @keyframes ace-aurora {
    from { background-position: 50% 50%, 50% 50%; }
    to { background-position: 350% 50%, 350% 50%; }
  }`,
  spotlight: `--animate-ace-spotlight: ace-spotlight 2s ease 0.75s 1 forwards;
  @keyframes ace-spotlight {
    0% { opacity: 0; transform: translate(-72%, -62%) scale(0.5); }
    100% { opacity: 1; transform: translate(-50%, -40%) scale(1); }
  }`,
  scroll: `--animate-ace-scroll: ace-scroll var(--animation-duration, 40s) var(--animation-direction, forwards) linear infinite;
  @keyframes ace-scroll {
    to { transform: translate(calc(-50% - 0.5rem)); }
  }`,
  'meteor-effect': `--animate-ace-meteor-effect: ace-meteor 5s linear infinite;
  @keyframes ace-meteor {
    0% { transform: rotate(215deg) translateX(0); opacity: 1; }
    70% { opacity: 1; }
    100% { transform: rotate(215deg) translateX(-500px); opacity: 0; }
  }`,
  'cell-ripple': `--animate-ace-cell-ripple: ace-cell-ripple var(--duration, 200ms) ease-out none 1 var(--delay, 0ms);
  @keyframes ace-cell-ripple {
    0% { opacity: 0.4; }
    50% { opacity: 0.8; }
    100% { opacity: 0.4; }
  }`,
  move: `--animate-ace-move: ace-move 5s linear infinite;
  @keyframes ace-move {
    0% { transform: translateX(-200px); }
    100% { transform: translateX(200px); }
  }`,
  first: `--animate-ace-first: ace-move-vertical 30s ease infinite;`,
  second: `--animate-ace-second: ace-move-in-circle 20s reverse infinite;`,
  third: `--animate-ace-third: ace-move-in-circle 40s linear infinite;`,
  fourth: `--animate-ace-fourth: ace-move-horizontal 40s ease infinite;`,
  fifth: `--animate-ace-fifth: ace-move-in-circle 20s ease infinite;
  @keyframes ace-move-horizontal {
    0% { transform: translateX(-50%) translateY(-10%); }
    50% { transform: translateX(50%) translateY(10%); }
    100% { transform: translateX(-50%) translateY(-10%); }
  }
  @keyframes ace-move-in-circle {
    0% { transform: rotate(0deg); }
    50% { transform: rotate(180deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes ace-move-vertical {
    0% { transform: translateY(-50%); }
    50% { transform: translateY(50%); }
    100% { transform: translateY(-50%); }
  }`,
}
const SHADOW_INPUT = `--shadow-ace-input: 0px 2px 3px -1px rgba(0, 0, 0, 0.1), 0px 1px 0px 0px rgba(25, 28, 33, 0.02), 0px 0px 0px 1px rgba(25, 28, 33, 0.08);`

/** Reescribe utilidades de la config Tailwind v3 de Aceternity a v4 y devuelve el theme.css necesario. */
function themeFixes(code: string, used: Set<string>): string {
  let out = code.replace(/(^|[\s"'`:])animate-(aurora|spotlight|scroll|meteor-effect|cell-ripple|move|first|second|third|fourth|fifth)(?![\w-])/g, (_m, pre: string, a: string) => {
    used.add(a)
    return `${pre}animate-ace-${a}`
  })
  out = out.replace(/(^|[\s"'`:])shadow-input(?![\w-])/g, (_m, pre: string) => {
    used.add('shadow-input')
    return `${pre}shadow-ace-input`
  })
  // bg-grid-white/[0.1] · dark:bg-dot-black/[0.1] → gradientes arbitrarios de Tailwind v4
  out = out.replace(/((?:[a-z-]+:)*)bg-(grid|dot)(-small)?-(white|black)\/\[([\d.]+)\]/g, (_m, variants: string, kind: string, small: string | undefined, color: string, alpha: string) => {
    const rgb = color === 'white' ? '255_255_255' : '0_0_0'
    if (kind === 'grid') {
      const size = small ? 8 : 32
      return `${variants}bg-[linear-gradient(to_right,rgb(${rgb}/${alpha})_1px,transparent_1px),linear-gradient(to_bottom,rgb(${rgb}/${alpha})_1px,transparent_1px)] ${variants}bg-[size:${size}px_${size}px]`
    }
    return `${variants}bg-[radial-gradient(rgb(${rgb}/${alpha})_1.5px,transparent_1.5px)] ${variants}bg-[size:16px_16px]`
  })
  return out
}
function themeCss(used: Set<string>): string {
  const parts = [...used].filter((u) => ACE_THEME[u]).map((u) => '  ' + ACE_THEME[u])
  if (used.has('shadow-input')) parts.push('  ' + SHADOW_INPUT)
  // first..fourth comparten keyframes definidos con "fifth"
  if (['first', 'second', 'third', 'fourth'].some((u) => used.has(u)) && !used.has('fifth')) parts.push('  ' + ACE_THEME.fifth!.split('\n').slice(1).join('\n'))
  return parts.length ? `/* utilidades de Aceternity (globals.css original) con prefijo ace- */\n@theme inline {\n${parts.join('\n')}\n}\n` : ''
}

/** Demos escritas a mano (scripts/importers/overrides/aceternity/<name>.demo.tsx) reemplazan la del registry. */
const OVERRIDE_DIR = join(dirname(fileURLToPath(import.meta.url)), 'overrides', LIB)

function title(name: string, regTitle?: string) {
  if (regTitle && regTitle.toLowerCase() !== name.replace(/-/g, ' ')) return regTitle
  const t = name.replace(/-/g, ' ')
  return t[0]!.toUpperCase() + t.slice(1)
}

// ---------------------------------------------------------------------------------------------
async function pool<T>(xs: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < xs.length) await fn(xs[i++]!)
  }))
}

async function tryFetch(url: string): Promise<RegItem | 'pro' | null> {
  const r = await fetch(url, { headers: { 'user-agent': 'puzel-registry-importer', accept: 'application/json' } })
  if (r.status === 401 || r.status === 403) return 'pro'
  if (!r.ok) return null
  return (await r.json()) as RegItem
}

async function main() {
  const index = await fetchJson<{ items: { name: string; type: string }[] }>(`${BASE}.json`)
  const names = [...new Set(index.items.map((i) => i.name))].filter((n) => !ONLY || ONLY.has(n))
  const fetched = new Map<string, RegItem>()
  const pro: string[] = []
  await pool(names, 12, async (n) => {
    const r = await tryFetch(`${BASE}/${n}.json`)
    if (r === 'pro') pro.push(n)
    else if (r) fetched.set(n, r)
  })
  const aceNames = new Set(fetched.keys())
  // si --only, los demás items libres igual cuentan como resolubles
  if (ONLY) for (const i of index.items) aceNames.add(i.name)
  const report = { imported: [] as string[], existing: [] as string[], skipped: [] as string[], demoDropped: [] as string[] }

  await pool([...fetched.keys()].sort(), 8, async (name) => {
    const reg = fetched.get(name)!
    const dir = join(OUT, name)
    if (existsSync(join(dir, 'item.json')) && !FORCE) {
      report.existing.push(name)
      return
    }
    const ctx: Ctx = { localHooks: new Set(), tabler: new Set(), missing: new Set(), aceNames, unresolved: new Set(), shims: new Set() }
    const files = (reg.files ?? []).filter((f) => f.content != null)
    // archivos de otros items (cover trae sparkles.tsx, etc.) → se resuelven como dependencia del registry
    const own = files.filter((f) => {
      const base = basename(f.path).replace(/\.\w+$/, '')
      return f.path.includes('/hooks/') || base === name || !aceNames.has(base) || files.length === 1
    })
    const out: { fname: string; content: string }[] = []
    for (const f of own) {
      const fname = basename(f.path)
      out.push({ fname, content: /\.(t|j)sx?$/.test(fname) ? rewrite(f.content!, ctx) : f.content! })
    }
    // principal primero
    out.sort((a, b) => Number(b.fname.replace(/\.\w+$/, '') === name) - Number(a.fname.replace(/\.\w+$/, '') === name))
    if (ctx.missing.size || ctx.unresolved.size) {
      report.skipped.push(`${name} (${[...ctx.missing, ...ctx.unresolved].join(', ')})`)
      return
    }
    // demo
    let demo: string | null = null
    const d = await tryFetch(`${BASE}/${name}-demo.json`)
    if (d && d !== 'pro') {
      const df = d.files?.find((f) => f.content)
      if (df?.content) {
        const dctx: Ctx = { ...ctx, missing: new Set(), unresolved: new Set() }
        const code = rewrite(df.content, dctx)
        if (dctx.missing.size || dctx.unresolved.size) report.demoDropped.push(`${name} (${[...dctx.missing, ...dctx.unresolved].join(', ')})`)
        else demo = code
      }
    }
    const fileNames = new Set(out.map((o) => o.fname.replace(/\.\w+$/, '')))
    for (const h of ctx.localHooks) if (!fileNames.has(h)) {
      report.skipped.push(`${name} (hook ${h} sin archivo)`)
      return
    }

    const overrideDemo = join(OVERRIDE_DIR, `${name}.demo.tsx`)
    if (existsSync(overrideDemo)) demo = readFileSync(overrideDemo, 'utf8')
    const used = new Set<string>()
    for (const o of out) o.content = themeFixes(o.content, used)
    if (demo) demo = themeFixes(demo, used)

    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    for (const o of out) writeFileSync(join(dir, o.fname), o.content)
    if (ctx.tabler.size) writeFileSync(join(dir, 'icons.tsx'), iconsModule([...ctx.tabler]))
    const shimFiles = [...ctx.shims].map((sp) => SHIMS[sp]!)
    for (const sh of shimFiles) writeFileSync(join(dir, sh.file), sh.content)
    if (demo) writeFileSync(join(dir, 'demo.tsx'), demo)
    const tw = [registryCssToTailwind(reg as never), themeCss(used)].filter(Boolean).join('\n')
    if (tw) writeFileSync(join(dir, 'theme.css'), tw.trimEnd() + '\n')

    const main = out[0]!.content
    const ov = OVERRIDES[name] ?? {}
    const exportName = ov.exportName ?? detectExportName(main, name)
    // dependencias de registry: imports @reg/aceternity/<x>
    const regDeps = [...new Set([...main.matchAll(/@reg\/aceternity\/([^/'"]+)\//g), ...(demo ?? '').matchAll(/@reg\/aceternity\/([^/'"]+)\//g)].map((m) => m[1]!))]
      .filter((x) => x !== name)
      .map((x) => `${LIB}/${x}`)
    const allCode = out.map((o) => o.content).join('\n') + (ctx.tabler.size ? "\nfrom 'lucide-react'" : '')
    const deps = [...new Set([...allCode.matchAll(/from\s+['"]([^'"./@][^'"]*|@(?!reg\/)[^'"]+)['"]/g)].map((m) => pkgName(m[1]!)))].filter(
      (p) => p !== 'react' && p !== 'react-dom',
    )
    const layout = FILL.has(name) ? 'fill' : 'centered'
    const item: ItemInput = {
      name,
      title: ov.title ?? title(name, reg.title),
      description: ov.description ?? reg.description ?? '',
      library: LIB,
      categories: CAT[name] ?? guessCat(name),
      tags: ov.tags ?? ['aceternity', 'animado'],
      platforms: ['web'],
      runtime: 'react',
      exportName,
      files: [...out.map((o) => o.fname), ...(ctx.tabler.size ? ['icons.tsx'] : []), ...shimFiles.map((f) => f.file)],
      ...(demo ? { demo: 'demo.tsx' } : {}),
      ...(tw ? { tailwindCss: 'theme.css' } : {}),
      dependencies: deps.sort(),
      registryDependencies: regDeps,
      props: { ...detectProps(main, exportName), ...(ov.props ?? {}) },
      defaultProps: ov.defaultProps ?? {},
      preview: ov.preview ?? { height: layout === 'fill' ? 440 : 360, layout, theme: 'both' },
      source: { url: `https://ui.aceternity.com/components/${name}`, ...LICENSE },
      status: 'untested',
      addedAt: new Date().toISOString().slice(0, 10),
    }
    writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
    report.imported.push(name)
  })

  console.log(`Aceternity: ${fetched.size} libres · ${pro.length} Pro excluidos`)
  console.log(`+ importados (${report.imported.length}): ${report.imported.sort().join(', ')}`)
  if (report.existing.length) console.log(`= ya existían (${report.existing.length}) — usar --force para reimportar`)
  if (report.skipped.length) console.log(`- saltados (${report.skipped.length}):\n    ${report.skipped.sort().join('\n    ')}`)
  if (report.demoDropped.length) console.log(`~ demo descartada (${report.demoDropped.length}):\n    ${report.demoDropped.sort().join('\n    ')}`)
}

function guessCat(name: string): Category[] {
  if (/background|stars|beams|aurora|grid/.test(name)) return ['background']
  if (/text|word|type/.test(name)) return ['text-animation']
  if (/card/.test(name)) return ['card']
  if (/button/.test(name)) return ['button']
  if (/nav|menu|dock|sidebar/.test(name)) return ['navigation']
  if (/loader/.test(name)) return ['loader']
  if (/scroll|parallax/.test(name)) return ['scroll']
  if (/input/.test(name)) return ['input']
  return ['effect']
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
