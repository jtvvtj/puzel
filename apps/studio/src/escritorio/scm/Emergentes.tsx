/**
 * Lo que VS Code abre encima de todo, para la vista de Git y la barra de estado:
 * - `preguntar()`: el diálogo modal con ícono de advertencia (window.showWarningMessage con { modal: true }).
 * - `elegir()` / `pedirTexto()`: la entrada rápida de arriba al centro (QuickPick / InputBox), con buscador y teclado.
 * - `<MenuScm>`: el menú contextual / desplegable, con submenús (src/vs/base/browser/ui/menu).
 * Un solo `<Emergentes />` pinta los diálogos y la entrada rápida, aunque haya varios montados.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { cn } from '@/lib/cn'
import { t, useT } from '@/lib/idioma'
import { Codicon } from './Codicon'
import './vista.css'
import './decoraciones-git.css'

// ── Diálogo ──────────────────────────────────────────────────────────────────────────────────────────────────────────
interface Pregunta { mensaje: string; detalle?: string; botones: string[]; listo: (i: number) => void }
// ── Entrada rápida ──────────────────────────────────────────────────────────────────────────────────────────────────
export interface OpcionRapida<T = unknown> { id: string; texto: string; icono?: string; descripcion?: string; detalle?: string; valor: T; siempre?: boolean; separador?: string; ayuda?: string }
interface Rapida {
  tipo: 'elegir' | 'texto'
  placeholder: string
  prompt?: string
  valor?: string
  opciones?: OpcionRapida[]
  validar?: (v: string) => string | undefined
  vacio?: boolean
  listo: (v: unknown) => void
}
const usePila = create<{ pregunta: Pregunta | null; rapida: Rapida | null; anfitriones: number[] }>(() => ({ pregunta: null, rapida: null, anfitriones: [] }))

/** Pregunta como VS Code: devuelve el índice del botón elegido, o -1 si se canceló. */
export function preguntar(mensaje: string, botones: string[], detalle?: string): Promise<number> {
  return new Promise((listo) => usePila.setState({ pregunta: { mensaje, detalle, botones, listo: (i) => (usePila.setState({ pregunta: null }), listo(i)) } }))
}
/** Una lista con buscador: devuelve el valor elegido (undefined si se cerró). `texto` va en lo que se escribió. */
export function elegir<T>(placeholder: string, opciones: OpcionRapida<T>[]): Promise<{ valor: T; texto: string } | undefined> {
  return new Promise((listo) => usePila.setState({ rapida: { tipo: 'elegir', placeholder, opciones: opciones as OpcionRapida[], listo: (v) => (usePila.setState({ rapida: null }), listo(v as { valor: T; texto: string } | undefined)) } }))
}
/** Una caja de texto (InputBox): devuelve el texto, o undefined si se canceló. */
export function pedirTexto(o: { placeholder: string; prompt?: string; valor?: string; validar?: (v: string) => string | undefined; vacio?: boolean }): Promise<string | undefined> {
  return new Promise((listo) => usePila.setState({ rapida: { tipo: 'texto', ...o, listo: (v) => (usePila.setState({ rapida: null }), listo(v as string | undefined)) } }))
}

let siguiente = 0
export function Emergentes() {
  const [yo] = useState(() => ++siguiente)
  const { pregunta, rapida, anfitriones } = usePila()
  useEffect(() => {
    usePila.setState((s) => ({ anfitriones: [...s.anfitriones, yo] }))
    return () => usePila.setState((s) => ({ anfitriones: s.anfitriones.filter((x) => x !== yo) }))
  }, [yo])
  if (anfitriones[0] !== yo) return null
  return createPortal(<>{pregunta && <Dialogo p={pregunta} />}{rapida && <EntradaRapida r={rapida} />}</>, document.body)
}

