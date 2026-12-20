import { useMemo } from "react"
import { useLocation, useNavigate, useParams as useParamsRR } from "react-router-dom"
import { NoEncontrado, Redirige, refrescar, useNivel } from "./nucleo"

type Opciones = { scroll?: boolean }
export function useRouter() {
  const ir = useNavigate()
  return useMemo(() => {
    const a = (u: string, replace: boolean) => {
      if (/^https?:/.test(u) && new URL(u).origin !== location.origin) return void location.assign(u)
      void ir(u.replace(location.origin, ""), { replace })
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
export const usePathname = () => useLocation().pathname
export function useSearchParams() {
  const { search } = useLocation()
  return useMemo(() => new URLSearchParams(search), [search])
}
export const useParams = <T extends Record<string, string | string[]> = Record<string, string>>() => useParamsRR() as unknown as T
export function useSelectedLayoutSegments(): string[] {
  return useLocation().pathname.split("/").filter(Boolean).slice(useNivel())
}
export const useSelectedLayoutSegment = (): string | null => useSelectedLayoutSegments()[0] ?? null
export function notFound(): never { throw new NoEncontrado("no existe") }
export function redirect(a: string, _tipo?: string): never { throw new Redirige(a) }
export const permanentRedirect = redirect
export const RedirectType = { push: "push", replace: "replace" } as const
export type ReadonlyURLSearchParams = URLSearchParams
