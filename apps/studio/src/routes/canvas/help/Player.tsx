/**
 * Reproductor del video de ayuda: corre el reloj (requestAnimationFrame), escala el escenario de 1280×720 al ancho
 * disponible y ofrece play/pausa, línea de tiempo con capítulos, velocidad, pantalla completa y lista de capítulos.
 * Teclado: espacio/K reproduce o pausa · ←/→ capítulo anterior/siguiente · Inicio vuelve al principio.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, Compass, Maximize2, Minimize2, Pause, Play, RotateCcw } from '@/components/icons'
import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { STAGE, buildTimeline, captionAt, stateAt } from './timeline'
import { Stage } from './Stage'

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const SPEEDS = [1, 1.5, 2, 0.75]

export function Player({ onTour, onClose }: { onTour: () => void; onClose: () => void }) {
  const tr = useT()
  const tl = useMemo(() => buildTimeline(), [])
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [full, setFull] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const shell = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)

  // reloj
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const dt = Math.min(100, now - last) * speed
      last = now
      setT((x) => {
        const n = x + dt
        if (n >= tl.total) {
          setPlaying(false)
          return tl.total - 1
        }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, tl.total])

  // escala del escenario
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = e!.contentRect.width
      const h = e!.contentRect.height
      setScale(Math.min(w / STAGE.w, h > 0 ? h / STAGE.h : Infinity))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === shell.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const { state, chapter, local } = stateAt(tl, t)
  const ch = tl.chapters[chapter]!
  const caption = captionAt(ch, local)

  // un salto (no el avance normal del reloj) se dibuja sin transiciones
  const prev = useRef(t)
  const instant = Math.abs(t - prev.current) > 400
  useEffect(() => {
    prev.current = t
  })

  const seek = useCallback((ms: number) => setT(Math.max(0, Math.min(tl.total - 1, ms))), [tl.total])
  const goChapter = useCallback((k: number) => {
    const c = Math.max(0, Math.min(tl.chapters.length - 1, k))
    seek(tl.starts[c]!)
    setPlaying(true)
  }, [seek, tl])
  const ended = t >= tl.total - 1
  const toggle = useCallback(() => {
    if (ended) {
      seek(0)
      setPlaying(true)
    } else setPlaying((p) => !p)
  }, [ended, seek])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goChapter(chapter + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goChapter(local > 1500 ? chapter : chapter - 1)
      } else if (e.key === 'Home') goChapter(0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, goChapter, chapter, local])

  const fullscreen = () => (document.fullscreenElement ? void document.exitFullscreen() : void shell.current?.requestFullscreen?.())

  const outro: ReactNode = (
    <div className="flex justify-center gap-3">
      <button type="button" onClick={onTour} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[17px] font-semibold text-zinc-900 shadow-xl transition hover:scale-[1.03]">
        <Compass className="size-5" /> {tr('pantalla-lienzo.video.tour_pantalla')}
      </button>
      <button type="button" onClick={onClose} className="rounded-full border border-white/25 bg-white/10 px-6 py-3 text-[17px] font-semibold text-white backdrop-blur transition hover:bg-white/20">
        {tr('pantalla-lienzo.video.empezar_armar')}
      </button>
      <button type="button" onClick={() => goChapter(0)} className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-[17px] font-medium text-white/75 hover:text-white">
        <RotateCcw className="size-4" /> {tr('pantalla-lienzo.video.ver_de_nuevo')}
      </button>
    </div>
  )

  return (
    <div className="grid min-h-0 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div ref={shell} className={cn('flex min-w-0 flex-col', full && 'bg-black p-4')}>
        <div ref={box} className={cn('relative w-full', full ? 'min-h-0 flex-1' : 'aspect-video')}>
          <div
            className="absolute top-1/2 left-1/2 overflow-hidden rounded-2xl shadow-[0_40px_120px_-30px_rgb(0_0_0/0.7)] ring-1 ring-white/10"
            style={{ width: STAGE.w * scale, height: STAGE.h * scale, transform: 'translate(-50%, -50%)' }}
            onClick={(e) => {
              // clic en el video = play/pausa (salvo en los botones del cierre)
              if (!(e.target as HTMLElement).closest('button')) toggle()
            }}
          >
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }} aria-hidden={!state.outro}>
              <Stage state={state} local={local} chapter={ch} chapterIndex={chapter} chapterCount={tl.chapters.length - 2} caption={caption} instant={instant} outro={outro} />
            </div>
            {!playing && !ended && (
              <motion.div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <span className="grid size-20 place-items-center rounded-full bg-white/90 text-zinc-900 shadow-2xl">
                  <Play className="size-9 translate-x-0.5 fill-current" />
                </span>
              </motion.div>
            )}
          </div>
        </div>

        {/* controles */}
        <div className="mt-3 flex items-center gap-2 text-white">
          <Button size="icon-sm" variant="ghost" onClick={toggle} aria-label={playing ? tr('pantalla-lienzo.video.pausar') : tr('pantalla-lienzo.video.reproducir')} className="text-white hover:bg-white/10">
            {playing ? <Pause /> : ended ? <RotateCcw /> : <Play />}
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={() => goChapter(chapter - 1)} aria-label={tr('pantalla-lienzo.video.capitulo_anterior')} className="text-white hover:bg-white/10">
            <ChevronLeft />
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={() => goChapter(chapter + 1)} aria-label={tr('pantalla-lienzo.video.capitulo_siguiente')} className="text-white hover:bg-white/10">
            <ChevronRight />
          </Button>
          <span className="w-[92px] text-center text-[12px] text-white/70 tabular-nums">
            {fmt(t)} / {fmt(tl.total)}
          </span>
          <Scrubber tl={tl} t={t} onSeek={seek} />
          <button type="button" onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]!)} className="w-12 rounded-md py-1 text-[12px] font-semibold text-white/80 tabular-nums hover:bg-white/10" aria-label={tr('pantalla-lienzo.video.velocidad')}>
            {speed}×
          </button>
          <Button size="icon-sm" variant="ghost" onClick={fullscreen} aria-label={full ? tr('pantalla-lienzo.video.salir_pantalla_completa') : tr('pantalla-lienzo.video.pantalla_completa')} className="text-white hover:bg-white/10">
            {full ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </div>
      </div>

      {/* capítulos */}
      <nav aria-label={tr('pantalla-lienzo.comun.capitulos')} className="min-h-0 overflow-y-auto rounded-2xl bg-white/[0.04] p-2 ring-1 ring-white/10">
        <p className="px-3 pt-2 pb-2 text-[11px] font-semibold tracking-wider text-white/50 uppercase">{tr('pantalla-lienzo.comun.capitulos')}</p>
        {tl.chapters.map((c, k) => {
          const active = k === chapter
          const done = k < chapter
          const p = active ? Math.min(1, local / c.duration) : done ? 1 : 0
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => goChapter(k)}
              aria-current={active ? 'step' : undefined}
              className={cn('relative flex w-full items-start gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-left transition-colors', active ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white')}
            >
              {active && <motion.span layoutId="help-ch" className="absolute inset-0 rounded-xl bg-white/10" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className={cn('relative mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums', done ? 'bg-emerald-500 text-white' : active ? 'bg-primary text-primary-foreground' : 'bg-white/10')}>
                {done ? <Check className="size-3.5" /> : k}
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block text-[14px] leading-5 font-medium">{c.title}</span>
                <span className="block text-[12px] text-white/50">{c.summary}</span>
                <span className="mt-1.5 block h-0.5 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full bg-primary" style={{ width: `${p * 100}%` }} />
                </span>
              </span>
              <span className="relative text-[11px] text-white/40 tabular-nums">{fmt(c.duration)}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

function Scrubber({ tl, t, onSeek }: { tl: ReturnType<typeof buildTimeline>; t: number; onSeek: (ms: number) => void }) {
  const tr = useT()
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const at = (x: number) => {
    const r = ref.current!.getBoundingClientRect()
    return Math.max(0, Math.min(1, (x - r.left) / r.width)) * tl.total
  }
  const hk = hover == null ? -1 : tl.starts.findLastIndex((s) => s <= hover)
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={tr('pantalla-lienzo.video.linea_tiempo')}
      aria-valuemin={0}
      aria-valuemax={Math.round(tl.total / 1000)}
      aria-valuenow={Math.round(t / 1000)}
      aria-valuetext={fmt(t)}
      className="group relative flex h-6 min-w-0 flex-1 cursor-pointer items-center"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        onSeek(at(e.clientX))
      }}
      onPointerMove={(e) => {
        setHover(at(e.clientX))
        if (e.buttons === 1) onSeek(at(e.clientX))
      }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.stopPropagation()
          e.preventDefault()
          onSeek(t + (e.key === 'ArrowRight' ? 5000 : -5000))
        }
      }}
    >
      <div className="flex h-1.5 w-full gap-[3px] transition-[height] group-hover:h-2.5">
        {tl.chapters.map((c, k) => {
          const s = tl.starts[k]!
          const p = Math.max(0, Math.min(1, (t - s) / c.duration))
          return (
            <div key={c.id} className="relative h-full overflow-hidden rounded-full bg-white/15" style={{ flex: c.duration }}>
              <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${p * 100}%` }} />
            </div>
          )
        })}
      </div>
      <div className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md ring-2 ring-primary" style={{ left: `${(t / tl.total) * 100}%` }} />
      {hover != null && hk >= 0 && (
        <div className="pointer-events-none absolute bottom-7 -translate-x-1/2 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[12px] whitespace-nowrap text-white shadow-xl ring-1 ring-white/10" style={{ left: `${(hover / tl.total) * 100}%` }}>
          <b className="font-semibold">{tl.chapters[hk]!.title}</b> <span className="text-white/60 tabular-nums">{fmt(hover)}</span>
        </div>
      )}
    </div>
  )
}
