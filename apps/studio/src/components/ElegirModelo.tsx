/**
 * Elegir qué IA trabaja: una lista desplegable propia (el <select> del sistema no admite imágenes) con el símbolo de cada
 * programa al lado, igual que en la terminal, y los modelos agrupados por cómo se pagan. Se usa con el teclado: flechas,
 * Inicio/Fin, Enter o Espacio para elegir, Escape para cerrar, y escribir la primera letra salta a ese modelo.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { logoDe } from '@/components/LogoDe'
import { cn } from '@/lib/cn'

export interface OpcionIA { agente: string; modelo: string; titulo: string; programa?: string }
type Grupo = 'gratis' | 'plan' | 'cuenta' | 'uso'
/** Igual que cobroDe (packages/puzel/src/gasto.ts). */
const grupoDe = (o: OpcionIA): Grupo => (o.modelo.endsWith('-free') ? 'gratis' : o.modelo.startsWith('opencode-go/') ? 'plan' : o.agente === 'claude' ? 'cuenta' : 'uso')
const GRUPO: Record<Grupo, string> = {
  gratis: 'Gratis',
  plan: 'Con tu plan OpenCode Go',
  cuenta: 'Con tu cuenta de Claude',
  uso: 'Cobran por uso',
}
const ORDEN: Grupo[] = ['gratis', 'plan', 'cuenta', 'uso']
/** «DeepSeek V4.1 Flash, gratis» → «DeepSeek V4.1 Flash»: dentro de la lista, el encabezado ya dice cómo se paga. */
const nombre = (o: OpcionIA) => o.titulo.split(',')[0]!.trim()

