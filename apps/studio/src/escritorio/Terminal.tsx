/** La terminal de Puzel: una ventana que flota, con pestañas. Se arrastra, cambia de tamaño, se esconde y se puede sacar. */
import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useEstados, pe, conectar } from './conexion'
import type { EstadoT, Que } from './protocolo'
import { esTecla, useAjustes } from './ajustes'
import { dentro, LADOS, MIN, type Lado, useVentanas, vistas, type Caja, type VentanaT } from './ventanas'
import { preparar } from './vista'
import { t as tr, useT } from '@/lib/idioma'
import { logoDe } from '@/components/LogoDe'

const I = ({ d, s = 16 }: { d: string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
)
const D = { x: 'M5.5 5.5l9 9M14.500 5.500l-9 9', mas: 'M10 4.500v11M4.500 10h11', abajo: 'M5.500 8l4.500 4.500L14.500 8', anclaAbajo: 'M3.500 4.500h13v11h-13zM3.500 11.500h13', anclaDerecha: 'M3.500 4.500h13v11h-13zM11.500 4.500v11', soltar: 'M5 7h10v8H5zM8 4h9v8', menos: 'M4.500 10h11', cuadro: 'M5 5h10v10H5z', sacar: 'M11 4h5v5M16 4l-7 7M14 11.500V15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.500', meter: 'M9 11H4M9 11v5M9 11l-5.500 5.500M11 4h4a1 1 0 0 1 1 1v10', term: 'M3.500 4.500h13v11h-13zM6.500 8l2.500 2-2.500 2M10.500 12.500h3', codigo: 'M7 6l-4 4 4 4M13 6l4 4-4 4' }
/** OpenCode, su logo oficial para fondo oscuro (data/infra/logos/opencode-oscuro.svg). */
const OpenCode = () => (
  <svg width="11" height="14" viewBox="0 0 240 300" fill="none" aria-hidden className="shrink-0">
    <path d="M180 240H60V120H180V240Z" fill="#EEEEEE" fillOpacity="0.28" />
    <path d="M180 60H60V240H180V60ZM240 300H0V0H240V300Z" fill="#EEEEEE" />
  </svg>
)
/** Claude Code y Codex: el ícono público de su sitio (data/infra/logos, versión para fondo oscuro si hay). Mientras Claude
 *  Code trabaja se ve el símbolo que gira en su propio título, que avisa que está ocupado. Los demás: un ícono neutro. */
export function Simbolo({ e }: { e: Pick<EstadoT, 'programa' | 'simbolo'> | undefined }) {
  const l = e?.programa === 'claude' || e?.programa === 'codex' ? logoDe(e.programa) : null
  const img = l?.oscuro ?? l?.claro
  if (e?.programa === 'claude' && (!img || (e.simbolo && !/^[✳✱✻*●○]/u.test(e.simbolo)))) return <span aria-hidden className="grid w-4 shrink-0 place-items-center text-[15px] leading-none text-[#e8be74]">{e.simbolo || '✳'}</span>
  if (img) return <span aria-hidden className="grid w-4 shrink-0 place-items-center"><img src={img} alt="" className="size-3.5 object-contain" /></span>
  if (e?.programa === 'opencode') return <OpenCode />
  return <span className="shrink-0 text-[#9aa0a3]"><I d={e?.programa === 'codex' ? D.codigo : D.term} s={15} /></span>
}
const Bot = ({ n, children, alPulsar, className }: { n: string; children: ReactNode; alPulsar: () => void; className?: string }) => (
  <button type="button" aria-label={n} title={n} onClick={alPulsar} className={cn('grid h-11 w-10 shrink-0 cursor-pointer place-items-center text-[#c9cdd0] hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#62b4d8]', className)} style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}>
    {children}
  </button>
)

