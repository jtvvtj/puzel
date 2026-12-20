/** next/router (la forma antigua de Next, con carpeta pages): la misma idea, sobre las direcciones de Puzel. */
import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { refrescar, useParams as useParamsRR, useReal } from "./nucleo"

type Url = string | { pathname?: string; query?: Record<string, unknown> }
const texto = (u: Url): string => {
  if (typeof u === "string") return u
  const q = new URLSearchParams(Object.entries(u.query ?? {}).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, String(x)]) : v === undefined ? [] : [[k, String(v)]])) as [string, string][]).toString()
  return `${u.pathname ?? location.pathname}${q ? `?${q}` : ""}`
}
const oyentes = new Map<string, Set<(...a: unknown[]) => void>>()
export const events = {
  on: (e: string, f: (...a: unknown[]) => void) => void (oyentes.get(e) ?? oyentes.set(e, new Set()).get(e)!).add(f),
  off: (e: string, f: (...a: unknown[]) => void) => void oyentes.get(e)?.delete(f),
  emit: (e: string, ...a: unknown[]) => oyentes.get(e)?.forEach((f) => f(...a)),
}
export function useRouter() {
  const ir = useNavigate()
  const { pathname, search, hash } = useReal()
  const params = useParamsRR()
  return useMemo(() => {
    const query: Record<string, string | string[]> = {}
    const q = new URLSearchParams(search)
    for (const k of new Set(q.keys())) query[k] = q.getAll(k).length > 1 ? q.getAll(k) : q.get(k)!
    for (const [k, v] of Object.entries(params)) if (v !== undefined) query[k === "*" ? "slug" : k] = k === "*" ? v.split("/").filter(Boolean) : v
    const a = async (u: Url, replace: boolean) => {
      const d = texto(u)
      if (/^https?:/.test(d) && new URL(d).origin !== location.origin) return void location.assign(d)
      events.emit("routeChangeStart", d)
      void ir(d.replace(location.origin, ""), { replace })
      events.emit("routeChangeComplete", d)
      return true
    }
    return {
      pathname, asPath: pathname + search + hash, route: pathname, query, isReady: true, isFallback: false, basePath: "", locale: undefined, locales: undefined, defaultLocale: undefined, events,
      push: (u: Url, _as?: Url, _o?: unknown) => a(u, false),
      replace: (u: Url, _as?: Url, _o?: unknown) => a(u, true),
      back: () => void ir(-1),
      reload: refrescar,
      prefetch: async (_u?: string) => {},
      beforePopState: (_f?: unknown) => {},
    }
  }, [ir, pathname, search, hash, params])
}
export const withRouter = <P extends object>(C: React.ComponentType<P & { router: ReturnType<typeof useRouter> }>) => (p: P) => C({ ...p, router: useRouter() } as P & { router: ReturnType<typeof useRouter> })
const Router = { push: (u: Url) => location.assign(texto(u)), replace: (u: Url) => location.replace(texto(u)), back: () => history.back(), reload: () => location.reload(), events }
export default Router