/** El símbolo del programa: OpenCode con su logo oficial; Claude Code con el que pone en su propio título (✳). */
export function LogoIA({ agente, className }: { agente: string; className?: string }) {
  if (agente === 'claude') return <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center text-[15px] leading-none text-[#c96442] dark:text-[#e8be74]', className)}>✳</span>
  const l = agente === 'opencode' ? logoDe('opencode') : null
  if (l?.claro)
    return (
      <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center', className)}>
        <img src={l.claro} alt="" className={cn('h-3.5 w-auto', l.oscuro && 'dark:hidden')} />
        {l.oscuro && <img src={l.oscuro} alt="" className="h-3.5 w-auto not-dark:hidden" />}
      </span>
    )
  return <span aria-hidden className={cn('grid w-4 shrink-0 place-items-center', className)}><span className="size-2 rounded-full bg-muted-foreground/60" /></span>
}

export function ElegirModelo({
  opciones,
  valor,
  alElegir,
  etiqueta,
  id,
  chico,
  disabled,
  className,
}: {
  opciones: OpcionIA[]
  /** el modelo elegido */
  valor: string
  alElegir: (o: OpcionIA) => void
  /** para lectores de pantalla, si no hay un <label htmlFor> */
  etiqueta?: string
  id?: string
  /** la versión chica, para la barra del chat */
  chico?: boolean
  disabled?: boolean
  className?: string
}) {
  const propio = useId()
  const idBoton = id ?? `ia-${propio}`
  const idLista = `${idBoton}-lista`
  const [abierta, setAbierta] = useState(false)
  const [activa, setActiva] = useState(0)
  const [lugar, setLugar] = useState<{ left: number; top?: number; bottom?: number; width: number; alto: number } | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const letras = useRef({ t: '', cuando: 0 })

  // en el orden de los grupos, para que las flechas sigan lo que se ve
  const grupos = useMemo(() => ORDEN.map((g) => ({ g, xs: opciones.filter((o) => grupoDe(o) === g) })).filter((x) => x.xs.length), [opciones])
  const planas = useMemo(() => grupos.flatMap((x) => x.xs), [grupos])
  const actual = opciones.find((o) => o.modelo === valor) ?? opciones[0]

  const ubicar = () => {
    const r = boton.current?.getBoundingClientRect()
    if (!r) return
    const abajo = window.innerHeight - r.bottom - 8
    const arriba = r.top - 8
    const width = Math.min(Math.max(r.width, 300), window.innerWidth - 16)
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
    // se abre hacia donde haya más espacio (en el chat, que está abajo, se abre hacia arriba)
    if (abajo >= 320 || abajo >= arriba) setLugar({ left, top: r.bottom + 4, width, alto: Math.min(420, abajo) })
    else setLugar({ left, bottom: window.innerHeight - r.top + 4, width, alto: Math.min(420, arriba) })
  }
  const abrir = (cual?: number) => {
    if (disabled || !planas.length) return
    ubicar()
    setActiva(cual ?? Math.max(0, planas.findIndex((o) => o.modelo === actual?.modelo)))
    setAbierta(true)
  }
  const cerrar = (volver = true) => {
    setAbierta(false)
    if (volver) boton.current?.focus()
  }
  const elegir = (i: number) => {
    const o = planas[i]
    if (o) alElegir(o)
    cerrar()
  }

  useLayoutEffect(() => {
    if (abierta) lista.current?.focus()
  }, [abierta])
  // que la activa siempre se vea
  useEffect(() => {
    if (abierta) document.getElementById(`${idLista}-${activa}`)?.scrollIntoView({ block: 'nearest' })
  }, [abierta, activa, idLista])
  useEffect(() => {
    if (!abierta) return
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node
      if (!lista.current?.contains(t) && !boton.current?.contains(t)) cerrar(false)
    }
    const mover = () => ubicar()
    document.addEventListener('pointerdown', fuera, true)
    window.addEventListener('resize', mover)
    window.addEventListener('scroll', mover, true)
    return () => {
      document.removeEventListener('pointerdown', fuera, true)
      window.removeEventListener('resize', mover)
      window.removeEventListener('scroll', mover, true)
    }
  }, [abierta])

  const teclaBoton = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      abrir()
    }
  }
  const teclaLista = (e: KeyboardEvent) => {
    const n = planas.length
    const ir = (i: number) => (e.preventDefault(), setActiva(Math.max(0, Math.min(n - 1, i))))
    if (e.key === 'ArrowDown') return ir(activa + 1)
    if (e.key === 'ArrowUp') return ir(activa - 1)
    if (e.key === 'Home') return ir(0)
    if (e.key === 'End') return ir(n - 1)
    if (e.key === 'PageDown') return ir(activa + 8)
    if (e.key === 'PageUp') return ir(activa - 8)
    if (e.key === 'Enter' || e.key === ' ') return (e.preventDefault(), elegir(activa))
    if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), cerrar())
    if (e.key === 'Tab') return cerrar(false)
    if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ahora = Date.now()
      letras.current = { t: (ahora - letras.current.cuando < 700 ? letras.current.t : '') + e.key.toLowerCase(), cuando: ahora }
      const t = letras.current.t
      const i = planas.findIndex((o, j) => j > (t.length === 1 ? activa : activa - 1) && nombre(o).toLowerCase().startsWith(t))
      const k = i >= 0 ? i : planas.findIndex((o) => nombre(o).toLowerCase().startsWith(t))
      if (k >= 0) ir(k)
    }
  }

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
        aria-label={etiqueta ? `${etiqueta}: ${actual?.titulo ?? 'ninguna'}` : undefined}
        disabled={disabled || !planas.length}
        onClick={() => (abierta ? cerrar() : abrir())}
        onKeyDown={teclaBoton}
        className={cn(
          'inline-flex min-w-0 cursor-pointer items-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-60',
          chico ? 'h-7 max-w-56 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground' : 'h-11 w-full rounded-lg border border-input bg-background px-3 text-foreground hover:bg-accent/50',
          className,
        )}
      >
        {actual ? <LogoIA agente={actual.agente} /> : null}
        <span className="min-w-0 flex-1 truncate">{actual ? actual.titulo : 'Falta instalar una IA'}</span>
        <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 opacity-70">
          <path d="M5.5 8l4.5 4.5L14.5 8" />
        </svg>
      </button>
      {abierta &&
        lugar &&
        createPortal(
          <div
            ref={lista}
            id={idLista}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={idBoton}
            aria-activedescendant={`${idLista}-${activa}`}
            onKeyDown={teclaLista}
            className="fixed z-[1000] overflow-y-auto rounded-xl border bg-popover px-1 pb-1 text-popover-foreground shadow-xl outline-none"
            style={{ left: lugar.left, top: lugar.top, bottom: lugar.bottom, width: lugar.width, maxHeight: lugar.alto }}
          >
            {grupos.map(({ g, xs }) => (
              <div key={g} role="group" aria-labelledby={`${idLista}-g-${g}`}>
                <div id={`${idLista}-g-${g}`} role="presentation" className="sticky top-0 z-10 bg-popover px-2.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {GRUPO[g]}
                </div>
                {xs.map((o) => {
                  i++
                  const j = i
                  const elegida = o.modelo === actual?.modelo
                  return (
                    <div
                      key={`${o.agente}|${o.modelo}`}
                      id={`${idLista}-${j}`}
                      role="option"
                      aria-selected={elegida}
                      onPointerMove={() => j !== activa && setActiva(j)}
                      onClick={() => elegir(j)}
                      className={cn('flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm', j === activa && 'bg-accent ring-2 ring-ring ring-inset')}
                    >
                      <LogoIA agente={o.agente} />
                      <span className="min-w-0 flex-1 truncate">{nombre(o)}</span>
                      {o.programa && !chico && <span className="shrink-0 text-xs text-muted-foreground">{o.programa}</span>}
                      <span aria-hidden className={cn('w-4 shrink-0 text-center', elegida ? 'text-foreground' : 'invisible')}>✓</span>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
