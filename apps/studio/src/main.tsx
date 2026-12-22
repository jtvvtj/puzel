import './lib/migrar-al-arrancar'
import './styles/app.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'

// el libro es la página más pesada: ella y el índice del registry se piden ya, en paralelo
// con el router, en vez de esperar la cadena main → router → BookPage → registry-index (LCP)
const path = location.pathname.replace(/\/+$/, '')
if (path === '/book') {
  void import('./routes/book/BookPage')
  void import('./lib/registry-index')
}

const container = document.getElementById('root')! as HTMLElement & { __root?: ReturnType<typeof createRoot> }
container.__root ??= createRoot(container)
// una terminal que la persona sacó de Puzel: su propia ventana, sin lo demás
const ids = path === '/suelta' && window.puzelEscritorio ? (new URLSearchParams(location.search).get('ids') ?? '').split(',').filter((x) => /^[0-9a-f]{12}$/.test(x)) : null
const Suelta = lazy(() => import('./escritorio/Terminal').then((m) => ({ default: m.Suelta })))
container.__root.render(
  ids ? (
    <Suspense fallback={null}>
      <Suelta ids={ids} />
    </Suspense>
  ) : (
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  ),
)
