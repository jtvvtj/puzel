import { Link, Outlet } from '@tanstack/react-router'
import { BookOpen, LayoutTemplate, Boxes, Library, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import { items } from '@/lib/registry'

const NAV = [
  { to: '/book', label: 'Libro', icon: BookOpen },
  { to: '/canvas', label: 'Canvas', icon: LayoutTemplate },
  { to: '/apps', label: 'Apps', icon: Boxes },
  { to: '/resources', label: 'Recursos', icon: Library },
] as const

export function AppShell() {
  const { theme, toggle } = useTheme()
  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
        <Link to="/book" className="mr-4 flex items-center gap-2 font-semibold tracking-tight">
          <img src="/favicon.svg" alt="" className="size-6" />
          tgh <span className="hidden text-xs font-normal text-muted-foreground sm:inline">· {items.length} componentes</span>
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: 'bg-accent !text-foreground font-medium' }}
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>
        <button onClick={toggle} className="ml-auto rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Cambiar tema">
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </header>
      <main className="min-h-0 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
