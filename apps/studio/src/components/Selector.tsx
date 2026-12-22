/**
 * Selector propio de Puzel, en lugar del <select> del sistema (que en Windows se ve como una lista blanca y cuadrada que
 * no combina, y en tema oscuro llega a mostrar las opciones en blanco sobre blanco). El botón se ve como los demás
 * botones de Puzel; la lista se abre encima de todo, con el fondo del tema, y no se sale de la ventana (si abajo no
 * cabe, se abre hacia arriba). Con muchas opciones muestra un buscador arriba.
 *
 * Teclado: flechas, Inicio/Fin, RePág/AvPág, Enter o Espacio para elegir, Escape para cerrar, y escribir la primera
 * letra salta a esa opción (cuando no hay buscador). Las opciones apagadas se saltan.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search } from '@/components/icons'
import { cn } from '@/lib/cn'
import { t as tr } from '@/lib/idioma'
import { agrupar, CON_BUSCADOR, filtrar, mover, porLetras, primeraHabilitada, type OpcionBase } from './selector-logica'

export interface OpcionSelector extends OpcionBase {
  /** ícono a la izquierda (decorativo: se oculta a lectores de pantalla) */
  icono?: ReactNode
  /** texto chico a la derecha, en gris */
  detalle?: ReactNode
  /** estilo del texto de la opción (p. ej. cada letra mostrada en su propia letra) */
  estilo?: CSSProperties
}

export interface SelectorProps {
  valor: string
  onCambio: (valor: string) => void
  opciones: OpcionSelector[]
  /** nombre para lectores de pantalla; si hay un <label htmlFor={id}>, puede omitirse */
  etiqueta?: string
  id?: string
  /** «compacto»: el de la barra del chat (sin borde, chico); «normal»: como un botón de Puzel */
  tamano?: 'compacto' | 'normal' | 'grande'
  /** «boton»: con relieve como los botones; «campo»: como una caja de texto; «plano»: sin borde */
  estilo?: 'boton' | 'campo' | 'plano'
  /** lo que se ve en el botón en vez del texto de la opción elegida */
  textoBoton?: ReactNode
  /** ícono fijo del botón (si no, usa el de la opción elegida) */
  icono?: ReactNode
  /** qué decir si no hay ninguna elegida */
  vacio?: string
  /** ancho mínimo del menú (nunca menor que el botón) */
  anchoMenu?: number
  /** forzar el buscador (por defecto aparece con más de 10 opciones) */
  buscador?: boolean
  disabled?: boolean
  className?: string
  /** clases de la lista desplegada */
  classNameMenu?: string
}

