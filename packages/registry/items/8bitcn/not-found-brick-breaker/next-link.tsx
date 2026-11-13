/* Shim de next/link para el registry (sin Next.js): <a> nativo. */
import type { AnchorHTMLAttributes } from 'react'

export type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string }
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
  shallow?: boolean
  passHref?: boolean
  legacyBehavior?: boolean
}

export default function Link({ href, prefetch, replace, scroll, shallow, passHref, legacyBehavior, ...rest }: NextLinkProps) {
  void prefetch, void replace, void scroll, void shallow, void passHref, void legacyBehavior
  return <a href={typeof href === 'string' ? href : (href.pathname ?? '#')} {...rest} />
}
