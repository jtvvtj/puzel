/**
 * Guion del video de ayuda del canvas. Todo el video es una función pura del tiempo: cada capítulo parte del estado
 * final del anterior y aplica sus «beats» (cambios de estado en un instante). Así se puede pausar, adelantar o
 * retroceder a cualquier punto y la maqueta (Stage.tsx) queda exactamente igual que si se hubiera visto de corrido.
 *
 * Coordenadas en px de un escenario de 1280×720 (luego se escala para caber).
 */
import { t } from '@/lib/idioma'

export const STAGE = { w: 1280, h: 720 }

/** Miniaturas reales del libro que aparecen en el video. */
export const THUMBS = {
  heroDusk: 'tailark/dusk-hero-section-9',
  heroData: 'watermelon/hero-38',
  features: 'eldora-ui/features-01',
  pricing: 'smoothui/pricing-3',
  testimonials: 'tailark/dusk-testimonials-1',
  stats: 'ui-layouts/stats-bento',
} as const

/** Posiciones de la maqueta (Stage las usa para dibujar y el guion para mover el cursor). */
export const POS = {
  nav: { blocks: { x: 30, y: 104 }, outline: { x: 30, y: 174 } },
  search: { x: 180, y: 96 },
  /** fila k de bloques base del panel */
  primitive: (k: number) => ({ x: 170, y: 156 + k * 42 }),
  /** tarjeta k de resultados del libro (con búsqueda los resultados suben) */
  result: (k: number, searching: boolean) => ({ x: 180, y: (searching ? 168 : 392) + k * 112 }),
  outlineRow: (k: number) => ({ x: 170, y: 132 + k * 34 }),
  viewport: { phone: { x: 606, y: 86 }, tablet: { x: 646, y: 86 }, desktop: { x: 686, y: 86 } },
  header: {
    help: { x: 646, y: 30 },
    file: { x: 732, y: 30 },
    templates: { x: 837, y: 30 },
    code: { x: 1001, y: 30 },
    expo: { x: 1111, y: 30 },
    export: { x: 1223, y: 30 },
  },
  templateItem: (k: number) => ({ x: 880, y: 104 + k * 46 }),
  field: { title: { x: 1140, y: 196 }, swatch: (k: number) => ({ x: 1036 + k * 30, y: 276 }), toggle: { x: 1236, y: 340 } },
  canvasCenter: { x: 650, y: 360 },
}

export type BlockKind = 'section' | 'heading' | 'hero' | 'navbar' | 'image'
export type Block = { id: string; kind: BlockKind; in?: string; thumb?: string; label?: string; h?: number }

export type Vec = { x: number; y: number }
export type Camera = { fx: number; fy: number; z: number }

export type StageState = {
  cursor: Vec
  /** duración del próximo desplazamiento del cursor (s) */
  dur: number
  /** instante (ms locales) del último clic */
  press: number | null
  camera: Camera
  nav: 'blocks' | 'outline'
  /** texto que se escribe en el buscador desde `at` */
  query: { text: string; at: number } | null
  results: string[]
  hover: string | null
  ghost: { label: string; thumb?: string } | null
  drop: 'root' | 'section' | null
  blocks: Block[]
  selected: string | null
  /** texto del título del hero que se escribe en el panel desde `at` */
  heroTitle: { text: string; at: number } | null
  accent: string
  badge: boolean
  device: 'desktop' | 'tablet' | 'phone'
  menu: 'templates' | null
  scroll: number
  code: { at: number } | null
  exporting: { at: number } | null
  terminal: { at: number } | null
  saved: boolean
  /** anillo que destaca una zona del escenario */
  spot: { x: number; y: number; w: number; h: number } | null
  intro: boolean
  outro: boolean
}

export const HERO_DEFAULT = 'Turn your data into decisions'
export const HERO_EDITED = 'Tu negocio, en una sola página'
export const ACCENTS = ['#f97316', '#14b8a6', '#6366f1', '#e11d48']
export const TYPE_MS = { query: 110, title: 48 }

export const INITIAL: StageState = {
  cursor: { x: 640, y: 420 },
  dur: 0.8,
  press: null,
  camera: { fx: 640, fy: 360, z: 1 },
  nav: 'blocks',
  query: null,
  results: [],
  hover: null,
  ghost: null,
  drop: null,
  blocks: [],
  selected: null,
  heroTitle: null,
  accent: ACCENTS[0]!,
  badge: false,
  device: 'desktop',
  menu: null,
  scroll: 0,
  code: null,
  exporting: null,
  terminal: null,
  saved: false,
  spot: null,
  intro: false,
  outro: false,
}

