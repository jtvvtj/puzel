/**
 * Importer de React Bits (https://reactbits.dev · repo DavidHDev/react-bits).
 *
 * Variante TypeScript + Tailwind: https://reactbits.dev/r/<Name>-TS-TW.json
 * La lista completa sale de https://reactbits.dev/r/registry.json (filtrando "-TS-TW") y la
 * categoría de origen (Animations/Backgrounds/Components/Micro/TextAnimations) del árbol
 * `src/ts-tailwind/<Categoria>/<Name>` del repo (vía `gh api`).
 *
 * LICENCIA: MIT + Commons Clause → licenseKind "restricted". Uso solo dentro de aplicaciones;
 * prohibido redistribuir o vender los componentes en sí.
 *
 * Uso:
 *   tsx scripts/importers/reactbits.ts                 # importa todo lo que falte
 *   tsx scripts/importers/reactbits.ts --force         # re-importa (pisa archivos del componente, NO demo.tsx)
 *   tsx scripts/importers/reactbits.ts --only SplitText,Aurora
 *
 * Post-proceso propio (para usar solo paquetes ya instalados):
 *   - `@gsap/react` (useGSAP)          → shim local `./use-gsap.ts` (gsap.context + layout effect)
 *   - `@hugeicons/*`                   → shim local `./icons.tsx` que mapea a lucide-react
 *   - `vgpu`                           → no instalado: el componente se salta
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { ITEMS_DIR, detectProps, fetchJson, importRegistryItem } from './shadcn-registry'

const LIB = 'reactbits'
const BASE = 'https://reactbits.dev'
const REPO = 'https://github.com/DavidHDev/react-bits'
const LICENSE = {
  license: 'MIT+Commons-Clause',
  licenseKind: 'restricted' as const,
  repo: REPO,
  author: 'David Haz',
  attribution: 'React Bits by David Haz — uso solo dentro de aplicaciones; prohibido redistribuir/vender los componentes',
}
const SKIP_DEPS = ['vgpu']

type RegIndex = { items: { name: string; title?: string; description?: string; dependencies?: string[] }[] }

/** "ASCIIText" → "ascii-text", "CRTWarp" → "crt-warp", "CountUp" → "count-up" */
export const kebab = (s: string) =>
  s
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
const human = (s: string) => s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/([a-z0-9])([A-Z])/g, '$1 $2')