export function Selector({
  valor,
  onCambio,
  opciones,
  etiqueta,
  id,
  tamano = 'normal',
  estilo = tamano === 'compacto' ? 'plano' : 'boton',
  textoBoton,
  icono,
  vacio = tr('pantalla-marco.selector.elegir'),
  anchoMenu,
  buscador,
  disabled,
  className,
  classNameMenu,
}: SelectorProps) {
  const propio = useId()
  const idBoton = id ?? `sel-${propio}`
  const idLista = `${idBoton}-lista`
  const [abierta, setAbierta] = useState(false)
  const [activa, setActiva] = useState(-1)
  const [q, setQ] = useState('')
  const [lugar, setLugar] = useState<{ left: number; top?: number; bottom?: number; minWidth: number; maxWidth: number; alto: number } | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const caja = useRef<HTMLDivElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const entrada = useRef<HTMLInputElement>(null)
  const letras = useRef({ t: '', cuando: 0 })

  const conBuscador = buscador ?? opciones.length > CON_BUSCADOR
  const { grupos, planas } = useMemo(() => agrupar(filtrar(opciones, conBuscador ? q : '')), [opciones, q, conBuscador])
  const actual = opciones.find((o) => o.valor === valor)
  const hayGrupos = grupos.some((g) => g.titulo)

  const ubicar = () => {
    const r = boton.current?.getBoundingClientRect()
    if (!r) return
    const abajo = window.innerHeight - r.bottom - 8
    const arriba = r.top - 8
    let maxWidth = Math.max(160, Math.min(440, window.innerWidth - 16))
    let minWidth = Math.min(Math.max(r.width, anchoMenu ?? 0), maxWidth)
    // si el menú más ancho no entra a la derecha, se corre a la izquierda
    const left0 = Math.max(8, Math.min(r.left, window.innerWidth - minWidth - 8))
    // con buscador el ancho queda fijo (si no, la lista se encoge al filtrar); sin él, que no pase el borde derecho
    const fijo = conBuscador ? Math.min(Math.max(minWidth, 320), maxWidth) : 0
    const left = fijo ? Math.max(8, Math.min(r.left, window.innerWidth - fijo - 8)) : left0
    maxWidth = fijo || Math.min(maxWidth, window.innerWidth - left - 8)
    minWidth = fijo || minWidth
    if (abajo >= 280 || abajo >= arriba) setLugar({ left, top: r.bottom + 4, minWidth, maxWidth, alto: Math.min(380, abajo) })
    else setLugar({ left, bottom: window.innerHeight - r.top + 4, minWidth, maxWidth, alto: Math.min(380, arriba) })
  }
  const abrir = (cual?: 'inicio' | 'fin') => {
    if (disabled || !opciones.length) return
    ubicar()
    setQ('')
    const todas = agrupar(opciones).planas
    const i = todas.findIndex((o) => o.valor === valor && !o.deshabilitada)
    setActiva(cual ? primeraHabilitada(todas, cual) : i >= 0 ? i : primeraHabilitada(todas, 'inicio'))
    setAbierta(true)
  }
  const cerrar = (volver = true) => {
    setAbierta(false)
    if (volver) boton.current?.focus()
  }
  const elegir = (i: number) => {
    const o = planas[i]
    if (!o || o.deshabilitada) return
    if (o.valor !== valor) onCambio(o.valor)
    cerrar()
  }

  useLayoutEffect(() => {
    if (abierta) (entrada.current ?? lista.current)?.focus()
  }, [abierta])
  // que la activa siempre se vea
  useEffect(() => {
    if (abierta && activa >= 0) document.getElementById(`${idLista}-${activa}`)?.scrollIntoView({ block: 'nearest' })
  }, [abierta, activa, idLista])
  // al buscar, la activa pasa a la primera que queda
  useEffect(() => {
    if (abierta && conBuscador) setActiva(primeraHabilitada(planas, 'inicio'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])
  useEffect(() => {
    if (!abierta) return
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node
      if (!caja.current?.contains(t) && !boton.current?.contains(t)) cerrar(false)
    }
    const mover = (e: Event) => {
      if (e.target instanceof Node && caja.current?.contains(e.target)) return
      ubicar()
    }
    document.addEventListener('pointerdown', fuera, true)
    window.addEventListener('resize', mover)
    window.addEventListener('scroll', mover, true)
    return () => {
      document.removeEventListener('pointerdown', fuera, true)
      window.removeEventListener('resize', mover)
      window.removeEventListener('scroll', mover, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierta])

  const teclaBoton = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') return (e.preventDefault(), abrir())
    if (e.key === 'ArrowUp') return (e.preventDefault(), abrir())
    if (e.key === 'Home') return (e.preventDefault(), abrir('inicio'))
    if (e.key === 'End') return (e.preventDefault(), abrir('fin'))
  }
  const teclaLista = (e: KeyboardEvent) => {
    const ir = (i: number) => (e.preventDefault(), i >= 0 && setActiva(i))
    if (e.key === 'ArrowDown') return ir(mover(planas, activa, 1))
    if (e.key === 'ArrowUp') return ir(mover(planas, activa, -1))
    if (e.key === 'PageDown') return ir(mover(planas, activa, 8))
    if (e.key === 'PageUp') return ir(mover(planas, activa, -8))
    // en el buscador, Inicio/Fin y Espacio son para el texto
    if (!conBuscador && e.key === 'Home') return ir(primeraHabilitada(planas, 'inicio'))
    if (!conBuscador && e.key === 'End') return ir(primeraHabilitada(planas, 'fin'))
    if (e.key === 'Enter' || (!conBuscador && e.key === ' ')) return (e.preventDefault(), elegir(activa))
    if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), cerrar())
    if (e.key === 'Tab') return cerrar(false)
    if (!conBuscador && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ahora = Date.now()
      letras.current = { t: (ahora - letras.current.cuando < 700 ? letras.current.t : '') + e.key, cuando: ahora }
      const k = porLetras(planas, activa, letras.current.t)
      if (k >= 0) ir(k)
    }
  }

  const compacto = tamano === 'compacto'
  const iconoBoton = icono ?? actual?.icono
  const activaId = activa >= 0 && planas[activa] ? `${idLista}-${activa}` : undefined
  let i = -1
  return (
    <>
      <button
        ref={boton}
        id={idBoton}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierta}
        aria-controls={abierta ? idLista : undefined}
        aria-label={etiqueta ? `${etiqueta}: ${actual?.texto ?? vacio}` : undefined}
        disabled={disabled}
        onClick={() => (abierta ? cerrar() : abrir())}
        onKeyDown={teclaBoton}
        className={cn(
          'inline-flex max-w-full min-w-0 shrink-0 cursor-pointer items-center gap-2 text-left whitespace-nowrap transition-[background-color,border-color,color,box-shadow,filter] select-none',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-default disabled:opacity-55',
          '[&_svg]:shrink-0',
          compacto && 'h-7 gap-1.5 rounded-md px-2 text-xs [&_svg]:size-3.5',
          tamano === 'normal' && 'h-9 rounded-lg px-3 text-[13px] [&_svg]:size-4',
          tamano === 'grande' && 'h-11 rounded-lg px-3 text-sm [&_svg]:size-4',
          estilo === 'boton' && 'pz-gris font-medium',
          estilo === 'campo' && 'bg-[var(--campo)] text-foreground hover:bg-[var(--boton-gris)]',
          estilo === 'plano' && 'text-muted-foreground hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground',
          className,
        )}
      >
        {iconoBoton ? <span aria-hidden className="grid shrink-0 place-items-center opacity-85">{iconoBoton}</span> : null}
        <span className={cn('min-w-0 flex-1 truncate', !actual && !textoBoton && 'text-muted-foreground')} style={textoBoton ? undefined : actual?.estilo}>{textoBoton ?? actual?.texto ?? vacio}</span>
        <ChevronDown aria-hidden className={cn('opacity-60 transition-transform', abierta && 'rotate-180')} />
      </button>
      {abierta &&
        lugar &&
        createPortal(
          <div
            ref={caja}
            className={cn('puzel-pop fixed z-[1000] flex flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-[0_8px_28px_rgb(0_0_0/0.3)]', classNameMenu)}
            style={{ left: lugar.left, top: lugar.top, bottom: lugar.bottom, minWidth: lugar.minWidth, maxWidth: lugar.maxWidth, maxHeight: lugar.alto }}
          >
            {conBuscador && (
              <div className="flex shrink-0 items-center gap-2 bg-muted/60 px-3">
                <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <input
                  ref={entrada}
                  type="text"
                  role="combobox"
                  aria-label={tr('pantalla-marco.selector.buscar_en', { que: etiqueta ?? tr('pantalla-marco.selector.la_lista') })}
                  aria-expanded
                  aria-controls={idLista}
                  aria-autocomplete="list"
                  aria-activedescendant={activaId}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={tr('pantalla-marco.selector.buscar_placeholder')}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={teclaLista}
                  className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
            )}
            <div
              ref={lista}
              id={idLista}
              role="listbox"
              tabIndex={conBuscador ? -1 : 0}
              aria-labelledby={etiqueta ? undefined : idBoton}
              aria-label={etiqueta}
              aria-activedescendant={conBuscador ? undefined : activaId}
              onKeyDown={conBuscador ? undefined : teclaLista}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 outline-none"
            >
              {!planas.length && <p className="px-3 py-3 text-sm text-muted-foreground">{tr('pantalla-marco.selector.sin_resultados')}</p>}
              {grupos.map(({ titulo, xs }, gi) => {
                const filas = xs.map((o) => {
                  i++
                  const j = i
                  const elegida = o.valor === valor
                  return (
                    <div
                      key={o.valor}
                      id={`${idLista}-${j}`}
                      role="option"
                      aria-selected={elegida}
                      aria-disabled={o.deshabilitada || undefined}
                      onPointerMove={() => !o.deshabilitada && j !== activa && setActiva(j)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => elegir(j)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 text-left [&_svg]:size-4 [&_svg]:shrink-0',
                        compacto ? 'py-1.5 text-[13px]' : 'py-2 text-sm',
                        o.deshabilitada ? 'cursor-default opacity-45' : 'cursor-pointer',
                        j === activa && 'bg-accent text-accent-foreground',
                        elegida && 'font-medium',
                      )}
                    >
                      {o.icono ? <span aria-hidden className="grid shrink-0 place-items-center text-muted-foreground">{o.icono}</span> : null}
                      <span className="min-w-0 flex-1 truncate" style={o.estilo}>{o.texto}</span>
                      {o.detalle ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{o.detalle}</span> : null}
                      <Check aria-hidden className={cn('text-primary', !elegida && 'invisible')} />
                    </div>
                  )
                })
                if (!hayGrupos || !titulo) return <div key={`g${gi}`} role="presentation">{filas}</div>
                const idG = `${idLista}-g${gi}`
                return (
                  <div key={`g${gi}`} role="group" aria-labelledby={idG}>
                    <div id={idG} role="presentation" className="sticky -top-1 z-10 bg-popover px-2.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                      {titulo}
                    </div>
                    {filas}
                  </div>
                )
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
