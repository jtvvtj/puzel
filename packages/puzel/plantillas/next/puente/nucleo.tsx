/**
 * Puente: deja que páginas escritas para Next.js corran tal cual sobre react-router. Lo escribió Puzel; no lo edites.
 * Los componentes que esperaban en el servidor (async) ahora esperan en el navegador, con la API de esta app.
 */
import { matchPath, Navigate, Outlet, useLocation, useParams as useParamsRR, type Location } from "react-router-dom"
import { Component, createContext, startTransition, Suspense, use, useContext, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react"

export class NoEncontrado extends Error {}
export class Redirige extends Error {
  a: string
  constructor(a: string) {
    super("redirige")
    this.a = a
  }
}

const Version = createContext("")
let subir: (() => void) | null = null
/** Vuelve a pedir los datos de lo que está en pantalla (router.refresh, revalidatePath…). */
export const refrescar = () => subir?.()

// al recargar se ve la página completa, no la ventana encima
if (typeof history !== "undefined" && history.state?.usr?.fondo) history.replaceState({ ...history.state, usr: null }, "")
const Encima = createContext<string[]>([])
const Real = createContext<Location | null>(null)
/** La dirección que muestra el navegador (con una ventana encima, la de la ventana). */
export const useReal = (): Location => {
  const aqui = useLocation()
  return useContext(Real) ?? aqui
}
/** Con una ventana encima: la página que queda atrás. */
export const useFondo = (): Location | null => ((useReal().state as { fondo?: Location } | null)?.fondo ?? null)
/** Si esa dirección se abre encima de lo que se está viendo, lo que hay que recordar. */
export function useEncima() {
  const reglas = useContext(Encima)
  const real = useReal()
  return (a: string): { fondo: Location } | undefined => {
    const ruta = a.replace(/[?#].*$/, "")
    if (!reglas.some((r) => matchPath(r, ruta)) || reglas.some((r) => matchPath(r, real.pathname))) return undefined
    return { fondo: real }
  }
}
/** Partes de la dirección que no están escritas en ella: el idioma principal. */
const Fijos = createContext<Record<string, string>>({})
const DeRanura = createContext<Record<string, string | undefined> | null>(null)
export const useParams = (): Record<string, string | undefined> => {
  const deRuta = useParamsRR()
  return { ...useContext(Fijos), ...(useContext(DeRanura) ?? deRuta) }
}
export const Idioma = ({ valor }: { valor: Record<string, string> }) => <Fijos.Provider value={valor}><Outlet /></Fijos.Provider>

export function Puente({ children, encima = [], fijos = {} }: { children: ReactNode; encima?: string[]; fijos?: Record<string, string> }) {
  const [v, setV] = useState(0)
  const real = useLocation()
  const key = (real.state as { fondo?: Location } | null)?.fondo?.key ?? real.key
  useEffect(() => {
    subir = () => startTransition(() => setV((x) => x + 1))
    return () => void (subir = null)
  }, [])
  return <Version.Provider value={`${v}:${key}`}><Encima.Provider value={encima}><Real.Provider value={real}><Fijos.Provider value={fijos}>{children}</Fijos.Provider></Real.Provider></Encima.Provider></Version.Provider>
}

const ids = new WeakMap<object, number>()
let sigue = 0
const huella = (x: unknown): string => {
  if (x === null || (typeof x !== "object" && typeof x !== "function")) return `${typeof x}:${String(x)}`
  if (Array.isArray(x)) return `[${x.map(huella).join()}]`
  if (Object.getPrototypeOf(x) === Object.prototype && !("$$typeof" in x)) return `{${Object.entries(x).map(([k, y]) => `${k}=${huella(y)}`).join()}}`
  if (!ids.has(x)) ids.set(x, ++sigue)
  return `#${ids.get(x)}`
}

/** Un componente async de servidor → uno que se puede usar en el navegador, dentro de <Suspense>. */
export function asincrono<P extends object>(f: (p: P) => Promise<ReactNode>): ComponentType<P> {
  const pedidos = new Map<string, Promise<ReactNode>>()
  return function Asincrono(p: P) {
    const clave = `${useContext(Version)}|${huella(p)}`
    let r = pedidos.get(clave)
    if (!r) {
      r = f(p)
      // use() la recibe igual; esto solo evita que un redirect() o un notFound() se vea como error suelto
      r.catch(() => {})
      pedidos.set(clave, r)
      if (pedidos.size > 40) pedidos.delete(pedidos.keys().next().value!)
    }
    return use(r)
  }
}

/** En versiones anteriores de Next, params no era una promesa: así sirve de las dos formas. */
const deLasDos = <T extends object>(x: T) => Object.assign(Promise.resolve(x), x)

interface Meta { title?: unknown; description?: unknown }
interface ModuloPagina {
  // cada página de la original tiene sus propias props
  default: ComponentType<any>
  metadata?: Meta
  generateMetadata?: (p: any, padre: any) => Meta | Promise<Meta>
  // la forma antigua de Next (carpeta pages): los datos de la página los traía una función que corría antes
  getServerSideProps?: (c: any) => Promise<any>
  getStaticProps?: (c: any) => Promise<any>
}
const datosPedidos = new WeakMap<ModuloPagina, Map<string, Promise<Record<string, unknown>>>>()
/** Corre la función de datos de una página antigua en el navegador. Si usa algo por conectar, avisa con eso. */
function datosDe(modulo: ModuloPagina, params: Record<string, unknown>, query: Record<string, unknown>, clave: string): Promise<Record<string, unknown>> {
  const suyos = datosPedidos.get(modulo) ?? new Map<string, Promise<Record<string, unknown>>>()
  datosPedidos.set(modulo, suyos)
  let p = suyos.get(clave)
  if (!p) {
    const f = modulo.getServerSideProps ?? modulo.getStaticProps!
    p = Promise.resolve(f({ params, query, req: {}, res: {}, resolvedUrl: location.pathname + location.search, locale: undefined })).then((r) => {
      if (r?.notFound) throw new NoEncontrado("no existe")
      if (r?.redirect?.destination) throw new Redirige(r.redirect.destination)
      return (r?.props ?? {}) as Record<string, unknown>
    })
    suyos.set(clave, p)
  }
  return p
}
function ConDatos({ C, modulo, params, searchParams, clave }: { C: ComponentType<any>; modulo: ModuloPagina; params: any; searchParams: any; clave: string }) {
  const props = use(datosDe(modulo, { ...params }, { ...params, ...searchParams }, clave))
  return <C params={params} searchParams={searchParams} {...props} />
}
const titulo = (t: unknown): string => (typeof t === "string" ? t : t && typeof t === "object" ? String((t as { absolute?: string; default?: string }).absolute ?? (t as { default?: string }).default ?? "") : "")

function Contenido({ modulo, orden, como }: { modulo: ModuloPagina; orden: string[]; como?: Record<string, string> }) {
  const crudos = useParams()
  const { search } = useLocation()
  const params = useMemo(() => {
    const p: Record<string, string | string[]> = {}
    for (const [k, v] of Object.entries(crudos)) p[k === "*" ? (orden.at(-1) ?? "*") : k] = k === "*" ? (v ?? "").split("/").filter(Boolean) : (v ?? "")
    return deLasDos(p)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(crudos), orden])
  const searchParams = useMemo(() => {
    const o: Record<string, string | string[]> = {}
    const q = new URLSearchParams(search)
    for (const k of new Set(q.keys())) o[k] = q.getAll(k).length > 1 ? q.getAll(k) : q.get(k)!
    // la página original espera el dato con otro nombre (session_id) y Puzel lo manda con el suyo (pedido)
    for (const [suyo, nuestro] of Object.entries(como ?? {})) if (!o[suyo] && o[nuestro]) o[suyo] = o[nuestro]!
    return deLasDos(o)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, JSON.stringify(como)])
  useEffect(() => {
    let vivo = true
    void (async () => {
      const m = (await modulo.generateMetadata?.({ params, searchParams }, Promise.resolve({}))) ?? modulo.metadata
      if (!vivo || !m) return
      if (titulo(m.title)) document.title = titulo(m.title)
      if (typeof m.description === "string") document.querySelector('meta[name="description"]')?.setAttribute("content", m.description)
    })().catch(() => {})
    return () => void (vivo = false)
  }, [modulo, params, searchParams])
  const C = modulo.default
  if (modulo.getServerSideProps || modulo.getStaticProps) return <ConDatos C={C} modulo={modulo} params={params} searchParams={searchParams} clave={`${JSON.stringify(crudos)}?${search}`} />
  return <C params={params} searchParams={searchParams} />
}

class Atrapa extends Component<{ clave: string; noExiste: ReactNode; Falla?: ComponentType<{ error: Error; reset: () => void }>; children: ReactNode }, { e: Error | null; clave: string }> {
  state = { e: null as Error | null, clave: this.props.clave }
  static getDerivedStateFromError(e: Error) { return { e } }
  static getDerivedStateFromProps(p: { clave: string }, s: { clave: string }) { return p.clave === s.clave ? null : { e: null, clave: p.clave } }
  componentDidCatch(e: Error) { if (!(e instanceof NoEncontrado || e instanceof Redirige)) console.error(e) }
  render() {
    const { e } = this.state
    if (!e) return this.props.children
    if (e instanceof Redirige) return <Navigate to={e.a} replace />
    if (e instanceof NoEncontrado) return this.props.noExiste
    const F = this.props.Falla
    if (F) return <F error={e} reset={() => { this.setState({ e: null }); refrescar() }} />
    return <div role="alert" style={{ padding: 32 }}><p>Esta parte no cargó.</p><button type="button" onClick={() => { this.setState({ e: null }); refrescar() }}>Intentar de nuevo</button></div>
  }
}

const cargados = new Map<() => Promise<ModuloPagina>, Promise<ModuloPagina>>()
/** Una página de la original en su dirección, con su «cargando» y su aviso de error. */
export function Pagina({ de, orden = [], como, noExiste, Cargando, Falla }: { de: () => Promise<unknown>; orden?: string[]; como?: Record<string, string>; noExiste: ReactNode; Cargando?: ComponentType; Falla?: ComponentType<any> }) {
  const { pathname, search } = useLocation()
  return (
    <Atrapa clave={pathname + search} noExiste={noExiste} Falla={Falla}>
      <Suspense fallback={Cargando ? <Cargando /> : <p role="status" style={{ padding: 32 }}>Cargando…</p>}>
        <Abre de={de as () => Promise<ModuloPagina>} orden={orden} como={como} />
      </Suspense>
    </Atrapa>
  )
}
function Abre({ de, orden, como }: { de: () => Promise<ModuloPagina>; orden: string[]; como?: Record<string, string> }) {
  let m = cargados.get(de)
  if (!m) cargados.set(de, (m = de()))
  return <Contenido modulo={use(m)} orden={orden} como={como} />
}

/** Una ranura de la original (`@modal`): lo que corresponde a la dirección, o nada. */
export function Ranura({ paginas, defecto }: { paginas: { ruta: string; de: () => Promise<unknown>; encima: boolean }[]; defecto?: () => Promise<unknown> }) {
  const real = useReal()
  const fondo = useFondo()
  for (const p of paginas) {
    if (p.encima && !fondo) continue
    const m = matchPath(p.ruta, real.pathname)
    if (m) return <DeRanura.Provider value={m.params}><Pagina de={p.de} noExiste={null} Cargando={Nada} /></DeRanura.Provider>
  }
  return defecto ? <Pagina de={defecto} noExiste={null} Cargando={Nada} /> : null
}
const Nada = () => null

const Nivel = createContext(0)
export const useNivel = () => useContext(Nivel)
/** Un layout de la original; `nivel` es cuántas partes de la dirección ya ocupó. */
export function Marco({ de: L, nivel, ranuras, children }: { de: ComponentType<any>; nivel: number; ranuras?: Record<string, ReactNode>; children: ReactNode }) {
  const p = useParams()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const params = useMemo(() => deLasDos({ ...p }), [JSON.stringify(p)])
  const { pathname } = useLocation()
  // un layout que redirige (sin sesión → /login) o falla no deja toda la app en blanco
  return <Nivel.Provider value={nivel}><Atrapa clave={pathname} noExiste={null}><Suspense fallback={null}><L params={params} {...ranuras}>{children}</L></Suspense></Atrapa></Nivel.Provider>
}

/** <html>, <head> y <body> del layout raíz: la página ya los tiene, solo se les ponen sus clases. */
const clases = (c: unknown) => String(c ?? "").split(/\s+/).filter(Boolean)
function useClases(e: HTMLElement, c: unknown) {
  useEffect(() => {
    const cs = clases(c)
    e.classList.add(...cs)
    return () => e.classList.remove(...cs)
  }, [e, c])
}
export function Html({ children, className, lang: _l, suppressHydrationWarning: _s, ...p }: Record<string, unknown> & { children?: ReactNode }) {
  useClases(document.documentElement, className)
  useEffect(() => {
    for (const [k, v] of Object.entries(p)) if (/^(data-|dir$)/.test(k) && typeof v === "string") document.documentElement.setAttribute(k, v)
  })
  return <>{children}</>
}
export const Head = (_: { children?: ReactNode }) => null
export function Body({ children, className }: Record<string, unknown> & { children?: ReactNode }) {
  useClases(document.body, className)
  return <>{children}</>
}

/** Lo que entrega por defecto un paquete, aunque venga envuelto (CommonJS: { default: { default: X } }). */
export function deDefecto<T = any>(m: any): T {
  let x = m && "default" in m ? m.default : m
  for (let i = 0; i < 3 && x && typeof x === "object" && "default" in x && !("$$typeof" in x); i++) x = x.default
  return x as T
}
