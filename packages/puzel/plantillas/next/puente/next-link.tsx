import type { AnchorHTMLAttributes, Ref } from "react"
import { Link as Enlace } from "react-router-dom"
import { useEncima } from "./nucleo"

type Destino = string | { pathname?: string | null; query?: Record<string, unknown> | string | null; hash?: string | null }
export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: Destino; replace?: boolean; scroll?: boolean; prefetch?: boolean | "auto" | null; shallow?: boolean; passHref?: boolean; legacyBehavior?: boolean; as?: string; locale?: string | false; ref?: Ref<HTMLAnchorElement>; onNavigate?: (e: { preventDefault: () => void }) => void }
const texto = (h: Destino) => (typeof h === "string" ? h : `${h.pathname ?? ""}${h.query ? `?${typeof h.query === "string" ? h.query : new URLSearchParams(Object.entries(h.query).map(([k, v]) => [k, String(v)]))}` : ""}${h.hash ?? ""}`)
export default function Link({ href, replace, scroll, prefetch: _p, shallow: _s, passHref: _h, legacyBehavior: _l, as: _a, locale: _c, onNavigate, onClick, ...resto }: LinkProps) {
  const encima = useEncima()
  const p = {
    ...resto,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e)
      if (!e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) onNavigate?.({ preventDefault: () => e.preventDefault() })
    },
  }
  const a = texto(href)
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(a)) return <a href={a} {...p} />
  return <Enlace to={a} state={encima(a)} replace={replace} preventScrollReset={scroll === false} {...p} />
}
export const useLinkStatus = () => ({ pending: false })