// ---------- categorías ----------
const NAME_CATS: Record<string, Category[]> = {
  // Animations
  BlobCursor: ['cursor', 'effect'],
  ClickSpark: ['cursor', 'effect'],
  Crosshair: ['cursor', 'effect'],
  GhostCursor: ['cursor', 'effect'],
  GlowCursor: ['cursor', 'effect'],
  SplashCursor: ['cursor', 'effect'],
  TargetCursor: ['cursor', 'effect'],
  SwarmCursor: ['cursor', 'effect'],
  CursorGrid: ['cursor', 'effect'],
  ImageTrail: ['cursor', 'media'],
  PixelTrail: ['cursor', 'effect'],
  Ribbons: ['cursor', 'effect'],
  MetaBalls: ['effect', 'cursor'],
  AnimatedContent: ['scroll', 'effect'],
  FadeContent: ['scroll', 'effect'],
  ScrollExpand: ['scroll', 'media'],
  GradualBlur: ['scroll', 'effect'],
  LogoLoop: ['carousel', 'media'],
  OrbitImages: ['media', 'effect'],
  StarBorder: ['button', 'effect'],
  ElectricBorder: ['card', 'effect'],
  GlareHover: ['card', 'effect'],
  Magnet: ['effect', 'button'],
  PixelTransition: ['card', 'media'],
  PixelSwap: ['media', 'effect'],
  StickerPeel: ['media', 'effect'],
  HalftoneReveal: ['media', 'effect'],
  Cubes: ['3d', 'effect'],
  CrystalizedBall: ['3d', 'effect'],
  ElectricLogo: ['effect', 'media'],
  MetallicPaint: ['effect', 'media'],
  LaserFlow: ['background', 'effect'],
  Strands: ['background', 'effect'],
  DitherVeil: ['background', 'effect'],
  ElasticMesh: ['background', 'effect'],
  RippleDistortion: ['media', 'effect'],
  ShapeBlur: ['effect'],
  Noise: ['effect', 'background'],
  // Components
  AccordionGallery: ['media', 'carousel'],
  AnimatedList: ['list'],
  BorderGlow: ['card', 'effect'],
  BounceCards: ['card', 'media'],
  BubbleMenu: ['navigation', 'menu'],
  CardNav: ['navigation'],
  CardSwap: ['card', 'carousel'],
  Carousel: ['carousel'],
  ChromaGrid: ['card', 'media'],
  CircularCarousel: ['carousel', 'media'],
  CircularGallery: ['carousel', 'media', '3d'],
  Counter: ['misc'],
  CurvedInput: ['input'],
  DecayCard: ['card', 'media'],
  DepthCarousel: ['carousel', '3d'],
  Dock: ['navigation', 'menu'],
  DomeGallery: ['media', '3d'],
  DriftWall: ['media', 'scroll'],
  ElasticSlider: ['input'],
  FlexCarousel: ['carousel'],
  FlowingMenu: ['menu', 'navigation'],
  FluidGlass: ['3d', 'effect'],
  FlyingPosters: ['media', '3d'],
  Folder: ['misc', 'icon'],
  GlassIcons: ['icon', 'button'],
  GlassSurface: ['card', 'effect'],
  GooeyNav: ['navigation', 'tabs'],
  HoloCard: ['card', 'effect'],
  InfiniteMenu: ['menu', '3d'],
  InfiniteSpiral: ['media', '3d'],
  Lanyard: ['3d', 'card'],
  LineSidebar: ['navigation'],
  MagicBento: ['feature', 'card'],
  Masonry: ['media', 'layout'],
  ModelViewer: ['3d'],
  MorphSlider: ['carousel', 'media'],
  OptionWheel: ['input'],
  PillNav: ['navigation'],
  PixelCard: ['card', 'effect'],
  ProfileCard: ['card', 'avatar'],
  ReflectiveCard: ['card', 'effect'],
  ScrollStack: ['scroll', 'card'],
  SpecularButton: ['button'],
  SpotlightCard: ['card'],
  Stack: ['card', 'carousel'],
  StaggeredMenu: ['menu', 'navigation'],
  Stepper: ['form', 'navigation'],
  TiltedCard: ['card', '3d'],
  // Micro
  BellToggle: ['toggle', 'button'],
  BranchedMenu: ['menu'],
  CallChip: ['badge', 'button'],
  CodeSlots: ['input', 'form'],
  CometDial: ['input'],
  DodgeField: ['input', 'form'],
  FlipCard: ['card'],
  FlyingButton: ['button'],
  FolderFloat: ['icon', 'misc'],
  FuseButton: ['button'],
  GlideSelect: ['input', 'menu'],
  HoldButton: ['button'],
  JellyRadio: ['input', 'form'],
  LatticeLoader: ['loader'],
  PaperCrumple: ['effect', 'button'],
  PeekRating: ['input', 'feedback'],
  PromptBar: ['input', 'form'],
  PulseHeart: ['button', 'toggle'],
  RefineFrame: ['input', 'card'],
  RubberSegment: ['tabs', 'toggle'],
  ScrubField: ['input'],
  Shredder: ['effect', 'button'],
  SlideCommit: ['button', 'input'],
  SlingButton: ['button'],
  SloshGauge: ['chart', 'loader'],
  SpringCheck: ['toggle', 'input'],
  SquishSwitch: ['toggle'],
  StatusMark: ['badge', 'feedback'],
  SwipeRow: ['list'],
  SwipeToast: ['feedback'],
  TearTicket: ['card'],
  ThoughtLine: ['feedback', 'loader'],
  VoicePill: ['button', 'feedback'],
  WakeSlider: ['input'],
  WarmTooltip: ['feedback'],
}
const DIR_CATS: Record<string, Category[]> = {
  Animations: ['effect'],
  Backgrounds: ['background'],
  Components: ['misc'],
  Micro: ['misc'],
  TextAnimations: ['text-animation'],
}

