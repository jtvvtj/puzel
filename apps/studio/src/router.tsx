import { createRootRoute, createRoute, createRouter, lazyRouteComponent } from '@tanstack/react-router'
import { AppShell } from './components/AppShell'

const rootRoute = createRootRoute({ component: AppShell })

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: lazyRouteComponent(() => import('./routes/inicio/InicioPage'), 'InicioPage') })
const paginas = () => import('./routes/mi/paginas')
const miRoutes = [
  createRoute({ getParentRoute: () => rootRoute, path: '/mi', component: lazyRouteComponent(() => import('./routes/mi/MiAppPage'), 'MiAppPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/falta', component: lazyRouteComponent(paginas, 'FaltaPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/revisar', component: lazyRouteComponent(paginas, 'RevisarPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/agregar', component: lazyRouteComponent(paginas, 'AgregarPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/mapa', component: lazyRouteComponent(paginas, 'MapaPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/pruebas', component: lazyRouteComponent(paginas, 'PruebasPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/copia', component: lazyRouteComponent(paginas, 'CopiaPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/publicar', component: lazyRouteComponent(paginas, 'PublicarPage') }),
]
const texto = (x: unknown) => (typeof x === 'string' && x ? x : undefined)
const hechasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hechas',
  validateSearch: (s: Record<string, unknown>): { q?: string; tipo?: string; app?: string } => ({ q: texto(s.q), tipo: texto(s.tipo), app: texto(s.app) }),
  component: lazyRouteComponent(() => import('./routes/hechas/HechasPage'), 'HechasPage'),
})
const puzelRoutes = [
  createRoute({ getParentRoute: () => rootRoute, path: '/letras', component: lazyRouteComponent(() => import('./routes/puzel/LetrasPage'), 'LetrasPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/conectar', component: lazyRouteComponent(() => import('./routes/puzel/paginas'), 'ConectarPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/computador', component: lazyRouteComponent(() => import('./routes/puzel/paginas'), 'ComputadorPage') }),
]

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
  validateSearch: (s: Record<string, unknown>): { app?: string; tipo?: string } => ({ app: texto(s.app), tipo: texto(s.tipo) }),
  component: lazyRouteComponent(() => import('./routes/crear/CrearPage'), 'CrearPage'),
})

const routeTree = rootRoute.addChildren([indexRoute, crearRoute, bookRoute, itemRoute, canvasRoute, appsRoute, resourcesRoute, hechasRoute, ...miRoutes, ...puzelRoutes])
export const router = createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
