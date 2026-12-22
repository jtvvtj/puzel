/**
 * Solo para probar «Infraestructura» a la vista (guion apps/escritorio/prueba/arquitectura-infra.mjs): monta InfraVista con
 * un modelo de ejemplo encima de la página, con su propio router en memoria. No lo usa la app.
 */
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { useIdioma, type Idioma } from '@/lib/idioma'
import { EJEMPLOS } from './infra-ejemplos'
import { InfraVista, type FormaInfra } from './InfraVista'
import type { Arquitectura } from './infra-tipos'

let raiz: Root | null = null
export function montar(o: { ejemplo?: string; modelo?: Arquitectura; forma?: FormaInfra; oscuro?: boolean; idioma?: Idioma; elegir?: string }) {
  document.documentElement.classList.toggle('dark', !!o.oscuro)
  if (o.idioma) useIdioma.getState().poner(o.idioma)
  let el = document.getElementById('pz-infra-prueba')
  if (!el) {
    el = document.createElement('div')
    el.id = 'pz-infra-prueba'
    el.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column'
    document.body.appendChild(el)
  }
  raiz?.unmount()
  raiz = createRoot(el)
  const m = o.modelo ?? EJEMPLOS[o.ejemplo ?? 'tienda']!
  const raizRuta = createRootRoute({ component: () => <InfraVista key={`${m.app.id}-${o.forma}`} app={{ id: m.app.id, nombre: m.app.nombre }} modelo={m} forma={o.forma} /> })
  const router = createRouter({ routeTree: raizRuta, history: createMemoryHistory({ initialEntries: ['/'] }) })
  raiz.render(<RouterProvider router={router} />)
}