/** backgrounds + efectos de pantalla completa → fill */
const FILL_EXTRA = new Set([
  'LaserFlow', 'Strands', 'DitherVeil', 'ElasticMesh', 'SplashCursor', 'BlobCursor', 'GhostCursor', 'GlowCursor',
  'SwarmCursor', 'CursorGrid', 'PixelTrail', 'Ribbons', 'MetaBalls', 'Crosshair', 'TargetCursor', 'ImageTrail',
  'Noise', 'ClickSpark', 'Cubes', 'CrystalizedBall', 'DomeGallery', 'CircularGallery', 'FlyingPosters', 'InfiniteMenu',
  'InfiniteSpiral', 'Lanyard', 'FluidGlass', 'ModelViewer', 'Masonry', 'DriftWall', 'ScrollStack', 'GridMotion',
  'FallingText', 'ScrollVelocity', 'ParticleText', 'ASCIIText', 'StaggeredMenu', 'BubbleMenu', 'FlowingMenu',
  'MagicBento', 'ScrollExpand', 'OrbitImages', 'ShapeBlur',
])

function getRepoCategories(): Map<string, string> {
  const out = execFileSync('gh', ['api', 'repos/DavidHDev/react-bits/git/trees/main?recursive=1'], { maxBuffer: 64 * 1024 * 1024 }).toString()
  const tree = JSON.parse(out) as { tree: { path: string }[] }
  const map = new Map<string, string>()
  for (const { path } of tree.tree) {
    const s = path.split('/')
    if (s.length === 4 && s[0] === 'src' && s[1] === 'ts-tailwind') map.set(s[3]!, s[2]!)
  }
  return map
}

// ---------- shims ----------
const USE_GSAP_SHIM = `// Shim local de \`useGSAP\` (@gsap/react no está instalado en @tgh/registry).
// Misma semántica básica: crea un gsap.context ligado a \`scope\` y lo revierte al desmontar.
import { useLayoutEffect, useRef, type DependencyList, type RefObject } from 'react';
import { gsap } from 'gsap';

type Config = { scope?: RefObject<Element | null> | Element | string; dependencies?: DependencyList; revertOnUpdate?: boolean };
type Callback = (context: gsap.Context, contextSafe: <T extends (...a: never[]) => unknown>(fn: T) => T) => void | (() => void);

export function useGSAP(callback: Callback, config: Config | DependencyList = {}) {
  const cfg: Config = Array.isArray(config) ? { dependencies: config as DependencyList } : (config as Config);
  const ctxRef = useRef<gsap.Context | null>(null);
  useLayoutEffect(() => {
    const scope = cfg.scope && typeof cfg.scope === 'object' && 'current' in cfg.scope ? cfg.scope.current : cfg.scope;
    const ctx = gsap.context(() => {}, (scope ?? undefined) as Element | string | undefined);
    ctxRef.current = ctx;
    let cleanup: void | (() => void);
    ctx.add(() => {
      cleanup = callback(ctx, ((fn: (...a: never[]) => unknown) => ctx.add(fn as never)) as never);
    });
    return () => {
      if (typeof cleanup === 'function') cleanup();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, cfg.dependencies ?? []);
  return {
    context: ctxRef.current,
    contextSafe: <T extends (...a: never[]) => unknown>(fn: T): T => ((...args: never[]) => (ctxRef.current ? ctxRef.current.add(() => fn(...args)) : fn(...args))) as T,
  };
}
export default useGSAP;
`

