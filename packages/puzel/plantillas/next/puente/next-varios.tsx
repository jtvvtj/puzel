/** Lo demás de Next.js que una página puede importar. */
import { lazy, Suspense, type ComponentType, type ReactNode } from "react"
import { refrescar } from "./nucleo"

// next/dynamic
type Cargador<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>
export default function dynamic<P = object>(de: Cargador<P> | { loader: Cargador<P>; loading?: ComponentType<any> }, o: { loading?: ComponentType<any>; ssr?: boolean } = {}): ComponentType<P> {
  const f = typeof de === "function" ? de : de.loader
  const Cargando = o.loading ?? (typeof de === "function" ? undefined : de.loading)
  const C = lazy(async () => {
    const m = await f()
    return { default: ("default" in m ? m.default : m) as ComponentType<any> }
  })
  return function Dinamico(p: P) { return <Suspense fallback={Cargando ? <Cargando /> : null}><C {...(p as object)} /></Suspense> }
}
// next/cache
export const revalidatePath = (_p?: string, _t?: string) => refrescar()
export const revalidateTag = (_t?: string, _p?: unknown) => refrescar()
export const updateTag = revalidateTag
export const cacheLife = (_p?: unknown) => {}
export const cacheTag = (..._t: string[]) => {}
export const unstable_noStore = () => {}
export const unstable_cache = <F extends (...a: any[]) => Promise<any>>(f: F, _k?: unknown, _o?: unknown): F => f
// next/server
export const connection = async () => {}
export const after = (f: (() => unknown) | Promise<unknown>) => void (typeof f === "function" ? f() : f)
// next/headers
export const headers = async () => new Headers()
export const cookies = async () => ({ get: (_n: string): { name: string; value: string } | undefined => undefined, getAll: () => [] as { name: string; value: string }[], has: (_n: string) => false, set: (..._a: unknown[]) => {}, delete: (_n: string) => {} })
export const draftMode = async () => ({ isEnabled: false, enable: () => {}, disable: () => {} })
// next/script y medidores de Vercel: no se cargan programas de otros sitios
const Nada = (_: Record<string, unknown> & { children?: ReactNode }) => null
export { Nada, Nada as Analytics, Nada as SpeedInsights, Nada as Script }
/** @vercel/analytics: contar visitas o eventos lo hace otra herramienta; aquí no se manda nada */
export const track = (_nombre?: string, _datos?: unknown) => {}
export const inject = (_o?: unknown) => {}
export const injectSpeedInsights = (_o?: unknown) => {}
// next
export type Metadata = Record<string, any>
export type ResolvingMetadata = Promise<Metadata>
export type Viewport = Record<string, any>
export namespace MetadataRoute { export type Sitemap = any[]; export type Robots = any; export type Manifest = any }
export type NextPage<P = object> = ComponentType<P>
export type AppProps<P = any> = { Component: ComponentType<any>; pageProps: P; router?: any }
export type GetServerSideProps<P = any> = (c: any) => Promise<{ props: P } | any>
export type GetStaticProps<P = any> = (c: any) => Promise<{ props: P } | any>
export type GetStaticPaths = (c?: any) => Promise<any>
export type InferGetServerSidePropsType<T> = T extends (...a: any[]) => Promise<{ props: infer P }> ? P : any
export type InferGetStaticPropsType<T> = InferGetServerSidePropsType<T>
export type NextApiRequest = any
export type NextApiResponse<T = any> = any & { _?: T }

/** next/server en el navegador: las respuestas y pedidos son los de siempre (Response/Request) */
export class NextResponse extends Response {
  static json(datos: unknown, o?: ResponseInit) { return Response.json(datos, o) }
  static redirect(a: string | URL, estado = 307) { return Response.redirect(a, estado) }
  static next(_o?: unknown) { return new Response(null) }
  static rewrite(_a: string | URL, _o?: unknown) { return new Response(null) }
}
export class NextRequest extends Request {
  get nextUrl() { return new URL(this.url) }
  get cookies() { return { get: (_n: string) => undefined, getAll: () => [], has: (_n: string) => false } }
}
export const userAgent = (_r?: unknown) => ({ ua: navigator.userAgent, isBot: false, device: {}, browser: {}, os: {}, engine: {}, cpu: {} })
