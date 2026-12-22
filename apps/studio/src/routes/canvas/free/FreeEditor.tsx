/**
 * Canvas libre (modo por defecto de /canvas): una mesa donde se suelta lo que sea —imágenes, textos, formas, botones,
 * componentes del libro— y se acomoda como en Canva. Cuando hace falta orden:
 * - «Ordenar» empareja separaciones y alineaciones sin salir del modo libre (layout-infer `tidy`).
 * - «Convertir en página» deduce filas, columnas y capas y abre el resultado en el modo estructura.
 * Código y exportación funcionan igual que en estructura: usan la conversión al vuelo.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LayoutTemplate, Monitor, Redo2, Smartphone, Tablet, Undo2, WandSparkles, ZoomIn, ZoomOut } from '@/components/icons'
import { tidy } from '@puzel/layout-infer'
import { itemDefaultProps } from '@/lib/canvas/config'
import { itemsById } from '@/lib/registry-full'
import { Pestanas } from '@/components/piezas-ui'
import { Button, Dialog, toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { HeaderMenus, useActions } from '../header'
import { AddPanel, type AddKind } from './AddPanel'
import { cargarLetras, iconoSrc } from './iconos-letras'
import { boxesOf } from './convert'
import { useFreeHistory } from './history'
import { fileToImage, fitSize } from './image'
import { Inspector, type AlignOp } from './Inspector'
import { DEFAULTS, DEVICES, TEXT_PRESETS, contentBottom, freeSpot, newId, type FreeDevice, type FreeDoc, type FreeEl } from './model'
import { FreeStage } from './Stage'
import { useT } from '@/lib/idioma'

type Props = {
  initial: FreeDoc
  projectName: string
  onChange: (d: FreeDoc) => void
  onConvert: (d: FreeDoc) => void
  /** viene de la dirección vieja /letras: se avisa dónde están ahora las letras y los íconos */
  avisoLetras?: boolean
}

const DEVICE_ICONS: Record<FreeDevice, React.ReactNode> = { phone: <Smartphone size={16} />, tablet: <Tablet size={16} />, desktop: <Monitor size={16} /> }

