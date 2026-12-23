/**
 * Primitivas de UI del Studio (sin dependencias extra): botones, kbd, diálogo/drawer nativos
 * (<dialog> → foco atrapado, Esc y top-layer gratis), popover, resaltado de búsqueda, estados vacíos y toasts.
 */
import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from '@/components/icons'
import { create } from 'zustand'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { normalize } from './book/text'

// ---------------------------------------------------------------- botones

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm'

export function btn({ variant = 'outline', size = 'sm', className }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,opacity] select-none',
    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
    'disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
    variant === 'primary' && 'pz-azul',
    variant === 'secondary' && 'pz-gris',
    variant === 'outline' && 'pz-gris',
    variant === 'ghost' && 'text-muted-foreground hover:bg-accent hover:text-foreground',
    variant === 'danger' && 'pz-rojo',
    size === 'xs' && 'h-7 px-2 text-xs [&_svg]:size-3.5',
    size === 'sm' && 'h-8 px-3 text-[13px]',
    size === 'md' && 'h-10 px-4 text-sm',
    size === 'lg' && 'h-12 px-5 text-base',
    size === 'icon' && 'size-9',
    size === 'icon-sm' && 'size-8 [&_svg]:size-3.5',
    className,
  )
}

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  ({ variant, size, className, type = 'button', ...rest }, ref) => <button ref={ref} type={type} className={btn({ variant, size, className })} {...rest} />,
)
Button.displayName = 'Button'

export const Kbd = ({ children, className }: { children: ReactNode; className?: string }) => (
  <kbd className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded bg-[var(--boton-gris)] px-1 font-sans text-[10px] font-medium text-muted-foreground', className)}>
    {children}
  </kbd>
)

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
export const modKey = isMac ? '⌘' : 'Ctrl'

// ---------------------------------------------------------------- diálogo / drawer

type DialogProps = {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** center: modal · left/right: drawer lateral · top: paleta de comandos */
  side?: 'center' | 'left' | 'right' | 'top'
  className?: string
  hideTitle?: boolean
  initialFocus?: string
}