/** hugeicons (core-free-icons) → lucide-react. Se completa según los íconos que usen los componentes. */
export const HUGE_TO_LUCIDE: Record<string, string> = {
  BeachIcon: 'Umbrella', BridgeIcon: 'Landmark', CloudIcon: 'Cloud', SunsetIcon: 'Sunset',
  CodeIcon: 'Code', FigmaIcon: 'PenTool', File01Icon: 'File', FileZipIcon: 'FileArchive',
  Folder01Icon: 'Folder', Image01Icon: 'Image', MusicNote01Icon: 'Music', Note01Icon: 'StickyNote',
  Pdf01Icon: 'FileText', Presentation01Icon: 'Presentation', Table01Icon: 'Table', Video01Icon: 'Video',
  ArrowUpRight01Icon: 'ArrowUpRight', ArrowLeft01Icon: 'ChevronLeft', ArrowRight01Icon: 'ChevronRight', CommandIcon: 'Command',
  Drag04Icon: 'GripVertical', Layers01Icon: 'Layers', Timer02Icon: 'Timer', VolumeHighIcon: 'Volume2',
  VolumeLowIcon: 'Volume1', FingerPrintIcon: 'Fingerprint', GitBranchIcon: 'GitBranch', GithubIcon: 'GitFork',
  Key01Icon: 'Key', NotionIcon: 'NotebookText', SlackIcon: 'Hash', SparklesIcon: 'Sparkles',
  Tick02Icon: 'Check', Cancel01Icon: 'X', Mail01Icon: 'Mail', CheckmarkBadge01Icon: 'BadgeCheck',
  FavouriteIcon: 'Heart', FlashIcon: 'Zap', StarIcon: 'Star', ThumbsUpIcon: 'ThumbsUp',
  ArrowRight02Icon: 'ArrowRight', Archive02Icon: 'Archive', Undo02Icon: 'Undo2', Delete02Icon: 'Trash2',
  ArrowDown01Icon: 'ChevronDown', CommandLineIcon: 'SquareTerminal', File02Icon: 'FileText', PencilEdit01Icon: 'PencilLine',
  RefreshIcon: 'RefreshCw', Search01Icon: 'Search', Notification03Icon: 'Bell', ArrowUp02Icon: 'ArrowUp',
  Attachment01Icon: 'Paperclip', Calendar03Icon: 'Calendar', ChartLineData01Icon: 'ChartLine', Globe02Icon: 'Globe',
  HelpCircleIcon: 'CircleHelp', Mic01Icon: 'Mic', PlusSignIcon: 'Plus', Alert02Icon: 'TriangleAlert',
  Loading03Icon: 'Loader', CursorPointer01Icon: 'MousePointer2', Download04Icon: 'Download', PaintBoardIcon: 'Palette',
  Rocket01Icon: 'Rocket', Settings02Icon: 'Settings', TextFontIcon: 'Type',
}

function hugeiconsShim(icons: string[]): string {
  const lucide = [...new Set(icons.map((i) => HUGE_TO_LUCIDE[i] ?? 'Circle'))].sort()
  return `// Shim local de @hugeicons/react + @hugeicons/core-free-icons (no instalados en @tgh/registry).
// Cada ícono de Hugeicons se mapea a su equivalente de lucide-react.
import type { ComponentType, SVGProps } from 'react';
import { ${lucide.join(', ')} } from 'lucide-react';

type LucideLike = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string; absoluteStrokeWidth?: boolean }>;
export type IconSvgElement = LucideLike;

export interface HugeiconsIconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  icon: IconSvgElement;
  altIcon?: IconSvgElement;
  showAlt?: boolean;
  size?: number | string;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  color?: string;
}

export function HugeiconsIcon({ icon, altIcon, showAlt, size = 24, strokeWidth = 1.5, color = 'currentColor', ...rest }: HugeiconsIconProps) {
  const Icon = showAlt && altIcon ? altIcon : icon;
  return <Icon size={size} strokeWidth={strokeWidth} color={color} {...rest} />;
}

${icons.map((i) => `export const ${i}: IconSvgElement = ${HUGE_TO_LUCIDE[i] ?? 'Circle'};`).join('\n')}
`
}

