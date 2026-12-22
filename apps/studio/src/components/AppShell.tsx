/**
 * Marco de la app: cabecera con navegación, buscador global (⌘K / Ctrl+K o "/"), tema y toasts.
 * No importa el registry: la paleta y el diálogo de colecciones se montan bajo demanda
 * (en un chunk aparte) para que el bundle principal no cargue el manifest de miles de items.
 */
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Link, Outlet, useRouterState } from '@tanstack/react-router'
import { BookOpen, House, Menu as IconoMenu, Moon, Plus, Puzzle, Search, Sun } from '@/components/icons'
import { GRUPOS, type Ir } from '@/lib/secciones'
import { hayEscritorio } from '@/escritorio/conexion'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { t as tr, useT } from '@/lib/idioma'
import { Logo } from './Puzle'
import { Dialog, Kbd, Toaster, modKey } from './ui'
import { openPalette, togglePalette, usePalette, useSave } from './book/overlays'

const BookOverlays = lazy(() => import('./book/Overlays'))

/** En el celular, lo de todos los días abajo y el resto en «Más». */
const ABAJO: Ir[] = [
  { to: '/', get label() { return tr('pantalla-shell.abajo.inicio') }, icon: House },
  { to: '/crear', get label() { return tr('pantalla-shell.abajo.crear') }, icon: Plus },
  { to: '/mi', get label() { return tr('pantalla-shell.abajo.mi_app') }, icon: Puzzle },
  { to: '/book', get label() { return tr('pantalla-shell.abajo.piezas') }, icon: BookOpen },
]

function Menu({ alto = 'h-9', alIr }: { alto?: string; alIr?: () => void }) {
  const t = useT()
  return GRUPOS.map((g) => (
    <div key={g.titulo} role="group" aria-label={g.titulo || t('pantalla-shell.menu.principal')}>
      {g.titulo && <p className="px-3 pt-3 pb-1 text-[13px] text-muted-foreground">{g.titulo}</p>}
      {g.items.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={alIr}
          activeOptions={{ exact: to === '/' || to === '/mi' }}
          className={cn(alto, 'flex items-center gap-3 rounded-lg border border-transparent px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none')}
          activeProps={{ className: '!border-border bg-card !text-foreground [&_svg]:text-enlace', 'aria-current': 'page' }}
        >
          <Icon className="size-[18px] shrink-0" aria-hidden />
          <span className="truncate">{label}</span>
        </Link>
      ))}
    </div>
  ))
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest('.cm-editor'))

const MarcoEscritorio = lazy(() => import('@/escritorio/Marco').then((m) => ({ default: m.MarcoEscritorio })))
export function AppShell() {
  const t = useT()
  const { theme, toggle } = useTheme()
  const paletteOpen = usePalette((s) => s.open)
  const saving = useSave((s) => !!s.ids)
  const [overlays, setOverlays] = useState(false)
  const [menu, setMenu] = useState(false)

  // tarjetas estáticas del libro (index.html): si se navega a otra ruta antes de que monte la grilla, se quitan
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  useLayoutEffect(() => {
    if (!/^\/book\/?$/.test(pathname)) document.getElementById('puzel-book-head')?.remove()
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

  if (hayEscritorio())
    return (
      <>
        <Suspense fallback={<div className="h-full bg-fondo" />}>
          <MarcoEscritorio />
        </Suspense>
        {overlays && (
          <Suspense fallback={null}>
            <BookOverlays />
          </Suspense>
        )}
        <Toaster />
      </>
    )
  return (
    <div className="flex h-full flex-col bg-fondo">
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
        {t('pantalla-shell.saltar_contenido')}
      </a>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:p-2">
        <nav aria-label={t('pantalla-shell.nav.secciones')} className="hidden w-[232px] shrink-0 flex-col overflow-y-auto pr-2 pl-0.5 lg:flex">
          <div className="flex items-center gap-2.5 px-3 pt-2 pb-3">
            <Link to="/" className="flex items-center gap-2.5 rounded-md text-[17px] font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <Logo /> Puzel
            </Link>
            <span className="ml-auto">
          <button
            type="button"
            onClick={toggle}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-lg:size-11"
            aria-label={theme === 'dark' ? t('pantalla-shell.tema.claro') : t('pantalla-shell.tema.oscuro')}
          >
            {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
            </span>
          </div>
          <button type="button" onClick={openPalette} aria-keyshortcuts="Control+K Meta+K" className="mb-2 flex h-10 shrink-0 items-center gap-2.5 rounded-lg border border-input bg-card px-3 text-[15px] text-muted-foreground shadow-[inset_0_1px_0_var(--gbrillo)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <Search className="size-[18px]" aria-hidden />
            {t('pantalla-shell.buscar')}
            <span className="ml-auto flex gap-0.5" aria-hidden>
              <Kbd>{modKey}</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          <Menu />
        </nav>
        <header className="flex h-14 shrink-0 items-center gap-1 border-b px-4 lg:hidden">
          <Link to="/" className="flex items-center gap-2.5 text-[17px] font-semibold">
            <Logo /> Puzel
          </Link>
          <button type="button" onClick={openPalette} aria-label={t('pantalla-shell.buscar')} className="ml-auto grid size-11 place-items-center rounded-lg text-muted-foreground">
            <Search className="size-5" />
          </button>
          <button
            type="button"
            onClick={toggle}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-lg:size-11"
            aria-label={theme === 'dark' ? t('pantalla-shell.tema.claro') : t('pantalla-shell.tema.oscuro')}
          >
            {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
        </header>
        <main id="marco" className="min-h-0 min-w-0 flex-1 overflow-hidden bg-background lg:rounded-[14px] lg:border">
          <Outlet />
        </main>
        <nav aria-label={t('pantalla-shell.nav.secciones')} className="flex shrink-0 border-t bg-fondo px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
          {ABAJO.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === '/' }} className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[13px] font-medium text-muted-foreground" activeProps={{ className: '!text-enlace', 'aria-current': 'page' }}>
              <Icon className="size-[21px]" aria-hidden />
              {label}
            </Link>
          ))}
          <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" className="flex h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[13px] font-medium text-muted-foreground">
            <IconoMenu className="size-[21px]" aria-hidden />
            {t('pantalla-shell.menu.mas')}
          </button>
        </nav>
      </div>
      <Dialog open={menu} onClose={() => setMenu(false)} title={t('pantalla-shell.nav.secciones')} side="right" className="w-[min(88vw,340px)]">
        <nav aria-label={t('pantalla-shell.nav.todas')} className="px-3 pb-5">
          <Menu alto="h-11" alIr={() => setMenu(false)} />
        </nav>
      </Dialog>
      {overlays && (
        <Suspense fallback={null}>
          <BookOverlays />
        </Suspense>
      )}
      <Toaster />
    </div>
  )
}
