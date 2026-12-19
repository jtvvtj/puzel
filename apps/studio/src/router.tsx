import { createRootRoute, createRoute, createRouter, lazyRouteComponent, redirect } from '@tanstack/react-router'
import { AppShell } from './components/AppShell'

const rootRoute = createRootRoute({ component: AppShell })

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', beforeLoad: () => { throw redirect({ to: '/book' }) } })

export type BookSearch = { q?: string; cat?: string; lib?: string; lic?: string; platform?: string }
const bookRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/book',
  validateSearch: (s: Record<string, unknown>): BookSearch => ({
    q: typeof s.q === 'string' ? s.q : undefined,
    cat: typeof s.cat === 'string' ? s.cat : undefined,
    lib: typeof s.lib === 'string' ? s.lib : undefined,
    lic: typeof s.lic === 'string' ? s.lic : undefined,
    platform: typeof s.platform === 'string' ? s.platform : undefined,
  }),
  component: lazyRouteComponent(() => import('./routes/book/BookPage'), 'BookPage'),
})
const itemRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/book/$lib/$name',
  component: lazyRouteComponent(() => import('./routes/book/ItemPage'), 'ItemPage'),
})
const canvasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/canvas',
  validateSearch: (s: Record<string, unknown>): { project?: string; add?: string } => ({
    project: typeof s.project === 'string' ? s.project : undefined,
    add: typeof s.add === 'string' ? s.add : undefined,
  }),
  component: lazyRouteComponent(() => import('./routes/canvas/CanvasPage'), 'CanvasPage'),
})
const appsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/apps',
  component: lazyRouteComponent(() => import('./routes/apps/AppsPage'), 'AppsPage'),
})
const resourcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/resources',
  component: lazyRouteComponent(() => import('./routes/resources/ResourcesPage'), 'ResourcesPage'),
})

const crearRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/crear',
  validateSearch: (s: Record<string, unknown>): { app?: string } => ({ app: typeof s.app === 'string' ? s.app : undefined }),
  component: lazyRouteComponent(() => import('./routes/crear/CrearPage'), 'CrearPage'),
})

const routeTree = rootRoute.addChildren([indexRoute, crearRoute, bookRoute, itemRoute, canvasRoute, appsRoute, resourcesRoute])
export const router = createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