export function Dialog({ open, onClose, title, description, children, footer, side = 'center', className, hideTitle, initialFocus }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descId = useId()
  const t = useT()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      if (initialFocus) d.querySelector<HTMLElement>(initialFocus)?.focus()
    } else if (!open && d.open) d.close()
  }, [open, initialFocus])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        'puzel-dialog m-0 max-h-none max-w-none bg-transparent p-0 text-foreground backdrop:bg-black/40 backdrop:backdrop-blur-[2px]',
        side === 'center' && 'puzel-dialog-center',
        side === 'top' && 'puzel-dialog-top',
        (side === 'left' || side === 'right') && 'puzel-dialog-drawer h-dvh max-h-dvh',
        side === 'left' && 'puzel-dialog-left mr-auto',
        side === 'right' && 'puzel-dialog-right ml-auto',
      )}
    >
      {open && (
        <div
          className={cn(
            'flex flex-col overflow-hidden bg-popover text-popover-foreground shadow-[0_10px_40px_rgb(0_0_0/0.35)]',
            // con tope de alto: si no, una ficha larga se sale de la ventana y no se puede bajar
            side === 'center' && 'mx-auto mt-[12vh] max-h-[82dvh] w-[calc(100vw-2rem)] max-w-md rounded-2xl',
            side === 'top' && 'mx-auto mt-[10vh] max-h-[84dvh] w-[calc(100vw-2rem)] max-w-2xl rounded-2xl',
            (side === 'left' || side === 'right') && 'h-full w-[min(88vw,22rem)]',
            side === 'left' && 'rounded-r-2xl',
            side === 'right' && 'rounded-l-2xl',
            className,
          )}
        >
          <div className={cn('flex shrink-0 items-start gap-3 px-5 pt-4 pb-3', hideTitle && 'sr-only')}>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-base font-semibold tracking-tight">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-0.5 text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t('pantalla-resto-2.ui.cerrar')} className="-mt-1 -mr-2">
              <X />
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 bg-muted/60 px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

// ---------------------------------------------------------------- popover

/** Menú desplegable simple: cierra con Esc / click fuera y devuelve el foco al disparador. */
export function Popover({
  trigger,
  children,
  align = 'end',
  className,
  label,
}: {
  trigger: (p: { open: boolean; toggle: () => void; props: Record<string, unknown> }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
  className?: string
  label: string
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        wrap.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>('[role="menu"] button, [role="menu"] a, [role="menu"] input')?.focus())
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const close = () => setOpen(false)
  return (
    <div ref={wrap} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o), props: { 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': open ? id : undefined } })}
      {open && (
        <div
          id={id}
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
            e.preventDefault()
            const els = [...(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a'))]
            const k = els.indexOf(document.activeElement as HTMLElement)
            els[(k + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus()
          }}
          className={cn(
            'puzel-pop absolute top-full z-50 mt-1.5 min-w-52 rounded-xl bg-popover p-1 text-popover-foreground shadow-[0_8px_28px_rgb(0_0_0/0.3)]',
            align === 'end' ? 'right-0' : 'left-0',
            className,
          )}
        >
          {children(close)}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ children, onClick, icon, danger, hint }: { children: ReactNode; onClick: () => void; icon?: ReactNode; danger?: boolean; hint?: ReactNode }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] outline-none hover:bg-accent focus-visible:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground',
        danger && 'text-destructive [&_svg]:text-destructive',
      )}
    >
      {icon}
      <span className="flex-1">{children}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </button>
  )
}

// ---------------------------------------------------------------- resaltado

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Resalta los términos (ya normalizados) dentro del texto, tolerando tildes:
 * se compara contra la versión normalizada y se corta el texto original en las mismas posiciones.
 */
export function Highlight({ text, terms, className }: { text: string; terms?: string[]; className?: string }) {
  if (!terms?.length || !text) return <span className={className}>{text}</span>
  const norm = normalize(text)
  // normalize() puede cambiar la longitud (NFD) → solo resaltar si se mantiene 1:1
  if (norm.length !== text.length) return <span className={className}>{text}</span>
  const re = new RegExp(terms.map(escapeRe).join('|'), 'g')
  const parts: ReactNode[] = []
  let last = 0
  for (const m of norm.matchAll(re)) {
    if (!m[0]) continue
    const s = m.index
    if (s > last) parts.push(text.slice(last, s))
    parts.push(
      <mark key={s} className="rounded-[3px] bg-primary/15 px-px text-foreground">
        {text.slice(s, s + m[0].length)}
      </mark>,
    )
    last = s + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <span className={className}>{parts}</span>
}

// ---------------------------------------------------------------- estados vacíos

export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center px-6 py-16 text-center', className)}>
      {icon && <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-[var(--boton-gris)] text-muted-foreground [&_svg]:size-5">{icon}</div>}
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      {children && <div className="mt-1.5 text-sm text-pretty text-muted-foreground">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- toasts

type Toast = { id: number; message: ReactNode; action?: { label: string; onClick: () => void } }
const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }))
let tid = 0
/** Devuelve cómo quitarlo antes de tiempo, para lo que deja de ser cierto. */
export function toast(message: ReactNode, action?: Toast['action'], ms = 3200): () => void {
  const id = ++tid
  useToasts.setState((s) => ({ list: [...s.list.slice(-2), { id, message, action }] }))
  const quitar = () => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }))
  setTimeout(quitar, ms)
  return quitar
}

export function Toaster() {
  const list = useToasts((s) => s.list)
  const tr = useT()
  return (
    <div aria-live="polite" role="status" aria-label={tr('pantalla-resto-2.ui.notificaciones')} className="pointer-events-none fixed inset-x-0 bottom-12 z-[100] flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div key={t.id} className="puzel-toast pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl bg-popover px-4 py-2.5 text-sm text-popover-foreground shadow-[0_8px_28px_rgb(0_0_0/0.3)]">
          <span className="min-w-0 flex-1">{t.message}</span>
          {t.action && (
            <button type="button" onClick={t.action.onClick} className="shrink-0 text-xs font-semibold text-enlace hover:underline">
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
