/**
 * Maqueta animada del canvas para el video de ayuda (1280×720). Dibuja el estado que da `stateAt` (timeline.ts):
 * cabecera, panel de bloques, lienzo, panel de propiedades, cursor, cámara, menús, código, exportación y terminal.
 * No tiene estado propio: el mismo `t` produce siempre el mismo cuadro, así el reproductor puede saltar libremente.
 */
import { memo, type ReactNode } from 'react'
import { AnimatePresence, LayoutGroup, motion, type Transition } from 'motion/react'
import {
  Code2,
  Copy,
  Download,
  FolderOpen,
  HelpCircle,
  Layers,
  LayoutTemplate,
  Monitor,
  MousePointer2,
  Package,
  PanelLeft,
  PanelRight,
  Redo2,
  Search,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Undo2,
  Wrench,
  X,
} from '@/components/icons'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { HERO_DEFAULT, POS, STAGE, THUMBS, TYPE_MS, typed, type Block, type Caption, type Chapter, type StageState } from './timeline'

const thumb = (id: string) => `${import.meta.env.BASE_URL}thumbs/${id}.webp`
const EASE = [0.22, 1, 0.36, 1] as const
const spring: Transition = { type: 'spring', stiffness: 260, damping: 30 }

type Props = {
  state: StageState
  local: number
  chapter: Chapter
  chapterIndex: number
  chapterCount: number
  caption: Caption | null
  /** salto en la línea de tiempo: sin transiciones */
  instant: boolean
  outro?: ReactNode
}