/** Aplica shims a los archivos del item. Devuelve false si el componente debe saltarse. */
function postProcess(dir: string, item: ItemInput): { ok: boolean; reason?: string; icons?: string[] } {
  const files = [...item.files]
  let usedIcons: string[] = []
  let needGsap = false
  for (const f of item.files) {
    if (!/\.(t|j)sx?$/.test(f)) continue
    const p = join(dir, f)
    let code = readFileSync(p, 'utf8')
    for (const d of SKIP_DEPS) if (new RegExp(`from\\s+['"]${d}['"]`).test(code)) return { ok: false, reason: `paquete ${d} no instalado` }
    if (/from\s+['"]@gsap\/react['"]/.test(code)) {
      code = code.replace(/from\s+['"]@gsap\/react['"]/g, "from './use-gsap'")
      needGsap = true
    }
    // import { A, B } from '@hugeicons/core-free-icons'
    for (const m of code.matchAll(/import\s*(?:type\s*)?\{([^}]+)\}\s*from\s*['"]@hugeicons\/core-free-icons['"]/g))
      usedIcons.push(...m[1]!.split(',').map((x) => x.trim().split(/\s+as\s+/)[0]!.trim()).filter(Boolean))
    if (/@hugeicons\//.test(code)) code = code.replace(/from\s+['"]@hugeicons\/(react|core-free-icons)['"]/g, "from './icons'")
    writeFileSync(p, code)
  }
  usedIcons = [...new Set(usedIcons)].filter((i) => i !== 'type')
  if (needGsap) {
    writeFileSync(join(dir, 'use-gsap.ts'), USE_GSAP_SHIM)
    if (!files.includes('use-gsap.ts')) files.push('use-gsap.ts')
  }
  if (usedIcons.length || item.files.some((f) => /\.(t|j)sx?$/.test(f) && /from\s+['"]\.\/icons['"]/.test(readFileSync(join(dir, f), 'utf8')))) {
    writeFileSync(join(dir, 'icons.tsx'), hugeiconsShim(usedIcons))
    if (!files.includes('icons.tsx')) files.push('icons.tsx')
  }
  item.files = files
  item.dependencies = (item.dependencies ?? []).filter((d) => !/^@gsap\/react|^@hugeicons\//.test(d))
  if (usedIcons.length && !item.dependencies.some((d) => d.startsWith('lucide-react'))) item.dependencies.push('lucide-react')
  return { ok: true, icons: usedIcons }
}

// ---------- props desde los defaults del componente ----------
/** Extrae el cuerpo del destructuring de props del componente principal: `({ a = 1, b }: Props)` */
function destructuredProps(code: string, exp: string): string | null {
  const re = new RegExp(`(?:const\\s+${exp}\\s*(?::[^=]+)?=\\s*(?:forwardRef[^(]*\\()?\\(\\s*\\{|function\\s+${exp}\\s*\\(\\s*\\{)`)
  const i = code.search(re)
  if (i < 0) return null
  const j = code.indexOf('{', code.indexOf('(', i))
  let depth = 0
  for (let k = j; k < code.length; k++) {
    const c = code[k]
    if (c === '{' || c === '[' || c === '(') depth++
    else if (c === '}' || c === ']' || c === ')') if (--depth === 0) return code.slice(j + 1, k)
  }
  return null
}

/** Separa por comas de primer nivel. */
function splitTop(s: string): string[] {
  const out: string[] = []
  let depth = 0, cur = '', q: string | null = null
  for (const c of s) {
    if (q) { cur += c; if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue }
    if ('{[('.includes(c)) depth++
    if ('}])'.includes(c)) depth--
    if (c === ',' && depth === 0) { out.push(cur); cur = '' } else cur += c
  }
  if (cur.trim()) out.push(cur)
  return out.map((x) => x.trim()).filter(Boolean)
}

/** Opciones literales de `key?: 'a' | 'b'` (directo o vía alias `type X = 'a' | 'b'`). */
function unionOptions(code: string, key: string): string[] | null {
  const m = code.match(new RegExp(`\\n\\s+${key}\\??\\s*:\\s*([^;\\n]+)`))
  if (!m) return null
  let t = m[1]!.trim().replace(/[;,]$/, '')
  if (/^[A-Z]\w*$/.test(t)) {
    const a = code.match(new RegExp(`type\\s+${t}\\s*=\\s*([^;]+);`))
    if (!a) return null
    t = a[1]!.trim()
  }
  if (!/^(\s*\|?\s*'[^']*'\s*)+$/.test(t)) return null
  const opts = [...t.matchAll(/'([^']*)'/g)].map((x) => x[1]!)
  return opts.length >= 2 ? opts : null
}

const isColor = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v) || /^(rgb|hsl)a?\(/i.test(v)
const SKIP_KEYS = /^(className|style|dpr|ref|key|maxDevicePixelRatio|pixelRatio|zIndex|ariaLabel|menuAriaLabel|seed|resetKey|fps|modelsPath|soundUrl|linkComponent|containerRef|surfaceRef|wrapperClassName|innerClassName|parentClassName|encryptedClassName|itemClassName|highlightClass|fontUrl)$/

function numberField(v: number, key: string): PropField {
  const f: PropField = { type: 'number', default: v }
  const abs = Math.abs(v)
  if (/opacity|fade|softness|blend|grain|smooth|strength|damp|ratio|amount|intensity/i.test(key) && abs <= 1) Object.assign(f, { min: 0, max: 1, step: 0.01 })
  else if (/angle|rotation|tilt|hue/i.test(key) && abs <= 360) Object.assign(f, { min: -360, max: 360, step: 1 })
  else if (Number.isInteger(v) && abs >= 10) Object.assign(f, { min: v < 0 ? -abs * 4 : 0, max: abs * 4, step: 1 })
  else if (Number.isInteger(v) && v > 1) Object.assign(f, { min: 0, max: Math.max(v * 4, 10), step: 1 })
  else if (abs <= 1) Object.assign(f, { min: v < 0 ? -2 : 0, max: abs === 1 ? 4 : 2, step: 0.01 })
  else Object.assign(f, { min: v < 0 ? -Math.ceil(abs * 4) : 0, max: Math.ceil(abs * 4), step: 0.1 })
  return f
}

const MAX_PROPS = 22
/** Construye `props` editables a partir de los valores por defecto del destructuring + uniones literales. */
export function propsFromDefaults(code: string, exp: string): Record<string, PropField> {
  const body = destructuredProps(code, exp)
  const props: Record<string, PropField> = {}
  if (!body) return props
  const text: [string, PropField][] = [], colors: [string, PropField][] = [], nums: [string, PropField][] = [], bools: [string, PropField][] = [], sels: [string, PropField][] = []
  let hasChildren = false
  for (const part of splitTop(body)) {
    if (part.startsWith('...')) continue
    const m = part.match(/^([A-Za-z_$][\w$]*)(?:\s*:\s*[A-Za-z_$][\w$]*)?(?:\s*=\s*([\s\S]+))?$/)
    if (!m) continue
    const key = m[1]!, def = m[2]?.trim()
    if (key === 'children') { hasChildren = true; continue }
    if (SKIP_KEYS.test(key) || /^on[A-Z]/.test(key)) continue
    const opts = unionOptions(code, key)
    if (def === undefined) {
      if (opts) sels.push([key, { type: 'select', options: opts }])
      continue
    }
    const str = def.match(/^(['"])(.*)\1$/)
    if (str) {
      const v = str[2]!
      if (opts) sels.push([key, { type: 'select', options: opts, default: opts.includes(v) ? v : opts[0]! }])
      else if (isColor(v) || (/colou?r$|Color$|^tint$|^bg$/i.test(key) && v !== '')) colors.push([key, { type: 'color', default: v }])
      else if (/^(text|label|title|placeholder|subtitle|sublabel|name|handle|status|buttonText|doneLabel|undoLabel|offLabel|onLabel|marqueeText|argument|notice|errorLabel|logoAlt)$/i.test(key) || v.length > 12)
        text.push([key, { type: v.length > 60 ? 'textarea' : 'text', default: v }])
      continue
    }
    if (/^-?\d*\.?\d+$/.test(def)) { nums.push([key, numberField(Number(def), key)]); continue }
    if (def === 'true' || def === 'false') { bools.push([key, { type: 'boolean', default: def === 'true' }]); continue }
  }
  // prioridad: texto → colores → selects → números → booleans (con tope para no saturar el panel)
  const ordered = [...text, ...colors, ...sels, ...nums, ...bools].slice(0, MAX_PROPS)
  if (hasChildren || /\bchildren\b/.test(body)) props.children = { type: 'slot', label: 'Contenido' }
  for (const [k, f] of ordered) props[k] = f
  return props
}

/** Textos por defecto en español (canvas/playground) y ajustes de props por componente. */
export const PROPS_ES: Record<string, Record<string, unknown>> = {}
/** Ajustes de preview por componente (altura/layout/fondo). */
export const PREVIEW_OVERRIDES: Record<string, Partial<NonNullable<ItemInput['preview']>>> = {}

/** Export nombrado + props desde defaults + overrides. Idempotente. */
export function applyEnrichment(dir: string, item: ItemInput) {
  const p = join(dir, item.files[0]!)
  let code = readFileSync(p, 'utf8')
  const m = code.match(/export\s+default\s+(?:function\s+|class\s+)?([A-Z][\w$]*)/)
  if (item.exportName === 'default' && m) {
    if (!new RegExp(`export\\s*\\{[^}]*\\b${m[1]}\\b`).test(code) && !new RegExp(`export\\s+(const|function)\\s+${m[1]}\\b`).test(code)) {
      code = code.trimEnd() + `\n\nexport { ${m[1]} };\n`
      writeFileSync(p, code)
    }
    item.exportName = m[1]!
  }
  const props = propsFromDefaults(code, item.exportName)
  for (const [k, v] of Object.entries(PROPS_ES[item.name] ?? {})) {
    const f = props[k]
    if (v === null) delete props[k]
    else if (f && f.type !== 'slot') (f as { default?: unknown }).default = v
    else if (typeof v === 'string') props[k] = { type: v.length > 60 ? 'textarea' : 'text', default: v }
    else if (typeof v === 'number') props[k] = numberField(v, k)
    else if (typeof v === 'boolean') props[k] = { type: 'boolean', default: v }
  }
  item.props = props
  const po = PREVIEW_OVERRIDES[item.name]
  if (po) item.preview = { ...(item.preview ?? { height: 320, layout: 'centered', theme: 'both' }), ...po } as ItemInput['preview']
}

function enrichAll() {
  const root = join(ITEMS_DIR, LIB)
  let n = 0
  for (const name of readdirSync(root)) {
    const ip = join(root, name, 'item.json')
    if (!existsSync(ip)) continue
    const item = JSON.parse(readFileSync(ip, 'utf8')) as ItemInput
    applyEnrichment(join(root, name), item)
    if (existsSync(join(root, name, 'demo.tsx'))) item.demo = 'demo.tsx'
    writeFileSync(ip, JSON.stringify(item, null, 2) + '\n')
    n++
  }
  console.log(`${n} items enriquecidos`)
}

async function main() {
  const args = process.argv.slice(2)
  if (args.includes('--enrich')) return enrichAll()
  const force = args.includes('--force')
  const onlyArg = args[args.indexOf('--only') + 1]
  const only = args.includes('--only') && onlyArg ? new Set(onlyArg.split(',')) : null

  const index = await fetchJson<RegIndex>(`${BASE}/r/registry.json`)
  const repoCats = getRepoCategories()
  const list = index.items.filter((i) => i.name.endsWith('-TS-TW'))
  console.log(`React Bits: ${list.length} componentes TS-TW`)

  const skipped: string[] = []
  const missingIcons = new Set<string>()
  let added = 0
  for (const entry of list) {
    const Name = entry.name.replace(/-TS-TW$/, '')
    if (only && !only.has(Name)) continue
    const name = kebab(Name)
    const dir = join(ITEMS_DIR, LIB, name)
    if ((entry.dependencies ?? []).some((d) => SKIP_DEPS.some((s) => d.startsWith(s)))) {
      skipped.push(`${Name}: depende de ${SKIP_DEPS.join('/')} (no instalado)`)
      if (existsSync(dir)) rmSync(dir, { recursive: true, force: true })
      continue
    }
    const repoCat = repoCats.get(Name) ?? 'Components'
    const categories = NAME_CATS[Name] ?? DIR_CATS[repoCat] ?? ['misc']
    const fill = repoCat === 'Backgrounds' || FILL_EXTRA.has(Name)
    const slug = kebab(Name)
    // conservar demo.tsx, props y preview editados a mano en re-importaciones
    const prev = existsSync(join(dir, 'item.json')) ? (JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')) as ItemInput) : null
    const prevDemo = existsSync(join(dir, 'demo.tsx')) ? readFileSync(join(dir, 'demo.tsx'), 'utf8') : null
    try {
      const r = await importRegistryItem({
        library: LIB,
        url: `${BASE}/r/${entry.name}.json`,
        name,
        title: entry.title ? human(entry.title) : human(Name),
        description: entry.description ?? '',
        categories,
        tags: ['react-bits', repoCat.toLowerCase()],
        sourceUrl: `${BASE}/${repoCatSlug(repoCat)}/${slug}`,
        license: LICENSE,
        preview: fill ? { height: 420, layout: 'fill', theme: 'both' } : { height: 360, layout: 'centered', theme: 'both' },
        force,
      })
      if (r.skipped) continue
      const itemPath = join(dir, 'item.json')
      const item = JSON.parse(readFileSync(itemPath, 'utf8')) as ItemInput
      const pp = postProcess(dir, item)
      if (!pp.ok) {
        skipped.push(`${Name}: ${pp.reason}`)
        rmSync(dir, { recursive: true, force: true })
        continue
      }
      for (const i of pp.icons ?? []) if (!HUGE_TO_LUCIDE[i]) missingIcons.add(i)
      if (prev) {
        item.defaultProps = prev.defaultProps ?? {}
        item.status = prev.status ?? 'untested'
        if (prev.smokeError) item.smokeError = prev.smokeError
      }
      applyEnrichment(dir, item)
      if (prevDemo) {
        writeFileSync(join(dir, 'demo.tsx'), prevDemo)
        item.demo = 'demo.tsx'
      }
      writeFileSync(itemPath, JSON.stringify(item, null, 2) + '\n')
      added++
      console.log(`+ ${LIB}/${name}`)
    } catch (e) {
      skipped.push(`${Name}: ${String((e as Error).message)}`)
      console.error(`✖ ${Name}: ${String(e)}`)
    }
  }
  console.log(`\n${added} importados · ${skipped.length} saltados`)
  if (skipped.length) console.log('Saltados:\n  - ' + skipped.join('\n  - '))
  if (missingIcons.size) console.log('Íconos hugeicons sin mapeo (→ Circle):', [...missingIcons].join(', '))
}

function repoCatSlug(c: string) {
  return (
    { Animations: 'animations', Backgrounds: 'backgrounds', Components: 'components', Micro: 'micro', TextAnimations: 'text-animations' }[c] ??
    'components'
  )
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
