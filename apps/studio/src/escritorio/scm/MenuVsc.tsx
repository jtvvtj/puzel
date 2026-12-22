/**
 * Un menú como los de VS Code (src/vs/base/browser/ui/menu): contextual (en la posición del mouse) o desplegable (bajo un
 * botón), con grupos separados por una raya, casillas (✓) y teclado: flechas, Inicio/Fin, Enter/Espacio, Escape.
 * Cada opción puede llevar una ayuda simple (tooltip) además del texto de VS Code.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'
import { Codicon } from './Codicon'
import './decoraciones-git.css'

export interface OpcionVsc { texto: string; ayuda?: string; hacer: () => void; marcada?: boolean; desactivada?: boolean }
/** Grupos de opciones: entre grupo y grupo va un separador. */
export type GruposVsc = OpcionVsc[][]

export function MenuVsc({ x, y, grupos, alCerrar, etiqueta }: { x: number; y: number; grupos: GruposVsc; alCerrar: () => void; etiqueta?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })
  const conCasillas = grupos.some((g) => g.some((o) => o.marcada !== undefined))
  // que no se salga de la ventana (VS Code lo da vuelta hacia arriba / la izquierda)
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos({ x: x + r.width > innerWidth - 4 ? Math.max(4, x - r.width) : x, y: y + r.height > innerHeight - 4 ? Math.max(4, y - r.height) : y })
  }, [x, y])
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role^=menuitem]:not([aria-disabled=true])')?.focus()
    const fuera = (e: Event) => !ref.current?.contains(e.target as Node) && alCerrar()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), alCerrar())
    addEventListener('pointerdown', fuera, true)
    addEventListener('keydown', esc, true)
    addEventListener('blur', alCerrar)
    addEventListener('resize', alCerrar)
    return () => (removeEventListener('pointerdown', fuera, true), removeEventListener('keydown', esc, true), removeEventListener('blur', alCerrar), removeEventListener('resize', alCerrar))
  }, [alCerrar])
  const mover = (e: React.KeyboardEvent) => {
    const xs = [...(ref.current?.querySelectorAll<HTMLElement>('[role^=menuitem]:not([aria-disabled=true])') ?? [])]
    const i = xs.indexOf(document.activeElement as HTMLElement)
    const ir = (j: number) => (e.preventDefault(), xs[(j + xs.length) % xs.length]?.focus())
    if (e.key === 'ArrowDown') ir(i + 1)
    else if (e.key === 'ArrowUp') ir(i - 1)
    else if (e.key === 'Home') ir(0)
    else if (e.key === 'End') ir(xs.length - 1)
    else if (e.key === 'Tab') (e.preventDefault(), alCerrar())
  }
  const visibles = grupos.filter((g) => g.length)
  return createPortal(
    <div ref={ref} role="menu" aria-label={etiqueta} onKeyDown={mover} onContextMenu={(e) => e.preventDefault()} style={{ left: pos.x, top: pos.y }} className="menu-vsc fixed z-[200] min-w-[160px] rounded-[5px] border border-input bg-popover py-1 text-[13px] text-popover-foreground shadow-[0_2px_8px_rgb(0_0_0/0.36)]">
      {visibles.map((g, i) => (
        <div key={i} role="group">
          {i > 0 && <div role="separator" className="mx-0 my-1 h-px bg-border" />}
          {g.map((o) => (
            <button
              key={o.texto}
              type="button"
              role={o.marcada === undefined ? 'menuitem' : 'menuitemcheckbox'}
              aria-checked={o.marcada}
              aria-disabled={o.desactivada || undefined}
              disabled={o.desactivada}
              title={o.ayuda}
              onClick={() => (alCerrar(), o.hacer())}
              className={cn('mx-1 flex h-[26px] w-[calc(100%-8px)] cursor-pointer items-center rounded-[3px] pr-[2em] text-left whitespace-nowrap outline-none hover:bg-[var(--seleccion-menu)] hover:text-[var(--seleccion-menu-texto)] focus-visible:bg-[var(--seleccion-menu)] focus-visible:text-[var(--seleccion-menu-texto)] disabled:cursor-default disabled:opacity-40', conCasillas ? 'pl-0' : 'pl-[2em]')}
            >
              {conCasillas && <span className="grid w-[2em] shrink-0 place-items-center">{o.marcada && <Codicon n="check" />}</span>}
              {o.texto}
            </button>
          ))}
        </div>
      ))}
    </div>,
    document.body,
  )
}
