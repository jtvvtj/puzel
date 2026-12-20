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
// next
export type Metadata = Record<string, any>
export type ResolvingMetadata = Promise<Metadata>
export type Viewport = Record<string, any>
export namespace MetadataRoute { export type Sitemap = any[]; export type Robots = any; export type Manifest = any }
export type NextPage<P = object> = ComponentType<P>
