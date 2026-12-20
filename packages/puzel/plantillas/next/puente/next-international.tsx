/** next-international → los mismos nombres, con el idioma que dice la dirección. */
import { createContext, Fragment, use, useContext, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { idiomas, principal } from "./idiomas"
import { useReal } from "./nucleo"

type Textos = Record<string, unknown>
type Cargas = Record<string, () => Promise<{ default: unknown }>>
type T = ((clave: string, con?: Record<string, unknown>) => any)
const deRuta = (ruta: string) => { const p = ruta.split("/")[1] ?? ""; return idiomas.includes(p) ? p : principal }
const listos = new Map<() => unknown, Promise<Textos>>()
const cargar = (c: Cargas, i: string): Promise<Textos> => {
  const f = c[i] ?? c[principal] ?? Object.values(c)[0]!
  let p = listos.get(f)
  if (!p) listos.set(f, (p = f().then((m) => m.default as Textos)))
  return p
}
function traductor(textos: Textos, i: string, alcance = ""): T {
  const busca = (k: string): unknown => textos[k] ?? k.split(".").reduce<unknown>((o, x) => (o as Textos | undefined)?.[x], textos)
  return (clave, con) => {
    const k = alcance ? `${alcance}.${clave}` : clave
    const n = con?.count
    const t = (typeof n === "number" ? (busca(`${k}#${n === 0 ? "zero" : new Intl.PluralRules(i).select(n)}`) ?? busca(`${k}#other`)) : undefined) ?? busca(k)
    if (typeof t !== "string") return k
    if (!con) return t
    const partes = t.split(/\{(\w+)\}/).map((x, j) => (j % 2 ? con[x] ?? `{${x}}` : x))
    return partes.some((x) => x && typeof x === "object") ? partes.map((x, j) => <Fragment key={j}>{x as ReactNode}</Fragment>) : partes.join("")
  }
}
export function createI18nClient(cargas: Cargas, _o?: unknown) {
  const Actual = createContext<{ textos: Textos; i: string } | null>(null)
  const useCurrentLocale = (): any => deRuta(useReal().pathname)
  const useActual = () => {
    const i = useCurrentLocale() as string
    const puesto = useContext(Actual)
    return puesto ?? { textos: use(cargar(cargas, i)), i }
  }
  return {
    useCurrentLocale,
    useI18n: (): T => { const a = useActual(); return traductor(a.textos, a.i) },
    useScopedI18n: (alcance: string): T => { const a = useActual(); return traductor(a.textos, a.i, alcance) },
    I18nProviderClient: ({ locale, children }: { locale: string; fallback?: ReactNode; children: ReactNode }) => <Actual.Provider value={{ textos: use(cargar(cargas, locale)), i: locale }}>{children}</Actual.Provider>,
    useChangeLocale: (o?: { preserveSearchParams?: boolean }) => {
      const ir = useNavigate()
      const { pathname, search } = useReal()
      return (i: string) => {
        const resto = idiomas.includes(pathname.split("/")[1] ?? "") ? `/${pathname.split("/").slice(2).join("/")}` : pathname
        void ir(`${i === principal ? "" : `/${i}`}${resto === "/" && i !== principal ? "" : resto}${o?.preserveSearchParams ? search : ""}`)
      }
    },
    defineLocale: <X,>(x: X) => x,
  }
}
export function createI18nServer(cargas: Cargas, _o?: unknown) {
  const aqui = () => deRuta(window.location.pathname)
  return {
    getCurrentLocale: async (): Promise<any> => aqui(),
    getI18n: async (): Promise<T> => traductor(await cargar(cargas, aqui()), aqui()),
    getScopedI18n: async (alcance: string): Promise<T> => traductor(await cargar(cargas, aqui()), aqui(), alcance),
    getStaticParams: () => idiomas.map((locale) => ({ locale })),
  }
}
export const setStaticParamsLocale = (_i: string) => {}