function Dialogo({ p }: { p: Pregunta }) {
  const tr = useT()
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }, [])
  const [primera, ...resto] = p.mensaje.split('\n\n')
  return (
    <div className="fixed inset-0 z-[300] grid place-items-center bg-black/30" onPointerDown={(e) => e.target === e.currentTarget && p.listo(-1)}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={id}
        onKeyDown={(e) => {
          if (e.key === 'Escape') (e.stopPropagation(), p.listo(-1))
          if (e.key === 'Tab') {
            const bs = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
            const i = bs.indexOf(document.activeElement as HTMLButtonElement)
            e.preventDefault()
            bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus()
          }
        }}
        className="w-[min(560px,calc(100vw-40px))] rounded-[6px] border border-[var(--scm-rapida-borde)] bg-[var(--scm-dialogo)] p-5 text-[13px] text-foreground shadow-[0_0_8px_2px_rgb(0_0_0/0.36)]"
      >
        <div className="flex gap-4">
          <Codicon n="warning" className="!text-[32px] text-[var(--scm-aviso)]" />
          <div className="min-w-0 flex-1 pt-1">
            <p id={id} className="font-semibold whitespace-pre-line">{primera}</p>
            {resto.length > 0 && <p className="mt-3 whitespace-pre-line">{resto.join('\n\n')}</p>}
            {p.detalle && <p className="mt-3 text-[12px] whitespace-pre-line opacity-80">{p.detalle}</p>}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {p.botones.map((b, i) => <button key={b} type="button" onClick={() => p.listo(i)} className={cn('scm-boton !h-[26px] px-3', i > 0 && '!border-[var(--scm-caja-borde)] !bg-transparent !text-foreground hover:!bg-[var(--scm-hover)]')}>{b}</button>)}
          <button type="button" onClick={() => p.listo(-1)} className="scm-boton !h-[26px] !border-[var(--scm-caja-borde)] !bg-transparent px-3 !text-foreground hover:!bg-[var(--scm-hover)]">{tr('pantalla-scm.dialogo.cancelar')}</button>
        </div>
      </div>
    </div>
  )
}

/** VS Code: con la caja vacía, los «siempre» arriba y después los grupos; al escribir se filtra y los «siempre» van al final. */
export function filtrarRapida(ops: OpcionRapida[], q: string): OpcionRapida[] {
  const s = q.trim().toLowerCase()
  if (!s) return ops
  const coinciden = ops.filter((o) => !o.siempre && (o.texto.toLowerCase().includes(s) || (o.descripcion ?? '').toLowerCase().includes(s))).map((o) => ({ ...o, separador: undefined }))
  const siempre = ops.filter((o) => o.siempre).map((o, i) => ({ ...o, separador: i === 0 && coinciden.length ? '' : undefined }))
  return [...coinciden, ...siempre]
}