export const Stage = memo(function Stage({ state: s, local, chapter, chapterIndex, chapterCount, caption, instant, outro }: Props) {
  const t = (tr: Transition): Transition => (instant ? { duration: 0 } : tr)
  const { fx, fy, z } = s.camera
  const pressed = s.press != null && local - s.press >= 0 && local - s.press < 180
  const searching = typed(s.query, local, TYPE_MS.query)

  return (
    <div className="relative overflow-hidden bg-background text-foreground select-none" style={{ width: STAGE.w, height: STAGE.h }}>
      <motion.div
        className="absolute inset-0 origin-top-left"
        animate={{ x: STAGE.w / 2 - fx * z, y: STAGE.h / 2 - fy * z, scale: z }}
        transition={t({ duration: 1.1, ease: EASE })}
      >
        <EditorHeader s={s} />
        <LeftNav nav={s.nav} instant={instant} />
        <Drawer s={s} local={local} searching={searching} instant={instant} />
        <CanvasArea s={s} local={local} instant={instant} />
        <RightPanel s={s} local={local} />

        {/* zona destacada */}
        <AnimatePresence>
          {s.spot && (
            <motion.div
              key="spot"
              className="pointer-events-none absolute rounded-xl ring-4 ring-primary/50"
              style={{ left: s.spot.x + 4, top: s.spot.y + 4, width: s.spot.w - 8, height: s.spot.h - 8 }}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: [0.4, 1, 0.4], scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 1.4, repeat: Infinity }, scale: { duration: 0.4 } }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>{s.hover && <LivePreview key="live" s={s} local={local} />}</AnimatePresence>
        <AnimatePresence>{s.menu === 'templates' && <TemplatesMenu key="tpl" />}</AnimatePresence>
        <AnimatePresence>{s.code && <CodePanel key="code" at={s.code.at} local={local} />}</AnimatePresence>
        <AnimatePresence>{s.exporting && <ExportDialog key="exp" at={s.exporting.at} local={local} />}</AnimatePresence>
        <AnimatePresence>{s.terminal && <TerminalPanel key="term" at={s.terminal.at} local={local} />}</AnimatePresence>

        {/* cursor (dentro de la cámara: el zoom también lo agranda) */}
        <motion.div
          className="pointer-events-none absolute top-0 left-0 z-50"
          animate={{ x: s.cursor.x, y: s.cursor.y }}
          transition={t({ duration: s.dur, ease: EASE })}
        >
          <AnimatePresence>
            {s.ghost && (
              <motion.div
                key={s.ghost.label}
                className="absolute top-5 left-4 w-44 overflow-hidden rounded-lg border-2 border-primary bg-card shadow-2xl"
                initial={{ opacity: 0, scale: 0.8, rotate: 0 }}
                animate={{ opacity: 0.95, scale: 1, rotate: -4 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={t(spring)}
              >
                {s.ghost.thumb && <img src={thumb(s.ghost.thumb)} alt="" className="h-20 w-full object-cover object-top" draggable={false} />}
                <div className="px-2.5 py-1.5 text-[13px] font-medium">{s.ghost.label}</div>
              </motion.div>
            )}
          </AnimatePresence>
          {s.press != null && local - s.press >= 0 && local - s.press < 650 && (
            <motion.span
              key={s.press}
              className="absolute -top-5 -left-5 size-10 rounded-full border-2 border-primary bg-primary/20"
              initial={{ scale: 0.2, opacity: 0.9 }}
              animate={{ scale: 1.6, opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          )}
          <motion.div animate={{ scale: pressed ? 0.82 : 1 }} transition={{ duration: 0.12 }} className="origin-top-left">
            <MousePointer2 className="size-7 fill-white text-zinc-900 drop-shadow-[0_3px_6px_rgb(0_0_0/0.35)]" strokeWidth={1.6} />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* capítulo (fuera de la cámara: no se agranda con el zoom) */}
      {!s.intro && !s.outro && (
        <AnimatePresence mode="wait">
          <motion.div
            key={chapter.id}
            className="absolute top-[74px] left-[316px] z-[60] flex items-center gap-2.5 rounded-full border bg-background/90 py-1.5 pr-4 pl-1.5 shadow-lg backdrop-blur"
            initial={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <span className="grid size-7 place-items-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground tabular-nums">{chapterIndex}</span>
            <span className="text-[15px] font-semibold tracking-tight">{chapter.title}</span>
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {chapterIndex}/{chapterCount}
            </span>
          </motion.div>
        </AnimatePresence>
      )}

      <AnimatePresence mode="wait">{caption && !s.intro && !s.outro && <CaptionBar key={caption.text} text={caption.text} />}</AnimatePresence>
      <AnimatePresence>{s.intro && <Intro key="intro" />}</AnimatePresence>
      <AnimatePresence>{s.outro && <Outro key="outro">{outro}</Outro>}</AnimatePresence>
    </div>
  )
})

/* ───────────── cabecera ───────────── */

function HeaderButton({ left, w, children, primary, outline, active }: { left: number; w: number; children: ReactNode; primary?: boolean; outline?: boolean; active?: boolean }) {
  return (
    <div
      className={cn(
        'absolute top-[14px] flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium',
        primary ? 'bg-primary text-primary-foreground shadow-sm' : outline ? 'border bg-card' : 'text-muted-foreground',
        active && 'bg-accent text-foreground',
      )}
      style={{ left, width: w }}
    >
      {children}
    </div>
  )
}

function EditorHeader({ s }: { s: StageState }) {
  const t = useT()
  return (
    <div className="absolute inset-x-0 top-0 h-[60px] border-b bg-background">
      <div className="absolute top-[18px] left-[76px] flex gap-2 text-muted-foreground">
        <PanelLeft className="size-5" />
        <PanelRight className="size-5" />
      </div>
      <div className="absolute top-[17px] left-[372px] text-[17px] font-semibold tracking-tight">{t('pantalla-lienzo.video_escena.mi_proyecto')}</div>
      <div className="absolute top-[20px] left-[478px] flex gap-2 text-muted-foreground/70">
        <Undo2 className="size-4" />
        <Redo2 className="size-4" />
      </div>
      <AnimatePresence>
        {s.saved && (
          <motion.div
            className="absolute top-[18px] left-[528px] rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            ✓ {t('pantalla-lienzo.video_escena.guardado')}
          </motion.div>
        )}
      </AnimatePresence>
      <HeaderButton left={610} w={72}>
        <HelpCircle className="size-3.5" /> {t('pantalla-lienzo.comun.ayuda')}
      </HeaderButton>
      <HeaderButton left={690} w={84}>
        <FolderOpen className="size-3.5" /> {t('pantalla-lienzo.comun.archivo')}
      </HeaderButton>
      <HeaderButton left={782} w={110} active={s.menu === 'templates'}>
        <LayoutTemplate className="size-3.5" /> {t('pantalla-lienzo.header.plantillas')}
      </HeaderButton>
      <HeaderButton left={958} w={86} outline active={!!s.code}>
        <Code2 className="size-3.5" /> {t('pantalla-lienzo.comun.codigo')}
      </HeaderButton>
      <HeaderButton left={1052} w={118} outline>
        <Smartphone className="size-3.5" /> {t('pantalla-lienzo.comun.exportar_expo')}
      </HeaderButton>
      <HeaderButton left={1178} w={90} primary>
        <Download className="size-3.5" /> {t('pantalla-lienzo.comun.exportar')}
      </HeaderButton>
    </div>
  )
}

function LeftNav({ nav, instant }: { nav: StageState['nav']; instant: boolean }) {
  const t = useT()
  const item = (k: 'blocks' | 'outline', icon: ReactNode, label: string, y: number) => (
    <div className={cn('absolute left-0 flex w-[60px] flex-col items-center gap-1 text-[10px] font-medium', nav === k ? 'text-enlace' : 'text-muted-foreground')} style={{ top: y - 22 }}>
      {icon}
      {label}
    </div>
  )
  return (
    <div className="absolute top-[60px] bottom-0 left-0 w-[60px] border-r bg-background">
      <motion.div className="absolute right-0 w-[3px] rounded-full bg-primary" animate={{ top: (nav === 'blocks' ? POS.nav.blocks.y : POS.nav.outline.y) - 60 - 26 }} style={{ height: 52 }} transition={instant ? { duration: 0 } : spring} />
      {item('blocks', <Wrench className="size-5" />, t('pantalla-lienzo.comun.bloques'), POS.nav.blocks.y - 60)}
      {item('outline', <Layers className="size-5" />, t('pantalla-lienzo.comun.estructura'), POS.nav.outline.y - 60)}
    </div>
  )
}

/* ───────────── panel izquierdo ───────────── */

const prims = (): string[] => [tr('pantalla-lienzo.video_escena.seccion'), tr('pantalla-lienzo.video_escena.columnas'), tr('pantalla-lienzo.video_escena.pila'), tr('pantalla-lienzo.comun.texto')]
const LIB_TITLES: Record<string, string> = {
  [THUMBS.heroDusk]: 'Hero 9 · Tailark',
  [THUMBS.heroData]: 'Hero 38 · Watermelon UI',
  [THUMBS.stats]: 'Stats Bento · UI Layouts',
  [THUMBS.features]: 'Features 01 · Eldora UI',
  [THUMBS.pricing]: 'Pricing 3 · SmoothUI',
  [THUMBS.testimonials]: 'Testimonios 1 · Tailark',
}
const BROWSE = [THUMBS.features, THUMBS.pricing, THUMBS.testimonials]

function ResultCard({ id, y, hovered }: { id: string; y: number; hovered: boolean }) {
  return (
    <motion.div
      layout
      className={cn('absolute left-[72px] w-[216px] overflow-hidden rounded-lg border bg-card shadow-xs transition-colors', hovered && 'border-primary shadow-md ring-2 ring-primary/30')}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, top: y - 50 }}
      exit={{ opacity: 0 }}
      transition={spring}
      style={{ height: 100 }}
    >
      <img src={thumb(id)} alt="" className="h-[68px] w-full border-b object-cover object-top" draggable={false} />
      <div className="truncate px-2.5 pt-1 text-[12px] font-medium">{LIB_TITLES[id]}</div>
    </motion.div>
  )
}

function outlineRows(blocks: Block[]) {
  const label = (b: Block) => (b.kind === 'section' ? tr('pantalla-lienzo.video_escena.seccion') : b.kind === 'heading' ? `${tr('pantalla-lienzo.comun.texto')} · ${b.label}` : b.kind === 'hero' ? 'Hero 38' : b.kind === 'navbar' ? 'Navbar' : (LIB_TITLES[b.thumb ?? ''] ?? tr('pantalla-lienzo.video_escena.bloque')).split(' · ')[0])
  return blocks.map((b) => ({ id: b.id, label: label(b), depth: b.in ? 1 : 0 }))
}

function Drawer({ s, local, searching, instant }: { s: StageState; local: number; searching: string; instant: boolean }) {
  const t = useT()
  const typing = s.query && searching.length < s.query.text.length && local >= s.query.at
  return (
    <div className="absolute top-[60px] bottom-0 left-[60px] w-[240px] overflow-hidden border-r bg-sidebar/50">
      <div className={cn('absolute top-[20px] left-[12px] flex h-8 w-[216px] items-center gap-2 rounded-md border bg-background px-2.5 text-[13px] transition-opacity', s.nav === 'outline' && 'opacity-0')}>
        <Search className="size-3.5 text-muted-foreground" />
        {searching ? (
          <span>
            {searching}
            {typing && <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-foreground" />}
          </span>
        ) : (
          <span className="truncate whitespace-nowrap text-muted-foreground">{t('pantalla-lienzo.video_escena.buscar', { n: '9.644' })}</span>
        )}
      </div>
      <div className="absolute inset-0 -top-[60px] -left-[60px]">
        <AnimatePresence mode="popLayout">
          {s.nav === 'outline' ? (
            <motion.div key="outline" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={instant ? { duration: 0 } : { duration: 0.3 }}>
              <div className="absolute top-[100px] left-[72px] text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{t('pantalla-lienzo.video_escena.estructura_pagina')}</div>
              <LayoutGroup>
                {outlineRows(s.blocks).map((r, k) => (
                  <motion.div
                    key={r.id}
                    layout
                    transition={instant ? { duration: 0 } : spring}
                    className="absolute flex h-7 w-[216px] items-center gap-2 rounded-md border bg-background px-2 text-[12px]"
                    style={{ top: POS.outlineRow(k).y - 14, left: 72 + r.depth * 16, width: 216 - r.depth * 16 }}
                  >
                    <Layers className="size-3 text-muted-foreground" />
                    {r.label}
                  </motion.div>
                ))}
              </LayoutGroup>
            </motion.div>
          ) : (
            <motion.div key="blocks" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={instant ? { duration: 0 } : { duration: 0.3 }}>
              <AnimatePresence>
                {!searching && (
                  <motion.div key="prims" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }}>
                    <div className="absolute top-[118px] left-[72px] text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{t('pantalla-lienzo.video_escena.layout')}</div>
                    {prims().map((p, k) => (
                      <div key={p} className="absolute flex h-[34px] w-[216px] items-center rounded-md border bg-card px-3 text-[13px] font-medium shadow-xs" style={{ left: 72, top: POS.primitive(k).y - 17 }}>
                        {p}
                        <span className="ml-auto text-muted-foreground/60">⠿</span>
                      </div>
                    ))}
                    <div className="absolute top-[316px] left-[72px] text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">{t('pantalla-lienzo.video_escena.del_libro')}</div>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {(searching ? s.results : BROWSE).map((id, k) => (
                  <ResultCard key={(searching ? 'q-' : 'b-') + id} id={id} y={POS.result(k, !!searching).y} hovered={s.hover === id} />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ───────────── lienzo ───────────── */

const FRAME_W = { desktop: 640, tablet: 400, phone: 232 }

function HeroMock({ s, local, compact }: { s: StageState; local: number; compact?: boolean }) {
  const t = useT()
  const title = s.heroTitle ? typed(s.heroTitle, local, TYPE_MS.title) || ' ' : HERO_DEFAULT
  const typing = s.heroTitle && local >= s.heroTitle.at && title.length < s.heroTitle.text.length
  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-[radial-gradient(120%_90%_at_50%_0%,#3b4fd8_0%,#111a4a_45%,#070b1f_100%)] text-center text-white', compact ? 'px-4 py-6' : 'px-8 py-9')}>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <AnimatePresence>
        {s.badge && (
          <motion.div className="relative mx-auto mb-2 w-fit rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium" initial={{ opacity: 0, y: -6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>
            ✦ {t('pantalla-lienzo.video_escena.nuevo')}
          </motion.div>
        )}
      </AnimatePresence>
      <div className={cn('relative mx-auto max-w-[460px] font-semibold tracking-tight', compact ? 'text-[17px] leading-tight' : 'text-[26px] leading-[1.1]')}>
        {title}
        {typing && <span className="ml-0.5 inline-block h-[0.9em] w-0.5 translate-y-0.5 animate-pulse bg-white" />}
      </div>
      <p className={cn('relative mx-auto mt-2 max-w-[380px] text-white/70', compact ? 'text-[10px]' : 'text-[12px]')}>{t('pantalla-lienzo.video_escena.hero_bajada')}</p>
      <motion.div className="relative mx-auto mt-3.5 w-fit rounded-full px-4 py-1.5 text-[12px] font-semibold text-white shadow-lg" animate={{ backgroundColor: s.accent }} transition={{ duration: 0.5 }}>
        {t('pantalla-lienzo.video_escena.empezar_gratis')}
      </motion.div>
    </div>
  )
}

function BlockView({ b, s, local, compact }: { b: Block; s: StageState; local: number; compact: boolean }) {
  const t = useT()
  const selected = s.selected === b.id
  const inner = (() => {
    switch (b.kind) {
      case 'section':
        return (
          <div className={cn('relative min-h-[84px] rounded-lg border-2 border-dashed p-3 pt-6 transition-colors', s.drop === 'section' ? 'border-primary bg-primary/5' : 'border-border')}>
            <span className="absolute top-1.5 left-2 rounded bg-muted px-1.5 text-[9px] font-medium text-muted-foreground">{t('pantalla-lienzo.video_escena.seccion')}</span>
            <AnimatePresence>
              {s.blocks
                .filter((c) => c.in === b.id)
                .map((c) => (
                  <motion.div key={c.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('font-semibold tracking-tight', compact ? 'text-base' : 'text-xl')}>
                    {c.label}
                  </motion.div>
                ))}
            </AnimatePresence>
            {s.drop === 'section' && <div className="mt-1 h-1 rounded-full bg-primary" />}
          </div>
        )
      case 'hero':
        return <HeroMock s={s} local={local} compact={compact} />
      case 'navbar':
        return (
          <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-[11px]">
            <span className="size-4 rounded bg-foreground" />
            <b className="text-[12px]">Acme</b>
            {!compact && (
              <span className="ml-auto flex gap-3 text-muted-foreground">
                <span>{t('pantalla-lienzo.video_escena.producto')}</span>
                <span>{t('pantalla-lienzo.video_escena.precios')}</span>
                <span>{t('pantalla-lienzo-2.video_escena.blog')}</span>
              </span>
            )}
            <span className={cn('rounded-md bg-foreground px-2 py-0.5 text-background', compact && 'ml-auto')}>{t('pantalla-lienzo.comun.entrar')}</span>
          </div>
        )
      case 'image':
        return <img src={thumb(b.thumb!)} alt="" draggable={false} className="w-full rounded-lg border object-cover object-top" style={{ height: compact ? (b.h ?? 200) * 0.75 : b.h }} />
      default:
        return null
    }
  })()
  return (
    <motion.div layout="position" initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring} className="relative">
      {inner}
      <AnimatePresence>
        {selected && (
          <motion.div className="pointer-events-none absolute -inset-1 rounded-xl ring-2 ring-primary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute -top-3 right-2 flex items-center gap-2 rounded-md bg-zinc-900 px-2 py-1 text-[10px] font-medium text-white shadow-lg">
              Hero 38 · Watermelon UI
              <Copy className="size-3 text-white/60" />
              <Trash2 className="size-3 text-white/60" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function CanvasArea({ s, local, instant }: { s: StageState; local: number; instant: boolean }) {
  const t = useT()
  const w = FRAME_W[s.device]
  const compact = s.device !== 'desktop'
  const roots = s.blocks.filter((b) => !b.in)
  const vb = (k: keyof typeof POS.viewport, icon: ReactNode) => (
    <div className={cn('absolute top-[70px] grid size-8 place-items-center rounded-md text-muted-foreground', s.device === k && 'bg-primary/15 text-enlace ring-1 ring-primary/40')} style={{ left: POS.viewport[k].x - 16 }}>
      {icon}
    </div>
  )
  return (
    <div className="absolute top-[60px] bottom-0 left-[300px] w-[700px] bg-muted/40">
      <div className="absolute inset-0 -top-[60px] -left-[300px]">
        {vb('phone', <Smartphone className="size-4" />)}
        {vb('tablet', <Tablet className="size-4" />)}
        {vb('desktop', <Monitor className="size-4" />)}
        <div className="absolute top-[77px] left-[724px] text-[12px] text-muted-foreground">{s.device === 'desktop' ? '92 %' : '100 %'}</div>
        <motion.div
          className={cn('absolute top-[116px] overflow-hidden border bg-background shadow-xl', s.device === 'phone' && 'border-[7px] border-zinc-900 dark:border-zinc-700')}
          animate={{ width: w, left: 650 - w / 2, height: s.device === 'phone' ? 520 : 588, borderRadius: s.device === 'phone' ? 34 : s.device === 'tablet' ? 18 : 10 }}
          transition={instant ? { duration: 0 } : { duration: 0.7, ease: EASE }}
        >
          {s.device === 'phone' && <div className="absolute top-2 left-1/2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-zinc-900" />}
          <motion.div className={cn('flex flex-col gap-3', compact ? 'p-3 pt-7' : 'p-4')} animate={{ y: -s.scroll * 330 }} transition={instant ? { duration: 0 } : { duration: 1.6, ease: EASE }}>
            <AnimatePresence mode="popLayout">
              {roots.map((b) => (
                <BlockView key={b.id} b={b} s={s} local={local} compact={compact} />
              ))}
            </AnimatePresence>
            <AnimatePresence>
              {s.drop === 'root' && (
                <motion.div
                  key="drop"
                  className="grid h-16 place-items-center rounded-lg border-2 border-dashed border-primary bg-primary/5 text-[12px] font-medium text-enlace"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 64 }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  {t('pantalla-lienzo.video_escena.suelta_aqui')}
                </motion.div>
              )}
            </AnimatePresence>
            {!roots.length && !s.drop && <div className="grid h-[480px] place-items-center text-[13px] text-muted-foreground">{t('pantalla-lienzo.video_escena.arrastra_bloque')}</div>}
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}

/* ───────────── panel derecho ───────────── */

function RightPanel({ s, local }: { s: StageState; local: number }) {
  const t = useT()
  const sel = s.selected === 'h1'
  const title = s.heroTitle ? typed(s.heroTitle, local, TYPE_MS.title) : HERO_DEFAULT
  const typing = s.heroTitle && local >= s.heroTitle.at && title.length < s.heroTitle.text.length
  return (
    <div className="absolute top-[60px] right-0 bottom-0 w-[280px] border-l bg-background">
      <div className="flex h-[52px] items-center gap-1.5 border-b px-4 text-[14px] font-semibold">
        {sel ? (
          <>
            <span className="text-enlace">{t('pantalla-lienzo.video_escena.pagina')}</span> <span className="text-muted-foreground">›</span> Hero 38
          </>
        ) : (
          t('pantalla-lienzo.video_escena.pagina')
        )}
      </div>
      <AnimatePresence mode="wait">
        {sel ? (
          <motion.div key="hero" className="absolute inset-x-0 top-[52px]" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <p className="absolute top-[52px] left-4 text-[12px] font-medium text-muted-foreground">{t('pantalla-lienzo.comun.titulo')}</p>
            <div className={cn('absolute top-[70px] left-4 flex h-[30px] w-[248px] items-center overflow-hidden rounded-md border bg-card px-2.5 text-[12px] whitespace-nowrap', typing && 'border-primary ring-2 ring-primary/25')}>
              {title}
              {typing && <span className="ml-px inline-block h-3.5 w-px animate-pulse bg-foreground" />}
            </div>
            <p className="absolute top-[130px] left-4 text-[12px] font-medium text-muted-foreground">{t('pantalla-lienzo.video_escena.color_boton')}</p>
            <div className="absolute top-[152px] left-[25px] flex gap-2">
              {['#f97316', '#14b8a6', '#6366f1', '#e11d48'].map((c) => (
                <span key={c} className={cn('size-[22px] rounded-md border-2 border-background shadow-sm', s.accent === c && 'ring-2 ring-foreground')} style={{ background: c }} />
              ))}
            </div>
            <p className="absolute top-[216px] left-4 text-[12px] font-medium text-muted-foreground">{t('pantalla-lienzo.video_escena.mostrar_insignia')}</p>
            <motion.div className="absolute top-[218px] left-[222px] h-5 w-9 rounded-full" animate={{ backgroundColor: s.badge ? 'var(--color-primary)' : 'var(--color-muted)' }}>
              <motion.span className="absolute top-0.5 size-4 rounded-full bg-white shadow" animate={{ left: s.badge ? 18 : 2 }} transition={spring} />
            </motion.div>
            <p className="absolute top-[268px] left-4 text-[12px] font-medium text-muted-foreground">{t('pantalla-lienzo.inspector.alineacion')}</p>
            <div className="absolute top-[288px] left-4 flex w-[248px] overflow-hidden rounded-md border text-[11px]">
              {([
                ['Izquierda', t('pantalla-lienzo.video_escena.izquierda')],
                ['Centro', t('pantalla-lienzo.inspector.centro')],
                ['Derecha', t('pantalla-lienzo.video_escena.derecha')],
              ] as const).map(([v, etiqueta]) => (
                <span key={v} className={cn('flex-1 py-1 text-center', v === 'Centro' && 'bg-accent font-medium')}>
                  {etiqueta}
                </span>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="page" className="p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="text-[12px] font-medium text-muted-foreground">{t('pantalla-lienzo.video_escena.titulo_pagina')}</p>
            <div className="mt-1.5 h-[30px] rounded-md border bg-card" />
            <p className="mt-6 text-[12px] text-muted-foreground">{t('pantalla-lienzo.video_escena.selecciona_bloque')}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ───────────── capas flotantes ───────────── */

function LivePreview({ s, local }: { s: StageState; local: number }) {
  const t = useT()
  return (
    <motion.div
      className="absolute top-[200px] left-[310px] z-40 w-[460px] overflow-hidden rounded-2xl border bg-popover shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)]"
      initial={{ opacity: 0, x: -20, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -10, scale: 0.97 }}
      transition={spring}
    >
      <div className="p-3">
        <HeroMock s={{ ...s, heroTitle: null, badge: false }} local={local} />
      </div>
      <div className="flex items-center justify-between border-t px-4 py-2.5">
        <div>
          <p className="text-[13px] font-semibold">Hero 38</p>
          <p className="text-[11px] text-muted-foreground">Watermelon UI · MIT</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <motion.span className="size-1.5 rounded-full bg-emerald-500" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
          {t('pantalla-lienzo.video_escena.en_vivo')}
        </span>
      </div>
    </motion.div>
  )
}

function TemplatesMenu() {
  const t = useT()
  const items = [
    ['Landing', t('pantalla-lienzo.video_escena.landing_desc')],
    ['Dashboard', t('pantalla-lienzo.video_escena.dashboard_desc')],
    ['Login', t('pantalla-lienzo.video_escena.login_desc')],
    [t('pantalla-lienzo.video_escena.perfil_movil'), t('pantalla-lienzo.video_escena.perfil_desc')],
  ]
  return (
    <motion.div
      className="absolute top-[52px] left-[748px] z-40 w-[280px] overflow-hidden rounded-xl border bg-popover p-1.5 shadow-2xl"
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2 }}
    >
      {items.map(([a, b], k) => (
        <div key={a} className={cn('flex h-[46px] items-center gap-2.5 rounded-lg px-2.5', k === 0 && 'bg-accent')}>
          <LayoutTemplate className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-[13px] leading-4 font-medium">{a}</p>
            <p className="truncate text-[11px] text-muted-foreground">{b}</p>
          </div>
        </div>
      ))}
    </motion.div>
  )
}

const CODE: [string, string][] = [
  ['k', "import { Navbar } from './components/puzel/navbar'"],
  ['k', "import { DuskHero9 } from './components/tailark/dusk-hero-section-9'"],
  ['k', "import { Features01 } from './components/eldora-ui/features-01'"],
  ['k', "import { Pricing3 } from './components/smoothui/pricing-3'"],
  ['k', "import { DuskTestimonials1 } from './components/tailark/dusk-testimonials-1'"],
  ['', ''],
  ['f', 'export default function Page() {'],
  ['p', '  return ('],
  ['t', '    <main className="min-h-screen bg-background">'],
  ['t', '      <Navbar brand="Acme" />'],
  ['t', '      <DuskHero9 />'],
  ['t', '      <Features01 />'],
  ['t', '      <Pricing3 />'],
  ['t', '      <DuskTestimonials1 />'],
  ['t', '    </main>'],
  ['p', '  )'],
  ['f', '}'],
]
const CODE_COLOR: Record<string, string> = { k: 'text-sky-300', f: 'text-violet-300', p: 'text-zinc-300', t: 'text-amber-200', '': '' }

function CodePanel({ at, local }: { at: number; local: number }) {
  const t = useT()
  const shown = Math.max(0, Math.floor((local - at - 300) / 110))
  return (
    <motion.div
      className="absolute top-[124px] left-[316px] z-40 h-[576px] w-[668px] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 font-mono text-[12.5px] text-zinc-100 shadow-2xl"
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20 }}
      transition={spring}
    >
      <div className="flex h-11 items-center gap-2 border-b border-zinc-800 px-4 font-sans text-[13px]">
        <Code2 className="size-4 text-zinc-400" /> page.tsx
        <span className="ml-2 rounded bg-emerald-500/15 px-1.5 text-[10px] text-emerald-400">{t('pantalla-lienzo.video_escena.tsx_listo')}</span>
        <X className="ml-auto size-4 text-zinc-400" />
      </div>
      <div className="p-4 leading-6">
        {CODE.slice(0, shown).map(([c, line], k) => (
          <motion.div key={k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-4">
            <span className="w-5 text-right text-zinc-600 tabular-nums">{k + 1}</span>
            <span className={CODE_COLOR[c]}>{line || ' '}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

const exportSteps = (): string[] => [
  tr('pantalla-lienzo.video_escena.paso_resolviendo'),
  tr('pantalla-lienzo.video_escena.paso_copiando'),
  tr('pantalla-lienzo.video_escena.paso_generando'),
  tr('pantalla-lienzo.video_escena.paso_comprimiendo'),
]

function ExportDialog({ at, local }: { at: number; local: number }) {
  const t = useT()
  const p = Math.min(1, Math.max(0, (local - at - 700) / 2200))
  const done = local - at > 3000
  return (
    <motion.div className="absolute inset-0 z-40 grid place-items-center bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="w-[500px] overflow-hidden rounded-2xl border bg-popover shadow-2xl" initial={{ y: 30, scale: 0.95 }} animate={{ y: 0, scale: 1 }} transition={spring}>
        <div className="border-b px-5 py-4">
          <p className="text-[16px] font-semibold">{t('pantalla-lienzo.video_escena.exportar_proyecto')}</p>
          <p className="text-[12px] text-muted-foreground">{t('pantalla-lienzo.video_escena.exportar_bajada')}</p>
        </div>
        <div className="space-y-2 px-5 py-4">
          {[
            [t('pantalla-lienzo.video_escena.opcion_vite'), 'npm install && npm run dev', true],
            [t('pantalla-lienzo.video_escena.opcion_expo'), t('pantalla-lienzo.video_escena.opcion_expo_desc'), false],
            [t('pantalla-lienzo.video_escena.opcion_codigo'), t('pantalla-lienzo.video_escena.opcion_codigo_desc'), false],
          ].map(([a, b, on]) => (
            <div key={a as string} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2', on && 'border-primary bg-primary/5')}>
              <Package className={cn('size-4', on ? 'text-enlace' : 'text-muted-foreground')} />
              <div>
                <p className="text-[13px] font-medium">{a}</p>
                <p className="text-[11px] text-muted-foreground">{b}</p>
              </div>
              {on && <span className="ml-auto size-3.5 rounded-full border-4 border-primary" />}
            </div>
          ))}
          <div className="pt-2">
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <motion.div className="h-full rounded-full bg-primary" style={{ width: `${p * 100}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">{done ? t('pantalla-lienzo.comun.listo') : exportSteps()[Math.min(exportSteps().length - 1, Math.floor(p * exportSteps().length))]}</p>
          </div>
          <AnimatePresence>
            {done && (
              <motion.div className="flex items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 shadow-sm" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
                <motion.span className="grid size-8 place-items-center rounded-lg bg-primary/15 text-enlace" animate={{ y: [0, 3, 0] }} transition={{ duration: 0.8, repeat: Infinity }}>
                  <Download className="size-4" />
                </motion.span>
                <div>
                  <p className="text-[13px] font-semibold">mi-proyecto.zip</p>
                  <p className="text-[11px] text-muted-foreground">{t('pantalla-lienzo.video_escena.descargado')}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}

const TERM: { cmd?: string; out?: string; ok?: boolean }[] = [
  { cmd: 'unzip mi-proyecto.zip && cd mi-proyecto' },
  { cmd: 'npm install' },
  { out: 'added 184 packages in 6s' },
  { cmd: 'npm run dev' },
  { out: 'VITE v8.0  ready in 412 ms' },
  { out: '➜  Local:   http://localhost:5173/', ok: true },
]

function TerminalPanel({ at, local }: { at: number; local: number }) {
  const t = useT()
  const elapsed = local - at - 300
  let budget = elapsed
  return (
    <motion.div
      className="absolute top-[300px] left-[330px] z-40 h-[300px] w-[640px] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 font-mono text-[13px] text-zinc-100 shadow-2xl"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={spring}
    >
      <div className="flex h-9 items-center gap-2 border-b border-zinc-800 px-3 font-sans text-[12px] text-zinc-400">
        <span className="size-2.5 rounded-full bg-red-500/80" />
        <span className="size-2.5 rounded-full bg-amber-400/80" />
        <span className="size-2.5 rounded-full bg-emerald-500/80" />
        <Terminal className="ml-2 size-3.5" /> {t('pantalla-lienzo.comun.terminal')}
      </div>
      <div className="space-y-1 p-4">
        {TERM.map((l, k) => {
          if (budget <= 0) return null
          const text = l.cmd ?? l.out ?? ''
          const chars = l.cmd ? Math.min(text.length, Math.floor(budget / 28)) : text.length
          budget -= l.cmd ? text.length * 28 + 350 : 550
          return (
            <div key={k} className={cn(l.out && 'text-zinc-400', l.ok && 'font-semibold text-emerald-400')}>
              {l.cmd && <span className="text-emerald-400">$ </span>}
              {text.slice(0, chars)}
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

/* ───────────── subtítulos, intro y cierre ───────────── */

/** **negrita** resaltada y `código` en mono. */
function rich(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, k) =>
    part.startsWith('**') ? (
      <b key={k} className="font-semibold text-amber-300">
        {part.slice(2, -2)}
      </b>
    ) : part.startsWith('`') ? (
      <code key={k} className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[0.85em]">
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={k}>{part}</span>
    ),
  )
}

function CaptionBar({ text }: { text: string }) {
  return (
    <motion.div
      className="absolute bottom-7 left-1/2 z-[60] max-w-[920px] -translate-x-1/2 rounded-2xl bg-zinc-950/85 px-7 py-3.5 text-center text-[22px] leading-snug font-medium text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md"
      initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      {rich(text)}
    </motion.div>
  )
}

const FLOAT = [THUMBS.heroDusk, THUMBS.pricing, THUMBS.features, THUMBS.testimonials, THUMBS.stats, THUMBS.heroData]

function Backdrop() {
  return (
    <>
      <div className="absolute inset-0 bg-zinc-950 bg-[radial-gradient(60%_60%_at_20%_20%,rgb(249_115_22/0.35),transparent_60%),radial-gradient(50%_60%_at_85%_80%,rgb(99_102_241/0.4),transparent_60%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_70%_at_50%_50%,black,transparent)]" />
    </>
  )
}

function Intro() {
  const t = useT()
  const title = t('pantalla-lienzo.video_escena.intro_titulo')
  return (
    <motion.div className="absolute inset-0 z-[70] overflow-hidden text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.06, filter: 'blur(12px)' }} transition={{ duration: 0.6 }}>
      <Backdrop />
      {FLOAT.map((id, k) => {
        const left = [6, 72, 2, 78, 40, 64][k]!
        const top = [10, 6, 58, 56, 74, 34][k]!
        return (
          <motion.img
            key={id}
            src={thumb(id)}
            alt=""
            draggable={false}
            className="absolute w-[260px] rounded-xl border border-white/10 shadow-2xl"
            style={{ left: `${left}%`, top: `${top}%` }}
            initial={{ opacity: 0, y: 60, rotate: k % 2 ? 6 : -6, scale: 0.8 }}
            animate={{ opacity: 0.5, y: [0, -14, 0], rotate: k % 2 ? 4 : -4, scale: 1 }}
            transition={{ opacity: { delay: 0.2 + k * 0.12, duration: 0.8 }, scale: { delay: 0.2 + k * 0.12, duration: 0.8 }, y: { duration: 5 + k, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 1 } }}
          />
        )
      })}
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <motion.div className="mx-auto mb-5 w-fit rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[14px] font-medium backdrop-blur" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            {t('pantalla-lienzo.video_escena.intro_guia')}
          </motion.div>
          <h1 className="font-serif text-[84px] leading-none font-semibold tracking-tight">
            {title.split('').map((ch, k) => (
              <motion.span key={k} className="inline-block" initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.5 + k * 0.04, duration: 0.6, ease: EASE }}>
                {ch === ' ' ? '\u00a0' : ch}
              </motion.span>
            ))}
          </h1>
          <motion.p className="mx-auto mt-5 max-w-[640px] text-[22px] text-white/75" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.6 }}>
            {t('pantalla-lienzo.video_escena.intro_bajada', { n: '9.644' })}
          </motion.p>
          <div className="mt-7 flex justify-center gap-3">
            {[t('pantalla-lienzo.video_escena.arrastra'), t('pantalla-lienzo.video_escena.edita'), t('pantalla-lienzo.video_escena.prueba'), t('pantalla-lienzo.video_escena.exporta')].map((w, k) => (
              <motion.span key={w} className="rounded-full bg-white px-4 py-1.5 text-[15px] font-semibold text-zinc-900" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.8 + k * 0.15, type: 'spring', stiffness: 400, damping: 18 }}>
                {k + 1}. {w}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function Outro({ children }: { children?: ReactNode }) {
  const t = useT()
  const done = [
    t('pantalla-lienzo.video_escena.hecho_arrastra'),
    t('pantalla-lienzo.video_escena.hecho_encuentra'),
    t('pantalla-lienzo.video_escena.hecho_edita'),
    t('pantalla-lienzo.video_escena.hecho_ordena'),
    t('pantalla-lienzo.video_escena.hecho_pantalla'),
    t('pantalla-lienzo.header.plantillas'),
    t('pantalla-lienzo.video_escena.hecho_codigo'),
  ]
  return (
    <motion.div className="absolute inset-0 z-[70] overflow-hidden text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <Backdrop />
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <motion.h2 className="font-serif text-[64px] font-semibold tracking-tight" initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.7, ease: EASE }}>
            {t('pantalla-lienzo.video_escena.outro_titulo')}
          </motion.h2>
          <div className="mx-auto mt-6 grid max-w-[760px] grid-cols-2 gap-x-10 gap-y-2.5 text-left text-[18px]">
            {done.map((d, k) => (
              <motion.div key={d} className="flex items-center gap-3" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + k * 0.1 }}>
                <motion.span className="grid size-6 place-items-center rounded-full bg-emerald-500 text-[13px] font-bold" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 + k * 0.1, type: 'spring', stiffness: 500, damping: 15 }}>
                  ✓
                </motion.span>
                {d}
              </motion.div>
            ))}
          </div>
          <motion.div className="mt-9" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}>
            {children}
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
