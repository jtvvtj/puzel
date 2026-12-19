/**
 * Marco de la app: cabecera con navegación, buscador global (⌘K / Ctrl+K o "/"), tema y toasts.
 * No importa el registry: la paleta y el diálogo de colecciones se montan bajo demanda
 * (en un chunk aparte) para que el bundle principal no cargue el manifest de miles de items.
 */
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { BookOpen, Boxes, LayoutTemplate, Library, Moon, Search, Sparkles, Sun } from '@/components/icons'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { Kbd, Toaster, modKey } from './ui'
import { openPalette, togglePalette, usePalette, useSave } from './book/overlays'

const BookOverlays = lazy(() => import('./book/Overlays'))

const NAV = [
  { to: '/crear', label: 'Crear', icon: Sparkles },
  { to: '/book', label: 'Libro', icon: BookOpen },
  { to: '/canvas', label: 'Canvas', icon: LayoutTemplate },
  { to: '/apps', label: 'Apps', icon: Boxes },
  { to: '/resources', label: 'Recursos', icon: Library },
] as const

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest('.cm-editor'))

export function AppShell() {
  const { theme, toggle } = useTheme()
  const paletteOpen = usePalette((s) => s.open)
  const saving = useSave((s) => !!s.ids)
  const [overlays, setOverlays] = useState(false)

  // tarjetas estáticas del libro (index.html): si se navega a otra ruta antes de que monte la grilla, se quitan
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useLayoutEffect(() => {
    if (!/^\/(book\/?)?$/.test(pathname)) document.getElementById('tgh-book-head')?.remove()
  }, [pathname])

  // atajos globales
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePalette()
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !isTyping(e.target)) {
        e.preventDefault()
        openPalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // montar los overlays al primer uso o cuando el navegador esté libre
  useEffect(() => {
    if (paletteOpen || saving) setOverlays(true)
  }, [paletteOpen, saving])
  useEffect(() => {
    // solo se precargan donde el registry ya se usa; en /apps y /resources se montan al primer uso
    if (!/^\/(book|canvas)/.test(window.location.pathname)) return
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (h: number) => void }
    if (w.requestIdleCallback) {
      const h = w.requestIdleCallback(() => setOverlays(true), { timeout: 4000 })
      return () => w.cancelIdleCallback?.(h)
    }
    const t = setTimeout(() => setOverlays(true), 2500)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="flex h-full flex-col">
      <a
        href="#contenido"
        onClick={(e) => {
          const el = document.getElementById('contenido')
          if (el) {
            e.preventDefault()
            el.focus()
          }
        }}
        className="sr-only z-[60] rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <header className="relative z-40 flex h-14 shrink-0 items-center gap-1 border-b bg-background/85 px-3 backdrop-blur-md sm:gap-2 sm:px-4">
        <Link to="/book" className="mr-1 flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:mr-3" aria-label="tgh — inicio">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-6" />
          <span className="font-serif text-[17px] font-semibold tracking-tight">Puzel</span>
        </Link>
        <nav aria-label="Secciones" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              aria-label={label}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-3"
              activeProps={{ className: 'bg-accent !text-foreground font-medium', 'aria-current': 'page' }}
            >
              <Icon className="size-4" aria-hidden />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={openPalette}
            aria-keyshortcuts="Control+K Meta+K"
            className={cn(
              'flex h-9 items-center gap-2 rounded-lg text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              'w-9 justify-center md:w-56 md:justify-start md:border md:bg-card md:px-2.5 md:shadow-xs',
            )}
          >
            <Search className="size-4 shrink-0" aria-hidden />
            <span className="sr-only md:not-sr-only md:flex-1 md:text-left">Buscar…</span>
            {/* el atajo ya va en aria-keyshortcuts: las teclas no forman parte del nombre */}
            <span className="hidden items-center gap-0.5 md:flex" aria-hidden>
              <Kbd>{modKey}</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          <button
            type="button"
            onClick={toggle}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
      {overlays && (
        <Suspense fallback={null}>
          <BookOverlays />
        </Suspense>
      )}
      <Toaster />
    </div>
  )
}