export type Beat = { at: number; set: Partial<StageState> | ((s: StageState) => Partial<StageState>) }
export type Caption = { at: number; text: string }

export type Chapter = {
  id: string
  title: string
  /** frase corta para la lista de capítulos */
  summary: string
  duration: number
  /** cambios al empezar el capítulo (sobre el estado final del anterior) */
  reset?: Partial<StageState>
  beats: Beat[]
  captions: Caption[]
}

/* ───────────── ayudantes del guion ───────────── */

const move = (at: number, p: Vec, dur = 0.8): Beat => ({ at, set: { cursor: p, dur } })
const click = (at: number, extra: Beat['set'] = {}): Beat => ({
  at,
  set: (s) => ({ press: at, ...(typeof extra === 'function' ? extra(s) : extra) }),
})
const cam = (at: number, fx: number, fy: number, z: number): Beat => ({ at, set: { camera: { fx, fy, z } } })
const set = (at: number, s: Beat['set']): Beat => ({ at, set: s })

const SEARCH_RESULTS = [THUMBS.heroDusk, THUMBS.heroData, THUMBS.stats]
const LANDING: Block[] = [
  { id: 'l-nav', kind: 'navbar' },
  { id: 'l-hero', kind: 'image', thumb: THUMBS.heroDusk, h: 230 },
  { id: 'l-feat', kind: 'image', thumb: THUMBS.features, h: 200 },
  { id: 'l-price', kind: 'image', thumb: THUMBS.pricing, h: 210 },
  { id: 'l-test', kind: 'image', thumb: THUMBS.testimonials, h: 200 },
]

