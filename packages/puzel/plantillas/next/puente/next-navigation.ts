import { useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { NoEncontrado, Redirige, refrescar, useEncima, useNivel, useParams as useParamsRR, useReal } from "./nucleo"

type Opciones = { scroll?: boolean }
export function useRouter() {
  const ir = useNavigate()
  const encima = useRef(useEncima())
  encima.current = useEncima()
  return useMemo(() => {
    const a = (u: string, replace: boolean) => {
      if (/^https?:/.test(u) && new URL(u).origin !== location.origin) return void location.assign(u)
      const d = u.replace(location.origin, "")
      void ir(d, { replace, state: encima.current(d) })
    }
    return {
      push: (u: string, _o?: Opciones) => a(u, false),
      replace: (u: string, _o?: Opciones) => a(u, true),
      back: () => void ir(-1),
      forward: () => void ir(1),
      refresh: refrescar,
      prefetch: (_u: string) => {},
    }
  }, [ir])
}
export const usePathname = () => useReal().pathname
export function useSearchParams() {
  const { search } = useReal()
  return useMemo(() => new URLSearchParams(search), [search])
}
export const useParams = <T extends Record<string, string | string[]> = Record<string, string>>() => useParamsRR() as unknown as T
export function useSelectedLayoutSegments(): string[] {
  return useReal().pathname.split("/").filter(Boolean).slice(useNivel())
}
export const useSelectedLayoutSegment = (): string | null => useSelectedLayoutSegments()[0] ?? null
export function notFound(): never { throw new NoEncontrado("no existe") }
export function redirect(a: string, _tipo?: string): never { throw new Redirige(a) }
export const permanentRedirect = redirect
export const RedirectType = { push: "push", replace: "replace" } as const
export type ReadonlyURLSearchParams = URLSearchParams

export const unstable_rethrow = (e: unknown) => { if (e instanceof NoEncontrado || e instanceof Redirige) throw e }
export const forbidden = (): never => { throw new NoEncontrado("prohibido") }
export const unauthorized = (): never => { throw new NoEncontrado("sin permiso") }
/** En el navegador no hay HTML que insertar desde el servidor (lo usan librerías de estilos con Next). */
export const useServerInsertedHTML = (_f: () => unknown) => {}
export const ServerInsertedHTMLContext = null
