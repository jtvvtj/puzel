import { createRootRoute, createRoute, createRouter, lazyRouteComponent, redirect } from '@tanstack/react-router'
import { AppShell } from './components/AppShell'
import { hayEscritorio } from './escritorio/conexion'
import { tipoDeCategoria } from './lib/categorias-hechas'

const rootRoute = createRootRoute({ component: AppShell })

/** En el programa de escritorio algunas páginas son otras; en el navegador siguen las de siempre. */
const escritorio = hayEscritorio()
const del = () => import('./escritorio/paginas')
const probar = () => import('./escritorio/Probar')
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: escritorio ? lazyRouteComponent(del, 'MesaPage') : lazyRouteComponent(() => import('./routes/inicio/InicioPage'), 'InicioPage') })
const nuevas = [
  createRoute({ getParentRoute: () => rootRoute, path: '/bienvenida', component: lazyRouteComponent(del, 'BienvenidaPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/tus-apps', component: lazyRouteComponent(del, 'TusAppsPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/archivos', validateSearch: (s: Record<string, unknown>): { ver?: 'cambios' } => (s.ver === 'cambios' ? { ver: 'cambios' } : {}), component: lazyRouteComponent(del, 'ArchivosPage') }),
  // Historial y Guardar copia viven ahora en el panel Cambios de Archivos
  createRoute({ getParentRoute: () => rootRoute, path: '/versiones', beforeLoad: () => { throw redirect({ to: '/archivos', search: { ver: 'cambios' }, replace: true }) } }),
  createRoute({ getParentRoute: () => rootRoute, path: '/notas', component: lazyRouteComponent(() => import('./escritorio/Notas'), 'NotasPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/ajustes', validateSearch: (s: Record<string, unknown>): { ver?: 'computador' } => (s.ver === 'computador' ? { ver: 'computador' } : {}), component: lazyRouteComponent(del, 'AjustesPage') }),
  // «Aprende construyendo» se cambió por programas ya hechos de esos temas, en «Apps ya hechas»
  createRoute({ getParentRoute: () => rootRoute, path: '/aprende', beforeLoad: () => { throw redirect({ to: '/hechas', search: { cat: 'programas-base' }, replace: true }) } }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/probar',
    validateSearch: (s: Record<string, unknown>): { pieza?: string; titulo?: string; texto?: string } => ({ pieza: typeof s.pieza === 'string' && /^[\w-]+\/[\w-]+$/.test(s.pieza) ? s.pieza : undefined, titulo: texto(s.titulo), texto: texto(s.texto) }),
    component: lazyRouteComponent(probar, 'ProbarPage'),
  }),
]
const paginas = () => import('./routes/mi/paginas')
const vistas = () => import('./routes/mi/vistas')
const miRoutes = [
  createRoute({ getParentRoute: () => rootRoute, path: '/mi', component: lazyRouteComponent(() => import('./routes/mi/MiAppPage'), 'MiAppPage') }),
  // «Revisar» y «Terminar» juntan seis páginas; las direcciones viejas llevan a su pestaña
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/revisar', validateSearch: (s: Record<string, unknown>): { pestana?: string } => ({ pestana: texto(s.pestana) }), component: lazyRouteComponent(vistas, 'RevisarTuAppPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/terminar', validateSearch: (s: Record<string, unknown>): { pestana?: string } => ({ pestana: texto(s.pestana) }), component: lazyRouteComponent(vistas, 'TerminarTuAppPage') }),
  // «Ciberseguridad»: reglas, preparar el ataque, ataque en vivo e informe (routes/mi/ciber/)
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/ciberseguridad', validateSearch: (s: Record<string, unknown>): { pestana?: string } => ({ pestana: texto(s.pestana) }), component: lazyRouteComponent(() => import('./routes/mi/ciber/CiberseguridadPage'), 'CiberseguridadPage') }),
  // «Dos IA»: un trabajo largo entre dos (routes/mi/equipo/)
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/equipo', component: lazyRouteComponent(() => import('./routes/mi/equipo/EquipoPage'), 'EquipoPage') }),
  ...([['/mi/falta', '/mi/terminar', 'obligatorio'], ['/mi/agregar', '/mi/terminar', 'opcional'], ['/mi/publicar', '/mi/terminar', 'internet'], ['/mi/pruebas', '/mi/revisar', 'pruebas'], ['/mi/limpio', '/mi/revisar', 'limpio']] as const).map(([path, to, pestana]) =>
    createRoute({ getParentRoute: () => rootRoute, path, beforeLoad: () => { throw redirect({ to, search: { pestana }, replace: true }) } }),
  ),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/mapa', component: lazyRouteComponent(() => import('./escritorio/piezas/MapaPiezas'), 'MapaPiezasPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/mapa-app', component: lazyRouteComponent(() => import('./escritorio/MapaInfra'), 'MapaInfraPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/mi/copia', beforeLoad: () => { throw redirect({ to: '/archivos', search: { ver: 'cambios' }, replace: true }) } }),
]
const texto = (x: unknown) => (typeof x === 'string' && x ? x : undefined)
const hechasRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/hechas',
  validateSearch: (s: Record<string, unknown>): { q?: string; tipo?: string; cat?: string; camino?: string; app?: string } => ({ q: texto(s.q), tipo: texto(s.tipo), cat: texto(s.cat), camino: s.camino === 'conecta' || s.camino === 'abre' ? s.camino : undefined, app: texto(s.app) }),
  // ?cat=<id de categoría> filtra igual en cualquier idioma: se cambia por su nombre en el idioma elegido (el motor acepta los dos)
  beforeLoad: ({ search: { cat, ...resto } }) => {
    if (cat) throw redirect({ to: '/hechas', search: { ...resto, tipo: tipoDeCategoria(cat) ?? cat }, replace: true })
  },
  component: lazyRouteComponent(() => import('./routes/hechas/HechasPage'), 'HechasPage'),
})
const puzelRoutes = [
  // «Íconos y letras» vive ahora dentro de «Diseñar a mano», como panel
  createRoute({ getParentRoute: () => rootRoute, path: '/letras', beforeLoad: () => { throw redirect({ to: '/canvas', search: { panel: 'letras' }, replace: true }) } }),
  // la Tienda de conexiones: lo que se le agrega a TU app (Conectar trata de las cuentas que usa Puzel)
  createRoute({ getParentRoute: () => rootRoute, path: '/conexiones', validateSearch: (s: Record<string, unknown>): { ver?: string } => (typeof s.ver === 'string' && /^[a-z0-9-]{1,60}$/.test(s.ver) ? { ver: s.ver } : {}), component: lazyRouteComponent(() => import('./routes/conexiones/TiendaPage'), 'TiendaPage') }),
  createRoute({ getParentRoute: () => rootRoute, path: '/conectar', component: lazyRouteComponent(() => import('./routes/puzel/paginas'), 'ConectarPage') }),
  // en el programa, «Tu computador» es una pestaña de Ajustes
  createRoute({ getParentRoute: () => rootRoute, path: '/computador', ...(escritorio ? { beforeLoad: () => { throw redirect({ to: '/ajustes', search: { ver: 'computador' }, replace: true }) } } : { component: lazyRouteComponent(() => import('./routes/puzel/paginas'), 'ComputadorPage') }) }),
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
  validateSearch: (s: Record<string, unknown>): { project?: string; add?: string; panel?: 'letras' } => ({
    project: typeof s.project === 'string' ? s.project : undefined,
    add: typeof s.add === 'string' ? s.add : undefined,
    panel: s.panel === 'letras' ? 'letras' : undefined,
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
  validateSearch: (s: Record<string, unknown>): { app?: string; tipo?: string; desc?: string; nombre?: string } => ({ app: texto(s.app), tipo: texto(s.tipo), desc: texto(s.desc), nombre: texto(s.nombre) }),
  component: lazyRouteComponent(() => import('./routes/crear/CrearPage'), 'CrearPage'),
})

const routeTree = rootRoute.addChildren([indexRoute, crearRoute, bookRoute, itemRoute, canvasRoute, appsRoute, resourcesRoute, hechasRoute, ...miRoutes, ...puzelRoutes, ...nuevas])
export const router = createRouter({ routeTree, defaultPreload: 'intent', scrollRestoration: true })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