export const CHAPTERS: Chapter[] = [
  {
    id: 'intro',
    get title() { return t('lienzo-ayuda.intro.titulo') },
    get summary() { return t('lienzo-ayuda.intro.resumen') },
    duration: 4800,
    reset: { intro: true },
    beats: [set(4300, { intro: false })],
    captions: [],
  },
  {
    id: 'drag',
    get title() { return t('lienzo-ayuda.drag.titulo') },
    get summary() { return t('lienzo-ayuda.drag.resumen') },
    duration: 10500,
    reset: { intro: false },
    beats: [
      set(200, { spot: { x: 60, y: 64, w: 240, h: 656 } }),
      cam(300, 420, 330, 1.18),
      move(500, POS.primitive(0), 0.9),
      set(1500, { spot: null }),
      click(1700, { ghost: { get label() { return t('pantalla-lienzo.video_escena.seccion') } } }),
      move(1800, { x: 650, y: 250 }, 1.1),
      set(2300, { drop: 'root' }),
      cam(2300, 640, 360, 1),
      click(3200, { ghost: null, drop: null, blocks: [{ id: 's1', kind: 'section' }] }),
      move(3900, POS.primitive(3), 0.9),
      click(5000, { ghost: { get label() { return t('lienzo-bloques.texto') } } }),
      move(5100, { x: 640, y: 222 }, 1.1),
      set(5700, { drop: 'section' }),
      click(6500, (s) => ({ ghost: null, drop: null, blocks: [...s.blocks, { id: 't1', kind: 'heading', in: 's1', label: t('lienzo-ayuda.bienvenidos') }] })),
      set(7400, { saved: true }),
      move(7600, { x: 820, y: 520 }, 1.4),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.drag.dice_1') } },
      { at: 3500, get text() { return t('lienzo-ayuda.drag.dice_2') } },
      { at: 7200, get text() { return t('lienzo-ayuda.drag.dice_3') } },
    ],
  },
  {
    id: 'find',
    get title() { return t('lienzo-ayuda.find.titulo') },
    get summary() { return t('lienzo-ayuda.find.resumen') },
    duration: 12500,
    beats: [
      move(200, POS.search, 0.8),
      cam(400, 330, 300, 1.28),
      click(1100),
      set(1300, { query: { text: 'hero', at: 1300 } }),
      set(1900, { results: SEARCH_RESULTS }),
      move(2500, POS.result(1, true), 0.8),
      set(3300, { hover: THUMBS.heroData }),
      cam(3300, 520, 330, 1.12),
      set(6300, { hover: null }),
      click(6500, { ghost: { label: 'Hero 38', thumb: THUMBS.heroData } }),
      cam(6500, 640, 360, 1),
      move(6600, { x: 650, y: 430 }, 1.2),
      set(7300, { drop: 'root' }),
      click(8200, (s) => ({ ghost: null, drop: null, blocks: [...s.blocks, { id: 'h1', kind: 'hero', thumb: THUMBS.heroData }] })),
      move(9000, { x: 860, y: 610 }, 1.3),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.find.dice_1') } },
      { at: 2400, get text() { return t('lienzo-ayuda.find.dice_2') } },
      { at: 3500, get text() { return t('lienzo-ayuda.find.dice_3') } },
      { at: 6600, get text() { return t('lienzo-ayuda.find.dice_4') } },
    ],
  },
  {
    id: 'edit',
    get title() { return t('lienzo-ayuda.edit.titulo') },
    get summary() { return t('lienzo-ayuda.edit.resumen') },
    duration: 11500,
    beats: [
      move(300, { x: 600, y: 430 }, 0.9),
      click(1300, { selected: 'h1' }),
      cam(2000, 1080, 300, 1.32),
      move(2300, POS.field.title, 0.8),
      click(3200),
      set(3300, { heroTitle: { get text() { return t('lienzo-ayuda.titulo_editado') }, at: 3300 } }),
      move(5000, POS.field.swatch(1), 0.7),
      click(5800, { accent: ACCENTS[1]! }),
      move(6500, POS.field.toggle, 0.6),
      click(7200, { badge: true }),
      cam(7900, 640, 360, 1),
      move(8300, { x: 880, y: 600 }, 1.2),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.edit.dice_1') } },
      { at: 2100, get text() { return t('lienzo-ayuda.edit.dice_2') } },
      { at: 5000, get text() { return t('lienzo-ayuda.edit.dice_3') } },
      { at: 8000, get text() { return t('lienzo-ayuda.edit.dice_4') } },
    ],
  },
  {
    id: 'outline',
    get title() { return t('lienzo-ayuda.outline.titulo') },
    get summary() { return t('lienzo-ayuda.outline.resumen') },
    duration: 8800,
    reset: { selected: null },
    beats: [
      move(200, POS.nav.outline, 0.9),
      click(1100, { nav: 'outline' }),
      move(1700, POS.outlineRow(2), 0.7),
      click(2500, { ghost: { label: 'Hero 38' } }),
      move(2600, { x: POS.outlineRow(0).x, y: POS.outlineRow(0).y - 14 }, 0.9),
      click(3700, (s) => ({ ghost: null, blocks: [...s.blocks.filter((b) => b.id === 'h1'), ...s.blocks.filter((b) => b.id !== 'h1')] })),
      move(5400, POS.nav.blocks, 0.9),
      click(6300, { nav: 'blocks' }),
      move(6800, { x: 760, y: 560 }, 1.2),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.outline.dice_1') } },
      { at: 2500, get text() { return t('lienzo-ayuda.outline.dice_2') } },
    ],
  },
  {
    id: 'devices',
    get title() { return t('lienzo-ayuda.devices.titulo') },
    get summary() { return t('lienzo-ayuda.devices.resumen') },
    duration: 9500,
    beats: [
      cam(200, 650, 120, 1.7),
      move(300, POS.viewport.phone, 0.9),
      click(1300, { device: 'phone' }),
      cam(1700, 640, 360, 1),
      move(3600, POS.viewport.tablet, 0.7),
      click(4400, { device: 'tablet' }),
      move(6300, POS.viewport.desktop, 0.7),
      click(7000, { device: 'desktop' }),
      move(7600, { x: 820, y: 560 }, 1.1),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.devices.dice_1') } },
      { at: 1800, get text() { return t('lienzo-ayuda.devices.dice_2') } },
    ],
  },
  {
    id: 'templates',
    get title() { return t('lienzo-ayuda.templates.titulo') },
    get summary() { return t('lienzo-ayuda.templates.resumen') },
    duration: 9200,
    beats: [
      move(200, POS.header.templates, 0.9),
      click(1100, { menu: 'templates' }),
      move(1600, POS.templateItem(0), 0.7),
      click(2400, { menu: null, blocks: LANDING, selected: null, scroll: 0 }),
      move(3000, { x: 980, y: 640 }, 1),
      set(4400, { scroll: 1 }),
      set(7000, { scroll: 0 }),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.templates.dice_1') } },
      { at: 2600, get text() { return t('lienzo-ayuda.templates.dice_2') } },
    ],
  },
  {
    id: 'export',
    get title() { return t('lienzo-ayuda.export.titulo') },
    get summary() { return t('lienzo-ayuda.export.resumen') },
    duration: 14500,
    beats: [
      move(200, POS.header.code, 0.9),
      click(1100, { code: { at: 1200 } }),
      move(1800, { x: 900, y: 420 }, 1),
      move(4100, { x: 962, y: 132 }, 0.7),
      click(4800, { code: null }),
      move(5200, POS.header.export, 0.8),
      click(6000, { exporting: { at: 6100 } }),
      move(6400, { x: 640, y: 470 }, 1),
      set(9800, { exporting: null, terminal: { at: 9900 } }),
      move(10000, { x: 1040, y: 640 }, 1.2),
    ],
    captions: [
      { at: 0, get text() { return t('lienzo-ayuda.export.dice_1') } },
      { at: 5000, get text() { return t('lienzo-ayuda.export.dice_2') } },
      { at: 9900, get text() { return t('lienzo-ayuda.export.dice_3') } },
    ],
  },
  {
    id: 'outro',
    get title() { return t('lienzo-ayuda.outro.titulo') },
    get summary() { return t('lienzo-ayuda.outro.resumen') },
    duration: 6000,
    reset: { terminal: null, outro: true },
    beats: [],
    captions: [],
  },
]