const OPCIONES: { que: Que; nombre: string; dice: string; e: Pick<EstadoT, 'programa' | 'simbolo'> }[] = [
  { que: 'claude', nombre: 'Claude Code', get dice() { return tr('pantalla-chat.terminal.opcion_claude') }, e: { programa: 'claude', simbolo: '' } },
  { que: 'opencode', nombre: 'OpenCode', get dice() { return tr('pantalla-chat.terminal.opcion_opencode') }, e: { programa: 'opencode', simbolo: '' } },
  { que: 'codex', nombre: 'Codex', get dice() { return tr('pantalla-chat.terminal.opcion_codex') }, e: { programa: 'codex', simbolo: '' } },
  { que: 'vacia', get nombre() { return tr('pantalla-chat.terminal.nombre_vacia') }, get dice() { return tr('pantalla-chat.terminal.opcion_vacia') }, e: { programa: '', simbolo: '' } },
  { que: 'windows', get nombre() { return tr('pantalla-chat.terminal.nombre_windows') }, dice: 'PowerShell', e: { programa: '', simbolo: '' } },
]
const LADO_CLAVE: Record<Lado, string> = { medio: 'pantalla-chat.terminal.lado.medio', arriba: 'pantalla-chat.terminal.lado.arriba', abajo: 'pantalla-chat.terminal.lado.abajo', izquierda: 'pantalla-chat.terminal.lado.izquierda', derecha: 'pantalla-chat.terminal.lado.derecha' }
function Elegir({ alElegir, alCerrar }: { alElegir: (q: Que) => void; alCerrar: () => void }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const { soloApp: solo, poner } = useAjustes()
  useEffect(() => {
    // cabe siempre dentro de su ventana
    const v = ref.current?.parentElement?.parentElement
    if (v) ref.current!.style.setProperty('--alto', `${v.clientHeight - 56}px`)
    ref.current?.querySelector('button')?.focus()
    const f = (e: globalThis.PointerEvent) => !ref.current?.contains(e.target as Node) && alCerrar()
    addEventListener('pointerdown', f, true)
    return () => removeEventListener('pointerdown', f, true)
  }, [alCerrar])
  const mueve = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return alCerrar()
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const bs = [...ref.current!.querySelectorAll('button')]
    bs[(bs.indexOf(document.activeElement as HTMLButtonElement) + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length]?.focus()
  }
  const fila = (o: (typeof OPCIONES)[number], k: string) => (
    <button key={k} type="button" role="menuitem" onClick={() => alElegir(o.que)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none">
      <span className="grid w-6 shrink-0 place-items-center"><Simbolo e={o.e} /></span>
      <span><span className="block font-medium text-white">{o.nombre}</span><span className="block text-[13px] text-[#9aa0a3]">{o.dice}</span></span>
    </button>
  )
  return (
    <div ref={ref} role="menu" aria-label={t('pantalla-chat.comun.elegir_que_abrir')} onKeyDown={mueve} className="absolute top-11 left-2 z-20 max-h-[var(--alto)] w-[320px] max-w-[calc(100%-16px)] overflow-y-auto rounded-xl bg-[#202224] p-1.5 text-[15px] shadow-[0_8px_28px_rgb(0_0_0/0.5)]">
      {OPCIONES.map((o) => fila(o, o.que))}
      <div className="my-1.5 h-px bg-[#35393b]" />
      {fila({ que: 'seguir', nombre: t('pantalla-chat.terminal.seguir'), dice: t('pantalla-chat.terminal.seguir_detalle'), e: { programa: 'claude', simbolo: '' } }, 'seguir')}
      <div className="my-1.5 h-px bg-[#35393b]" />
      <label className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 hover:bg-white/10">
        <input type="checkbox" className="puzel-check mt-1" checked={solo} onChange={(e) => poner({ soloApp: e.target.checked })} />
        <span><span className="block font-medium text-white">{t('pantalla-chat.terminal.solo_app')}</span><span className="block text-[13px] text-[#9aa0a3]">{t('pantalla-chat.terminal.solo_app_detalle')}</span></span>
      </label>
    </div>
  )
}

/** La barra de arriba con las pestañas, igual dentro de Puzel y afuera. */
export function Barra({ ids, activa, alElegir, alCerrar, alAbrir, derecha, ...resto }: { ids: string[]; activa: string | null; alElegir: (id: string) => void; alCerrar: (id: string) => void; alAbrir: (q: Que) => void; derecha: ReactNode } & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>) {
  const t = useT()
  const estados = useEstados((s) => s.lista)
  const [menu, setMenu] = useState(false)
  return (
    <div {...resto} className={cn('relative flex h-11 shrink-0 items-end bg-[#202224] pl-2 text-[15px] select-none', resto.className)}>
      <div role="tablist" aria-label={t('pantalla-chat.terminal.terminales')} className="flex min-w-0 items-end gap-0.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {ids.map((id) => {
          const e = estados.find((x) => x.id === id)
          const on = id === activa
          return (
            <div key={id} className={cn('group flex h-9 max-w-[240px] min-w-[128px] items-center gap-1 rounded-t-[9px] pl-3', on ? 'bg-[#0c0d0e] text-white' : 'text-[#9aa0a3] hover:bg-white/5')} style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}>
              <button type="button" role="tab" aria-selected={on} onClick={() => alElegir(id)} title={e?.titulo} className="flex h-full min-w-0 cursor-pointer items-center gap-2.5 outline-none focus-visible:underline">
                <Simbolo e={e} />
                <span className="truncate">{e?.titulo ?? t('pantalla-chat.comun.terminal')}</span>
                {e?.aviso && !on && <span className="size-2 shrink-0 rounded-full bg-[#62b4d8]" role="img" aria-label={t('pantalla-chat.comun.termino')} />}
              </button>
              <button type="button" aria-label={t('pantalla-chat.terminal.cerrar_pestana', { titulo: e?.titulo ?? t('pantalla-chat.terminal.terminal_generico') })} onClick={() => alCerrar(id)} className="mr-1 grid size-6 shrink-0 cursor-pointer place-items-center rounded-md opacity-70 hover:bg-white/10 hover:opacity-100"><I d={D.x} s={13} /></button>
            </div>
          )
        })}
      </div>
      <Bot n={t('pantalla-chat.terminal.otra')} alPulsar={() => alAbrir('vacia')}><I d={D.mas} /></Bot>
      <Bot n={t('pantalla-chat.comun.elegir_que_abrir')} alPulsar={() => setMenu((x) => !x)} className="w-8"><I d={D.abajo} s={14} /></Bot>
      <span className="min-w-10 flex-1 self-stretch" />
      {derecha}
      {menu && <Elegir alCerrar={() => setMenu(false)} alElegir={(q) => (setMenu(false), alAbrir(q))} />}
    </div>
  )
}
/** El lugar donde va la terminal dibujada. */
export function Hueco({ id }: { id: string | null }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const v = id ? vistas.get(id) : undefined
    if (!v || !ref.current) return
    v.monta(ref.current)
    v.term.focus()
    return () => v.caja.remove()
  }, [id])
  return <div ref={ref} data-hueco className="min-h-0 flex-1 overflow-hidden bg-[#0c0d0e] py-2.5 pr-1 pl-4" />
}

