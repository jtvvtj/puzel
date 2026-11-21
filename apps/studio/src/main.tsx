import './styles/app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import { router } from './router'

// el libro es la ruta de entrada más común: su página y el índice del registry se piden ya, en paralelo
// con el router, en vez de esperar la cadena main → router → BookPage → registry-index (LCP)
const path = location.pathname.replace(/\/+$/, '')
if (path === '' || path === '/book') {
  void import('./routes/book/BookPage')
  void import('./lib/registry-index')
}

const container = document.getElementById('root')! as HTMLElement & { __root?: ReturnType<typeof createRoot> }
container.__root ??= createRoot(container)
container.__root.render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