export function FreeEditor({ initial, projectName, onChange, onConvert, avisoLetras }: Props) {
  const tr = useT()
  const h = useFreeHistory(initial, onChange)
  const { doc, set, commit, undo, redo } = h
  const [sel, setSel] = useState<string[]>([])
  const [zoom, setZoom] = useState<number | 'fit'>('fit')
  const [fitScale, setFitScale] = useState(0.6)
  const [convertOpen, setConvertOpen] = useState(false)
  const [tidied, setTidied] = useState<FreeDoc | null>(null)
  const stageWrap = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const pendingImage = useRef<{ id?: string; x?: number; y?: number } | null>(null)
  const W = DEVICES[doc.device].width
  const scale = zoom === 'fit' ? fitScale : zoom

  // escala para que la mesa quepa a lo ancho
  useLayoutEffect(() => {
    const el = stageWrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setFitScale(Math.min(1, Math.max(0.2, (e!.contentRect.width - 64) / W))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [W])

  /* ── agregar ── */
  const viewCenter = useCallback(() => {
    const el = stageWrap.current
    const y = el ? (el.scrollTop + el.clientHeight / 2 - 32) / scale : 300
    return { x: W / 2, y: Math.max(40, y) }
  }, [W, scale])

  const place = useCallback(
    (els: FreeEl[], avoid = true) => {
      commit((d) => {
        const add = avoid ? els.map((e) => freeSpot(e, d.elements)) : els
        const n = { ...d, elements: [...d.elements, ...add] }
        return { ...n, height: Math.max(n.height, contentBottom(n)) }
      })
      setSel(els.map((e) => e.id))
    },
    [commit],
  )

  const centered = (w: number, hgt: number, at?: { x: number; y: number }) => {
    const c = at ?? viewCenter()
    const ww = Math.min(w, W - 32)
    return { x: Math.round(Math.max(0, Math.min(W - ww, c.x - ww / 2))), y: Math.round(Math.max(0, c.y - hgt / 2)), w: Math.round(ww), h: hgt }
  }

  const addItem = useCallback(
    (id: string, at?: { x: number; y: number }) => {
      const item = itemsById.get(id)
      if (!item) return
      const fill = item.preview?.layout === 'fill'
      const w = fill ? W : Math.min(560, W - 32)
      const hh = Math.min(900, item.preview?.height ?? 320)
      const props = Object.fromEntries(Object.entries(itemDefaultProps(item)).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)))
      place([{ id: newId('comp'), type: 'component', ...centered(w, hh, at), ...(fill && { x: 0 }), props: { item: id, props } }], !at)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, place, viewCenter],
  )

  const addImages = useCallback(
    async (files: File[], at?: { x: number; y: number }, replaceId?: string) => {
      for (const f of files.slice(0, 10)) {
        try {
          const img = await fileToImage(f)
          if (replaceId) {
            commit((d) => ({ ...d, elements: d.elements.map((e) => (e.id === replaceId ? { ...e, props: { ...e.props, src: img.src, alt: e.props.alt || f.name.replace(/\.\w+$/, '') }, h: Math.round((e.w * img.h) / img.w) } : e)) }))
            continue
          }
          const s = fitSize(img.w, img.h, Math.min(W - 32, 720))
          place([{ id: newId('image'), type: 'image', ...centered(s.w, s.h, at), props: { ...DEFAULTS.image.props, src: img.src, alt: f.name.replace(/\.\w+$/, '') } }], !at)
        } catch (e) {
          toast(tr('pantalla-lienzo.libre.imagen_error', { nombre: f.name, error: (e as Error).message }))
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W, commit, place, viewCenter, tr],
  )

  const add = (k: AddKind) => {
    if (k === 'image') {
      pendingImage.current = {}
      return fileInput.current?.click()
    }
    if (k === 'image-url') {
      const url = window.prompt(tr('pantalla-lienzo.libre.url_prompt'))?.trim()
      if (!url) return
      if (!/^https?:\/\//i.test(url)) return toast(tr('pantalla-lienzo.libre.url_error'))
      return place([{ id: newId('image'), type: 'image', ...centered(480, 300), props: { ...DEFAULTS.image.props, src: url } }])
    }
    if (k === 'title' || k === 'subtitle' || k === 'body') {
      const t = TEXT_PRESETS[k]
      return place([{ id: newId('text'), type: 'text', ...centered(t.w, t.h), props: { ...t.props } }])
    }
    if (k === 'rect' || k === 'circle') return place([{ id: newId('shape'), type: 'shape', ...centered(220, 220), props: { ...DEFAULTS.shape.props, radius: k === 'circle' ? 999 : 24 } }])
    place([{ id: newId('button'), type: 'button', ...centered(DEFAULTS.button.w, DEFAULTS.button.h), props: { ...DEFAULTS.button.props } }])
  }

  /* ── letras e íconos ── */
  /** La letra de los textos y botones elegidos; sin nada elegido, la de todo el diseño. */
  const ponerLetra = (nombre: string) =>
    commit((d) => {
      const conLetra = d.elements.filter((e) => e.type === 'text' || e.type === 'button')
      const elegidos = conLetra.some((e) => sel.includes(e.id)) ? new Set(sel) : new Set(conLetra.map((e) => e.id))
      return { ...d, elements: d.elements.map((e) => {
        if (!elegidos.has(e.id) || (e.type !== 'text' && e.type !== 'button')) return e
        const { font: _, ...props } = e.props
        return { ...e, props: nombre ? { ...props, font: nombre } : props }
      }) }
    })
  const agregarIcono = (lucide: string, nombre: string) =>
    place([{ id: newId('image'), type: 'image', ...centered(96, 96), props: { ...DEFAULTS.image.props, src: iconoSrc(lucide, '#18181b', 'normal'), alt: tr('pantalla-lienzo-2.libre.icono_alt', { nombre: nombre.toLowerCase() }), radius: 0, fit: 'contain', icono: lucide, iconoColor: '#18181b', iconoTrazo: 'normal' } }])
  useEffect(() => {
    void cargarLetras()
    if (avisoLetras) toast(tr('pantalla-lienzo.libre.aviso_letras'))
  }, [avisoLetras, tr])

  /* ── edición ── */
  const update = (id: string, patch: Partial<FreeEl>) => commit((d) => ({ ...d, elements: d.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  const updateDoc = (patch: Partial<FreeDoc>) => commit((d) => ({ ...d, ...patch, ...(patch.device && { height: Math.max(DEVICES[patch.device].height, contentBottom(d)) }) }))
  const remove = useCallback(() => {
    if (!sel.length) return
    commit((d) => ({ ...d, elements: d.elements.filter((e) => !sel.includes(e.id)) }))
    setSel([])
  }, [sel, commit])
  const duplicate = useCallback(() => {
    const copies = doc.elements.filter((e) => sel.includes(e.id)).map((e) => ({ ...e, id: newId(e.type), x: e.x + 24, y: e.y + 24, props: { ...e.props } }))
    if (copies.length) place(copies, false)
  }, [doc.elements, sel, place])
  const reorder = (front: boolean) =>
    commit((d) => {
      const picked = d.elements.filter((e) => sel.includes(e.id))
      const rest = d.elements.filter((e) => !sel.includes(e.id))
      return { ...d, elements: front ? [...rest, ...picked] : [...picked, ...rest] }
    })
  const align = (op: AlignOp) =>
    commit((d) => {
      const els = d.elements.filter((e) => sel.includes(e.id))
      const L = Math.min(...els.map((e) => e.x))
      const R = Math.max(...els.map((e) => e.x + e.w))
      const T = Math.min(...els.map((e) => e.y))
      const B = Math.max(...els.map((e) => e.y + e.h))
      const pos = new Map<string, { x?: number; y?: number }>()
      if (op === 'hdist' || op === 'vdist') {
        const hz = op === 'hdist'
        const sorted = [...els].sort((a, b) => (hz ? a.x - b.x : a.y - b.y))
        const total = sorted.reduce((n, e) => n + (hz ? e.w : e.h), 0)
        const gap = ((hz ? R - L : B - T) - total) / Math.max(1, sorted.length - 1)
        let c = hz ? L : T
        for (const e of sorted) {
          pos.set(e.id, hz ? { x: Math.round(c) } : { y: Math.round(c) })
          c += (hz ? e.w : e.h) + gap
        }
      } else
        for (const e of els)
          pos.set(e.id, {
            left: { x: L },
            hcenter: { x: Math.round((L + R) / 2 - e.w / 2) },
            right: { x: R - e.w },
            top: { y: T },
            vcenter: { y: Math.round((T + B) / 2 - e.h / 2) },
            bottom: { y: B - e.h },
          }[op as 'left'])
      return { ...d, elements: d.elements.map((e) => (pos.has(e.id) ? { ...e, ...pos.get(e.id) } : e)) }
    })

  /* ── ordenar ── */
  const doTidy = () => {
    const moved = tidy(boxesOf(doc.elements))
    if (!moved.size) return toast(tr('pantalla-lienzo.libre.ya_ordenado'))
    const before = doc
    commit((d) => ({ ...d, elements: d.elements.map((e) => (moved.has(e.id) ? { ...e, ...moved.get(e.id)! } : e)) }))
    setTidied(before)
    toast(tr('pantalla-lienzo.libre.ordene', { n: moved.size }))
  }
  useEffect(() => {
    if (!tidied) return
    const t = setTimeout(() => setTidied(null), 6000)
    return () => clearTimeout(t)
  }, [tidied])

  /* ── teclado y portapapeles ── */
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || document.querySelector('dialog[open]')) return
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (mod && k === 'z') (e.preventDefault(), e.shiftKey ? redo() : undo())
      else if (mod && k === 'y') (e.preventDefault(), redo())
      else if (mod && k === 'd') (e.preventDefault(), duplicate())
      else if (mod && k === 'a') (e.preventDefault(), setSel(doc.elements.map((x) => x.id)))
      else if (e.key === 'Delete' || e.key === 'Backspace') sel.length && (e.preventDefault(), remove())
      else if (e.key === 'Escape') setSel([])
      else if (e.key.startsWith('Arrow') && sel.length) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        commit((d) => ({ ...d, elements: d.elements.map((x) => (sel.includes(x.id) ? { ...x, x: x.x + dx, y: x.y + dy } : x)) }))
      }
    }
    const onPaste = (e: ClipboardEvent) => {
      if (typing(e.target)) return
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
      if (files.length) (e.preventDefault(), void addImages(files))
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('paste', onPaste)
    }
  }, [sel, doc.elements, undo, redo, duplicate, remove, commit, addImages])

  const zoomBy = (k: number) => setZoom((z) => Math.min(2, Math.max(0.2, Math.round(((z === 'fit' ? fitScale : z) * k) * 100) / 100)))
  const empty = doc.elements.length === 0
  const a = useActions()
  /** En pantallas angostas se ve una parte a la vez. */
  const [parte, setParte] = useState<'agregar' | 'mesa' | 'cambiar'>('mesa')
  const alAgregar = () => setParte('mesa')

  return (
    <div className="flex h-full flex-col bg-background" data-free-editor>
      {/* cabecera */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-1.5 border-b px-3 py-2">
        <span className="mr-1 max-w-40 truncate text-[15px] font-semibold" title={projectName}>
          {projectName}
        </span>
        <Button size="icon-sm" variant="ghost" onClick={undo} disabled={!h.canUndo} aria-label={tr('pantalla-lienzo.comun.deshacer_ctrl')} title={tr('pantalla-lienzo.comun.deshacer_ctrl')}>
          <Undo2 />
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={redo} disabled={!h.canRedo} aria-label={tr('pantalla-lienzo.comun.rehacer_ctrl')} title={tr('pantalla-lienzo.comun.rehacer_ctrl')}>
          <Redo2 />
        </Button>
        <span className="mx-1 h-6 w-px bg-border" />
        <Button size="sm" variant="outline" onClick={doTidy} disabled={doc.elements.length < 2} data-testid="free-tidy" title={tr('pantalla-lienzo.libre.ordenar_titulo')}>
          <WandSparkles size={14} /> {tr('pantalla-lienzo.libre.ordenar')}
        </Button>
        <AnimatePresence>
          {tidied && (
            <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Button size="sm" variant="ghost" onClick={() => (commit(tidied), setTidied(null))}>
                {tr('pantalla-lienzo.libre.deshacer_orden')}
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
        <Button size="sm" variant="primary" onClick={() => setConvertOpen(true)} disabled={empty} data-testid="free-convert" title={tr('pantalla-lienzo.libre.convertir_titulo')}>
          <LayoutTemplate size={14} /> {tr('pantalla-lienzo.comun.convertir_pagina')}
        </Button>
        {a && (
          <Button size="sm" variant="ghost" onClick={() => a.switchMode('structure')} title={tr('pantalla-lienzo.libre.estructura_titulo')} data-testid="to-structure">
            {tr('pantalla-lienzo.comun.modo_estructura')}
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5 max-xl:ml-0">{a && <HeaderMenus onClear={() => window.confirm(tr('pantalla-lienzo.libre.vaciar_confirmar')) && (commit((d) => ({ ...d, elements: [] })), setSel([]))} />}</div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <aside className={cn('w-72 shrink-0 overflow-y-auto border-r bg-background max-xl:absolute max-xl:inset-0 max-xl:z-20 max-xl:w-full', parte !== 'agregar' && 'max-xl:hidden')} aria-label={tr('pantalla-lienzo.libre.agregar_elementos_aria')}>
          <AddPanel onAdd={(k) => (add(k), alAgregar())} onAddItem={(id) => (void addItem(id), alAgregar())} onAddIcon={(l, n) => (agregarIcono(l, n), alAgregar())} />
        </aside>

        <main className="relative min-w-0 flex-1 overflow-hidden bg-muted/50">
          {/* controles de la mesa */}
          <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border bg-background/90 p-1 shadow-sm backdrop-blur">
            {(Object.keys(DEVICES) as FreeDevice[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateDoc({ device: d })}
                title={`${DEVICES[d].label} (${DEVICES[d].width} px)`}
                aria-label={DEVICES[d].label}
                aria-pressed={doc.device === d}
                className={cn('grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent', doc.device === d && 'bg-primary/15 text-enlace')}
              >
                {DEVICE_ICONS[d]}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-border" />
            <Button size="icon-sm" variant="ghost" onClick={() => zoomBy(1 / 1.2)} aria-label={tr('pantalla-lienzo.comun.alejar')}>
              <ZoomOut />
            </Button>
            <button type="button" onClick={() => setZoom('fit')} className="w-14 text-center text-[12px] tabular-nums hover:underline" title={tr('pantalla-lienzo.libre.ajustar_ancho')}>
              {Math.round(scale * 100)} %
            </button>
            <Button size="icon-sm" variant="ghost" onClick={() => zoomBy(1.2)} aria-label={tr('pantalla-lienzo.comun.acercar')}>
              <ZoomIn />
            </Button>
          </div>

          <div ref={stageWrap} className="h-full overflow-auto px-4 pt-16 pb-24 xl:px-8" onPointerDown={(e) => e.target === e.currentTarget && setSel([])}>
            <FreeStage
              doc={doc}
              sel={sel}
              setSel={setSel}
              scale={scale}
              set={set}
              commit={commit}
              onDropItem={(id, x, y) => addItem(id, { x, y })}
              onDropFiles={(files, x, y) => void addImages(files, { x, y })}
              onPickImage={(id) => {
                pendingImage.current = { id }
                fileInput.current?.click()
              }}
            />
          </div>

          <AnimatePresence>
            {empty && (
              <motion.div className="pointer-events-none absolute inset-0 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="pointer-events-auto max-w-md rounded-2xl border bg-background/95 p-6 text-center shadow-xl backdrop-blur">
                  <p className="font-serif text-2xl font-semibold tracking-tight">{tr('pantalla-lienzo.libre.arma_algo')}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{tr('pantalla-lienzo.libre.arma_explica')}</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button size="sm" variant="primary" onClick={() => add('image')}>
                      {tr('pantalla-lienzo.libre.subir_una_imagen')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => add('title')}>
                      {tr('pantalla-lienzo.libre.escribir_titulo')}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <aside className={cn('w-72 shrink-0 overflow-y-auto border-l max-xl:absolute max-xl:inset-0 max-xl:z-20 max-xl:w-full max-xl:bg-background', parte !== 'cambiar' && 'max-xl:hidden')} aria-label={tr('pantalla-lienzo-2.libre.propiedades_aria')}>
          <Inspector
            doc={doc}
            sel={sel}
            update={update}
            updateDoc={updateDoc}
            ponerLetra={ponerLetra}
            actions={{
              duplicate,
              remove,
              front: () => reorder(true),
              back: () => reorder(false),
              align,
              pickImage: (id) => {
                pendingImage.current = { id }
                fileInput.current?.click()
              },
            }}
          />
        </aside>
      </div>
      <div className="flex shrink-0 justify-center border-t bg-background p-2 xl:hidden">
        <Pestanas etiqueta={tr('pantalla-lienzo.libre.que_ver')} valor={parte} alCambiar={setParte} opciones={[['agregar', tr('pantalla-lienzo.comun.agregar')], ['mesa', tr('pantalla-lienzo.libre.ver_mesa')], ['cambiar', tr('pantalla-lienzo.libre.cambiar')]]} />
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          const p = pendingImage.current
          e.target.value = ''
          if (files.length) void addImages(p?.id ? files.slice(0, 1) : files, undefined, p?.id)
        }}
      />

      <Dialog
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        title={tr('pantalla-lienzo.comun.convertir_pagina')}
        description={tr('pantalla-lienzo.libre.convertir_descripcion')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConvertOpen(false)}>
              {tr('pantalla-lienzo.comun.cancelar')}
            </Button>
            <Button
              variant="primary"
              data-testid="free-convert-ok"
              onClick={() => {
                setConvertOpen(false)
                onConvert(h.current.current)
              }}
            >
              {tr('pantalla-lienzo.libre.convertir')}
            </Button>
          </>
        }
      >
        <ul className="list-disc space-y-1 px-9 pb-4 text-sm text-muted-foreground">
          <li>{tr('pantalla-lienzo.libre.convertir_paso1')}</li>
          <li>{tr('pantalla-lienzo.libre.convertir_paso2')}</li>
          <li>{tr('pantalla-lienzo.libre.convertir_paso3')}</li>
        </ul>
      </Dialog>
    </div>
  )
}