const BORDES = [['n', 'top-0 left-3 right-3 h-1.5 cursor-ns-resize'], ['s', 'bottom-0 left-3 right-3 h-1.5 cursor-ns-resize'], ['o', 'left-0 top-3 bottom-3 w-1.5 cursor-ew-resize'], ['e', 'right-0 top-3 bottom-3 w-1.5 cursor-ew-resize'], ['no', 'top-0 left-0 size-3 cursor-nwse-resize'], ['ne', 'top-0 right-0 size-3 cursor-nesw-resize'], ['so', 'bottom-0 left-0 size-3 cursor-nesw-resize'], ['se', 'right-0 bottom-0 size-4 cursor-nwse-resize']] as const
function Flotante({ v, frente }: { v: VentanaT; frente: boolean }) {
  const t = useT()
  const { poner, alFrente, abrir, esconder, centrar } = useVentanas.getState()
  const ref = useRef<HTMLElement>(null)
  const [marca, setMarca] = useState<Lado | null>(null)
  const [ancla, setAncla] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => setAncla(v.anclada ? document.getElementById(`ancla-${v.anclada}`) : null), [v.anclada])
  const escondidas = useVentanas((z) => z.escondidas)
  // minimizada se esconde también anclada: la página vuelve a verse entera
  if (v.anclada && ancla) return escondidas ? null : createPortal(<Anclada v={v} />, ancla)
  // mientras se mueve se cambia el estilo directo: sin pasar por React en cada paso del mouse
  const arrastra = (e: PointerEvent<HTMLElement>, borde = '') => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button,[role=menu]')) return
    e.preventDefault()
    const el = ref.current!
    const de = { px: e.clientX, py: e.clientY, x: v.x, y: v.y, w: v.w, h: v.h }
    let c: Caja = v
    const agarra = e.currentTarget
    agarra.setPointerCapture(e.pointerId)
    let pega: Lado | null = null
    const mueve = (m: globalThis.PointerEvent) => {
      const dx = m.clientX - de.px
      const dy = m.clientY - de.py
      if (!borde) c = dentro({ ...de, x: de.x + dx, y: de.y + dy })
      else {
        const w = borde.includes('e') ? de.w + dx : borde.includes('o') ? de.w - dx : de.w
        const h = borde[0] === 's' ? de.h + dy : borde[0] === 'n' ? de.h - dy : de.h
        const w2 = Math.max(MIN.w, w)
        const h2 = Math.max(MIN.h, h)
        c = { w: w2, h: h2, x: borde.includes('o') ? de.x + de.w - w2 : de.x, y: borde[0] === 'n' ? Math.max(0, de.y + de.h - h2) : de.y }
      }
      Object.assign(el.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` })
      // arrastrada contra el borde de abajo o el derecho: se marca dónde quedaría anclada
      if (borde) return
      pega = m.clientY > innerHeight - 70 ? 'abajo' : m.clientX > innerWidth - 40 ? 'derecha' : m.clientY < 70 ? 'arriba' : m.clientX < 340 && m.clientX > 300 ? 'izquierda' : null
      setMarca(pega)
    }
    const fin = () => {
      agarra.removeEventListener('pointermove', mueve)
      setMarca(null)
      if (pega) return poner(v.clave, { anclada: pega })
      poner(v.clave, { x: c.x, y: c.y, w: c.w, h: c.h })
      if (v.activa) vistas.get(v.activa)?.term.focus()
    }
    agarra.addEventListener('pointermove', mueve)
    agarra.addEventListener('lostpointercapture', fin, { once: true })
  }
  const grande = v.grande
  return (
    <section
      ref={ref}
      aria-label={t('pantalla-chat.comun.terminal')}
      onPointerDownCapture={() => alFrente(v.clave)}
      className={cn('fixed flex flex-col overflow-hidden bg-[#0c0d0e] text-[#d5d9db]', grande ? 'rounded-none' : cn('rounded-[10px]', frente ? 'shadow-[0_12px_40px_rgb(0_0_0/0.45)]' : 'shadow-[0_8px_28px_rgb(0_0_0/0.3)]'))}
      style={grande ? { inset: 0 } : { left: v.x, top: v.y, width: v.w, height: v.h }}
    >
      <Barra
        ids={v.ids}
        activa={v.activa}
        className={cn(!grande && 'cursor-grab active:cursor-grabbing')}
        onPointerDown={(e) => !grande && arrastra(e)}
        onDoubleClick={(e) => !(e.target as HTMLElement).closest('button') && poner(v.clave, { grande: !grande })}
        alElegir={(id) => poner(v.clave, { activa: id })}
        alCerrar={(id) => cerrar(id)}
        alAbrir={(q) => void abrir(q, { en: v.clave })}
        derecha={
          <>
            <Anclar alElegir={(l) => poner(v.clave, { anclada: l, grande: false })} />
            <Bot n={t('pantalla-chat.comun.sacar_de_puzel')} alPulsar={() => sacar(v)}><I d={D.sacar} /></Bot>
            <Bot n={t('pantalla-chat.comun.minimizar')} alPulsar={() => esconder(true)}><I d={D.menos} /></Bot>
            <Bot n={grande ? t('pantalla-chat.terminal.volver_tamano') : t('pantalla-chat.comun.agrandar')} alPulsar={() => poner(v.clave, { grande: !grande })}><I d={D.cuadro} s={15} /></Bot>
            <Bot n={t('pantalla-chat.comun.cerrar')} alPulsar={() => v.ids.forEach(cerrar)} className="hover:bg-[#b5443b]"><I d={D.x} s={15} /></Bot>
          </>
        }
      />
      <Hueco id={v.activa} />
      {marca && <div aria-hidden className={cn('pointer-events-none fixed z-[60] rounded-md bg-[#62b4d8]/20', marca === 'abajo' ? 'inset-x-0 bottom-9 h-[38vh]' : marca === 'arriba' ? 'inset-x-0 top-12 h-[38vh]' : marca === 'izquierda' ? 'top-12 left-[316px] bottom-9 w-[38vw]' : 'top-12 right-0 bottom-9 w-[38vw]')} />}
      {!grande && BORDES.map(([b, c]) => <span key={b} onPointerDown={(e) => arrastra(e, b)} onDoubleClick={() => b === 'se' && centrar(v.clave)} className={cn('absolute touch-none', c)} />)}
    </section>
  )
}
/** Menú «Anclar en…»: al medio o a cualquier lado. */
function Anclar({ actual, alElegir }: { actual?: Lado; alElegir: (l: Lado) => void }) {
  const t = useT()
  const [abierto, setAbierto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const f = (e: globalThis.PointerEvent) => !ref.current?.contains(e.target as Node) && setAbierto(false)
    addEventListener('pointerdown', f, true)
    return () => removeEventListener('pointerdown', f, true)
  }, [abierto])
  return (
    <div ref={ref} className="relative" style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}>
      <Bot n={t('pantalla-chat.terminal.anclar_menu')} alPulsar={() => setAbierto((x) => !x)}><I d={D.anclaAbajo} /></Bot>
      {abierto && (
        <div role="menu" aria-label={t('pantalla-chat.terminal.anclar')} className="absolute top-11 right-0 z-30 w-48 rounded-xl bg-[#202224] p-1.5 text-[15px] shadow-[0_8px_28px_rgb(0_0_0/0.5)]">
          {LADOS.map(([l]) => <button key={l} type="button" role="menuitem" disabled={l === actual} onClick={() => (setAbierto(false), alElegir(l))} className="block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-white hover:bg-white/10 disabled:opacity-50">{t(LADO_CLAVE[l])}</button>)}
        </div>
      )}
    </div>
  )
}
/** Pegada a un lado de la página: la página se achica para dejarle lugar. El borde de adentro cambia su tamaño. */
function Anclada({ v }: { v: VentanaT }) {
  const t = useT()
  const { poner, abrir, esconder } = useVentanas.getState()
  const medio = v.anclada === 'medio'
  const abajo = v.anclada === 'abajo' || v.anclada === 'arriba'
  const fin = v.anclada === 'abajo' || v.anclada === 'derecha'
  const tam = Math.max(abajo ? 160 : 300, Math.min(v.tam ?? 320, abajo ? innerHeight - 220 : innerWidth - 520))
  const ref = useRef<HTMLElement>(null)
  const estira = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const de = { p: abajo ? e.clientY : e.clientX, t: tam }
    let t = tam
    const agarra = e.currentTarget
    agarra.setPointerCapture(e.pointerId)
    const mueve = (m: globalThis.PointerEvent) => {
      t = Math.max(abajo ? 160 : 300, de.t + (fin ? -1 : 1) * ((abajo ? m.clientY : m.clientX) - de.p))
      ref.current!.style[abajo ? 'height' : 'width'] = `${t}px`
    }
    agarra.addEventListener('pointermove', mueve)
    agarra.addEventListener('lostpointercapture', () => (agarra.removeEventListener('pointermove', mueve), poner(v.clave, { tam: t })), { once: true })
  }
  return (
    <section ref={ref} aria-label={t('pantalla-chat.terminal.anclada')} className={cn('relative flex flex-col overflow-hidden bg-[#0c0d0e] text-[#d5d9db]', medio ? 'min-h-0 flex-1' : 'shrink-0')} style={medio ? undefined : abajo ? { height: tam } : { width: tam }}>
      {!medio && <span role="separator" aria-orientation={abajo ? 'horizontal' : 'vertical'} aria-label={t('pantalla-chat.terminal.cambiar_tamano')} onPointerDown={estira} onDoubleClick={() => poner(v.clave, { tam: 320 })} className={cn('absolute z-10 touch-none hover:bg-[#62b4d8]/40', abajo ? `inset-x-0 h-1.5 cursor-ns-resize ${fin ? 'top-0' : 'bottom-0'}` : `inset-y-0 w-1.5 cursor-ew-resize ${fin ? 'left-0' : 'right-0'}`)} />}
      <Barra
        ids={v.ids}
        activa={v.activa}
        alElegir={(id) => poner(v.clave, { activa: id })}
        alCerrar={(id) => cerrar(id)}
        alAbrir={(q) => void abrir(q, { en: v.clave })}
        derecha={
          <>
            {medio && <Bot n={t('pantalla-chat.terminal.ver_pagina')} alPulsar={() => esconder(true)}><I d={D.soltar} /></Bot>}
            <Anclar actual={v.anclada!} alElegir={(l) => poner(v.clave, { anclada: l })} />
            <Bot n={t('pantalla-chat.terminal.soltar')} alPulsar={() => poner(v.clave, { anclada: null })}><I d={D.soltar} /></Bot>
            <Bot n={t('pantalla-chat.comun.sacar_de_puzel')} alPulsar={() => sacar(v)}><I d={D.sacar} /></Bot>
            <Bot n={t('pantalla-chat.comun.minimizar')} alPulsar={() => esconder(true)}><I d={D.menos} /></Bot>
            <Bot n={t('pantalla-chat.comun.cerrar')} alPulsar={() => v.ids.forEach(cerrar)} className="hover:bg-[#b5443b]"><I d={D.x} s={15} /></Bot>
          </>
        }
      />
      <Hueco id={v.activa} />
    </section>
  )
}
const cerrar = (id: string) => (pe().enviar({ t: 'cerrar', id }), useVentanas.getState().quitar(id))
function sacar(v: VentanaT) {
  const ids = v.ids.filter((i) => !i.startsWith('nueva-'))
  if (!ids.length) return
  pe().sacar(ids, { x: v.x + 60, y: v.y + 40, w: v.w, h: v.h })
  ids.forEach((id) => useVentanas.getState().quitar(id))
}

/** Todas las ventanas de terminal de esta página, y el botón de abajo cuando están minimizadas. */
export function Terminales() {
  const t = useT()
  const { ventanas, escondidas, error, recibir, mostrar, abrir, esconder } = useVentanas()
  const estados = useEstados((s) => s.lista)
  useEffect(() => {
    conectar()
    void document.fonts.load('14px "JetBrains Mono Variable"').catch(() => {}).then(preparar)
    const f = pe().alDevolver(recibir)
    const t = (e: KeyboardEvent) => {
      if (!esTecla(e)) return
      e.preventDefault()
      const s = useVentanas.getState()
      if (!s.ventanas.length) void abrir('vacia')
      else if (s.escondidas) mostrar()
      else esconder(true)
    }
    addEventListener('keydown', t, true)
    return () => (f(), removeEventListener('keydown', t, true))
  }, [recibir, mostrar, abrir, esconder])
  const mias = ventanas.flatMap((v) => v.ids)
  const e = estados.find((x) => mias.includes(x.id) && x.trabajando) ?? estados.find((x) => mias.includes(x.id) && x.aviso) ?? estados.find((x) => x.id === ventanas.at(-1)?.activa)
  return (
    <div className={cn('contents')}>
      <div style={{ visibility: escondidas ? 'hidden' : 'visible' }} className="contents">
        {ventanas.map((v, i) => (
          <div key={v.clave} className="relative" style={{ zIndex: 50 + i, display: escondidas ? 'none' : undefined }}><Flotante v={v} frente={i === ventanas.length - 1} /></div>
        ))}
      </div>
      {escondidas && ventanas.length > 0 && (
        <button type="button" onClick={() => mostrar(e?.id)} className="fixed bottom-14 left-1/2 z-50 flex h-11 -translate-x-1/2 cursor-pointer items-center gap-3 rounded-xl bg-[#202224] px-4 text-[15px] text-white shadow-[0_8px_28px_rgb(0_0_0/0.4)] focus-visible:outline-2 focus-visible:outline-[#62b4d8]">
          <Simbolo e={e} />
          <span className="max-w-60 truncate">{e?.titulo ?? t('pantalla-chat.comun.terminal')}</span>
          {e && (e.trabajando || e.aviso) && <span className="text-[#62b4d8]">{e.trabajando ? t('pantalla-chat.terminal.trabajando') : t('pantalla-chat.comun.termino')}</span>}
        </button>
      )}
      {error && <p role="alert" className="fixed right-6 bottom-12 z-50 rounded-xl bg-[#3a2220] px-4 py-3 text-white shadow-[0_8px_28px_rgb(0_0_0/0.4)]">{error}</p>}
    </div>
  )
}

/** La misma terminal cuando está afuera, en su propia ventana de Windows. */
export function Suelta({ ids: primeras }: { ids: string[] }) {
  const t = useT()
  const [ids, setIds] = useState<string[]>([])
  const [activa, setActiva] = useState<string | null>(null)
  useEffect(() => {
    conectar()
    useVentanas.getState().recibir(primeras)
    const copia = () => {
      const v = useVentanas.getState().ventanas
      const t = v.flatMap((x) => x.ids)
      setIds(t)
      setActiva((a) => (a && t.includes(a) ? a : (v.at(-1)?.activa ?? null)))
      if (!t.length) pe().ventana('cerrar')
    }
    copia()
    return useVentanas.subscribe(copia)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const abre = async (q: Que) => {
    const id = await useVentanas.getState().abrir(q)
    if (id) setActiva(id)
  }
  return (
    <div className="flex h-dvh flex-col bg-[#0c0d0e] text-[#d5d9db]">
      <Barra
        ids={ids}
        activa={activa}
        style={{ WebkitAppRegion: 'drag' } as CSSProperties}
        alElegir={setActiva}
        alCerrar={cerrar}
        alAbrir={(q) => void abre(q)}
        derecha={
          <>
            <Bot n={t('pantalla-chat.terminal.devolver')} alPulsar={() => pe().devolver(ids)}><I d={D.meter} /></Bot>
            <Bot n={t('pantalla-chat.comun.minimizar')} alPulsar={() => pe().ventana('minimizar')}><I d={D.menos} /></Bot>
            <Bot n={t('pantalla-chat.comun.agrandar')} alPulsar={() => pe().ventana('agrandar')}><I d={D.cuadro} s={15} /></Bot>
            <Bot n={t('pantalla-chat.comun.cerrar')} alPulsar={() => ids.forEach(cerrar)} className="hover:bg-[#b5443b]"><I d={D.x} s={15} /></Bot>
          </>
        }
      />
      <Hueco id={activa} />
    </div>
  )
}