function EntradaRapida({ r }: { r: Rapida }) {
  const tr = useT()
  const [q, setQ] = useState(r.valor ?? '')
  const [i, setI] = useState(0)
  const lista = useRef<HTMLDivElement>(null)
  const caja = useRef<HTMLInputElement>(null)
  const idLista = useId()
  const ops = useMemo(() => (r.tipo === 'elegir' ? filtrarRapida(r.opciones ?? [], q) : []), [r, q])
  const error = r.tipo === 'texto' ? r.validar?.(q) : undefined
  useEffect(() => setI(0), [q])
  useEffect(() => {
    caja.current?.focus()
    caja.current?.select()
  }, [])
  useLayoutEffect(() => {
    lista.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [i])
  const aceptar = (j = i) => {
    if (r.tipo === 'texto') return !error && (q.trim() || r.vacio) ? r.listo(q.trim()) : undefined
    const o = ops[j]
    if (o) r.listo({ valor: o.valor, texto: q.trim() })
  }
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), r.listo(undefined))
    else if (e.key === 'Enter') (e.preventDefault(), aceptar())
    else if (e.key === 'ArrowDown' && ops.length) (e.preventDefault(), setI((x) => (x + 1) % ops.length))
    else if (e.key === 'ArrowUp' && ops.length) (e.preventDefault(), setI((x) => (x - 1 + ops.length) % ops.length))
    else if (e.key === 'PageDown' && ops.length) (e.preventDefault(), setI((x) => Math.min(ops.length - 1, x + 10)))
    else if (e.key === 'PageUp' && ops.length) (e.preventDefault(), setI((x) => Math.max(0, x - 10)))
  }
  return (
    <div className="fixed inset-0 z-[300]" onPointerDown={(e) => e.target === e.currentTarget && r.listo(undefined)}>
      <div role="dialog" aria-label={r.placeholder} className="scm-rapida absolute top-14 left-1/2 w-[min(600px,calc(100vw-40px))] -translate-x-1/2 pb-1.5" onKeyDown={tecla}>
        <div className="p-1.5 pb-1">
          <input
            ref={caja}
            role={r.tipo === 'elegir' ? 'combobox' : undefined}
            aria-expanded={r.tipo === 'elegir' ? true : undefined}
            aria-controls={r.tipo === 'elegir' ? idLista : undefined}
            aria-activedescendant={r.tipo === 'elegir' && ops[i] ? `${idLista}-${i}` : undefined}
            aria-label={r.tipo === 'elegir' ? tr('pantalla-scm.elegir.buscar_aria') : r.prompt ?? r.placeholder}
            placeholder={r.placeholder}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {r.tipo === 'texto' ? (
          <div className={cn('mx-1.5 px-1 text-[12px]', error ? 'rounded-b-sm border border-t-0 border-[#be1100] bg-[#5a1d1d] px-2 py-0.5 text-white' : 'opacity-80')} role={error ? 'alert' : undefined}>
            {error ?? (r.prompt ? `${r.prompt} (${t('pantalla-scm.elegir.entrar_confirmar')})` : t('pantalla-scm.elegir.entrar_confirmar'))}
          </div>
        ) : (
          <div ref={lista} id={idLista} role="listbox" aria-label={r.placeholder} className="max-h-[440px] overflow-y-auto">
            {!ops.length && <div className="px-[17px] py-0.5 text-[13px] opacity-80">{tr('pantalla-scm.elegir.sin_resultados')}</div>}
            {ops.map((o, j) => (
              <div key={o.id}>
                {o.separador !== undefined && j > 0 && <div className="scm-sep" role="presentation">{o.separador}</div>}
                {o.separador !== undefined && j === 0 && o.separador && <div className="scm-sep !border-t-0" role="presentation">{o.separador}</div>}
                <div id={`${idLista}-${j}`} role="option" aria-selected={j === i} title={o.ayuda} onPointerMove={() => setI(j)} onClick={() => aceptar(j)} className={cn('scm-op', o.detalle && 'min-h-[44px] items-start py-1')}>
                  {o.icono && <Codicon n={o.icono} className="mt-[3px] shrink-0" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-baseline">
                      <span className="truncate">{o.texto}</span>
                      {o.descripcion && <span className="scm-desc">{o.descripcion}</span>}
                    </span>
                    {o.detalle && <span className="block truncate text-[12px] opacity-70">{o.detalle}</span>}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Menú con submenús ────────────────────────────────────────────────────────────────────────────────────────────────
export interface ItemMenu { texto: string; ayuda?: string; hacer?: () => void; desactivada?: boolean; marcada?: boolean; sub?: ItemMenu[][] }
export type GruposMenu = ItemMenu[][]

export function MenuScm({ x, y, grupos, alCerrar, etiqueta, nivel = 0, alSalir, izq = 0 }: { x: number; y: number; grupos: GruposMenu; alCerrar: () => void; etiqueta?: string; nivel?: number; alSalir?: () => void; izq?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y, listo: false })
  const [abierto, setAbierto] = useState<{ clave: string; x: number; y: number; izq: number } | null>(null)
  const conCasillas = grupos.some((g) => g.some((o) => o.marcada !== undefined))
  const visibles = grupos.filter((g) => g.length)
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos({ x: x + r.width > innerWidth - 4 ? Math.max(4, x - r.width - izq) : x, y: y + r.height > innerHeight - 4 ? Math.max(4, innerHeight - r.height - 4) : y, listo: true })
  }, [x, y, izq])
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role^=menuitem]:not([aria-disabled=true])')?.focus()
    if (nivel) return
    const fuera = (e: Event) => !(e.target as Element)?.closest?.('.scm-menu') && alCerrar()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), alCerrar())
    addEventListener('pointerdown', fuera, true)
    addEventListener('keydown', esc, true)
    addEventListener('blur', alCerrar)
    addEventListener('resize', alCerrar)
    return () => (removeEventListener('pointerdown', fuera, true), removeEventListener('keydown', esc, true), removeEventListener('blur', alCerrar), removeEventListener('resize', alCerrar))
  }, [alCerrar, nivel])
  const abrirSub = (clave: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setAbierto({ clave, x: r.right + 2, y: r.top - 5, izq: r.width + 4 })
  }
  const mover = (e: React.KeyboardEvent) => {
    if (e.target !== document.activeElement || !(e.currentTarget as HTMLElement).contains(document.activeElement)) return
    const propios = [...(ref.current?.querySelectorAll<HTMLElement>(':scope > div > [role^=menuitem]:not([aria-disabled=true])') ?? [])]
    if (!propios.includes(document.activeElement as HTMLElement)) return
    const i = propios.indexOf(document.activeElement as HTMLElement)
    const ir = (j: number) => (e.preventDefault(), e.stopPropagation(), propios[(j + propios.length) % propios.length]?.focus())
    const el = document.activeElement as HTMLElement
    if (e.key === 'ArrowDown') ir(i + 1)
    else if (e.key === 'ArrowUp') ir(i - 1)
    else if (e.key === 'Home') ir(0)
    else if (e.key === 'End') ir(propios.length - 1)
    else if (e.key === 'ArrowRight' && el.dataset.sub) (e.preventDefault(), e.stopPropagation(), abrirSub(el.dataset.sub, el))
    else if (e.key === 'ArrowLeft' && nivel) (e.preventDefault(), e.stopPropagation(), alSalir?.())
    else if (e.key === 'Tab') (e.preventDefault(), alCerrar())
  }
  const subDe = (clave: string) => visibles.flat().find((o) => o.texto === clave)?.sub
  return createPortal(
    <div ref={ref} role="menu" aria-label={etiqueta} onKeyDown={mover} onContextMenu={(e) => e.preventDefault()} style={{ left: pos.x, top: pos.y, visibility: pos.listo ? undefined : 'hidden' }} className="scm-menu fixed z-[250] min-w-[160px] rounded-[5px] border border-[var(--scm-caja-borde)] bg-popover py-1 text-[13px] text-popover-foreground shadow-[0_2px_8px_rgb(0_0_0/0.36)]">
      {visibles.map((g, i) => (
        <div key={i} role="group" className="contents">
          {i > 0 && <div role="separator" className="mx-[1em] my-[5px] h-px bg-[var(--scm-separador)]" />}
          {g.map((o) => (
            <button
              key={o.texto}
              type="button"
              role={o.marcada === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={o.marcada}
              aria-haspopup={o.sub ? 'menu' : undefined}
              aria-expanded={o.sub ? abierto?.clave === o.texto : undefined}
              aria-disabled={o.desactivada || undefined}
              data-sub={o.sub ? o.texto : undefined}
              disabled={o.desactivada}
              title={o.ayuda}
              onPointerEnter={(e) => (o.sub && !o.desactivada ? abrirSub(o.texto, e.currentTarget) : setAbierto(null))}
              onClick={(e) => (o.sub ? abrirSub(o.texto, e.currentTarget) : (alCerrar(), o.hacer?.()))}
              className={cn('mx-1 flex h-[26px] w-[calc(100%-8px)] cursor-pointer items-center rounded-[3px] text-left whitespace-nowrap outline-none hover:bg-[var(--seleccion-menu)] hover:text-[var(--seleccion-menu-texto)] focus-visible:bg-[var(--seleccion-menu)] focus-visible:text-[var(--seleccion-menu-texto)] disabled:cursor-default disabled:opacity-40', abierto?.clave === o.texto && 'bg-[var(--seleccion-menu)] text-[var(--seleccion-menu-texto)]')}
            >
              <span className="grid w-[2em] shrink-0 place-items-center">{conCasillas && o.marcada && <Codicon n="check" />}</span>
              <span className="flex-1 pr-[2em]">{o.texto}</span>
              {o.sub && <Codicon n="chevron-right" className="mr-1.5 !text-[14px]" />}
            </button>
          ))}
        </div>
      ))}
      {abierto && subDe(abierto.clave) && (
        <MenuScm key={abierto.clave} x={abierto.x} y={abierto.y} izq={abierto.izq} grupos={subDe(abierto.clave)!} alCerrar={alCerrar} nivel={nivel + 1} etiqueta={abierto.clave} alSalir={() => {
          const el = ref.current?.querySelector<HTMLElement>(`[data-sub="${CSS.escape(abierto.clave)}"]`)
          setAbierto(null)
          el?.focus()
        }} />
      )}
    </div>,
    document.body,
  )
}