/* ───────────── motor ───────────── */

export type Timeline = { chapters: Chapter[]; starts: number[]; total: number; startStates: StageState[] }

const apply = (s: StageState, b: Beat): StageState => ({ ...s, ...(typeof b.set === 'function' ? b.set(s) : b.set) })

/** Al pasar de capítulo, lo que se estaba escribiendo o animando por tiempo queda terminado (`at` muy atrás). */
const DONE = -1e9
const settle = (s: StageState): StageState => ({
  ...s,
  query: s.query && { ...s.query, at: DONE },
  heroTitle: s.heroTitle && { ...s.heroTitle, at: DONE },
  code: s.code && { at: DONE },
  exporting: s.exporting && { at: DONE },
  terminal: s.terminal && { at: DONE },
})

function fold(start: StageState, ch: Chapter, until: number): StageState {
  let s: StageState = { ...start, ...ch.reset, press: null }
  for (const b of ch.beats) if (b.at <= until) s = apply(s, b)
  return s
}

export function buildTimeline(chapters: Chapter[] = CHAPTERS): Timeline {
  const starts: number[] = []
  const startStates: StageState[] = []
  let t = 0
  let s = INITIAL
  for (const ch of chapters) {
    for (let k = 1; k < ch.beats.length; k++) if (ch.beats[k]!.at < ch.beats[k - 1]!.at) throw new Error(`beats desordenados en ${ch.id}`)
    starts.push(t)
    startStates.push(s)
    s = settle(fold(s, ch, Infinity))
    t += ch.duration
  }
  return { chapters, starts, total: t, startStates }
}

export function chapterAt(tl: Timeline, t: number): number {
  let k = 0
  for (let i = 0; i < tl.starts.length; i++) if (t >= tl.starts[i]!) k = i
  return k
}

/** Estado de la maqueta en el instante `t` (ms del video completo) y el tiempo local del capítulo. */
export function stateAt(tl: Timeline, t: number): { state: StageState; chapter: number; local: number } {
  const chapter = chapterAt(tl, Math.max(0, Math.min(t, tl.total - 1)))
  const local = t - tl.starts[chapter]!
  return { state: fold(tl.startStates[chapter]!, tl.chapters[chapter]!, local), chapter, local }
}

export function captionAt(ch: Chapter, local: number): Caption | null {
  let c: Caption | null = null
  for (const x of ch.captions) if (x.at <= local) c = x
  return c
}

/** Texto que se está escribiendo: cuántos caracteres van en `local`. */
export const typed = (v: { text: string; at: number } | null, local: number, msPerChar: number) =>
  v ? v.text.slice(0, Math.max(0, Math.min(v.text.length, Math.floor((local - v.at) / msPerChar)))) : ''
