// Shim de next/link → <a> (el libro no usa el router de Next.js)
import type { AnchorHTMLAttributes, ReactNode } from 'react'

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string; query?: Record<string, string>; hash?: string }
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
  shallow?: boolean
  passHref?: boolean
  legacyBehavior?: boolean
  locale?: string | false
  children?: ReactNode
}

export default function Link({ href, prefetch, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest }: LinkProps) {
  void prefetch, void replace, void scroll, void shallow, void passHref, void legacyBehavior, void locale
  const url = typeof href === 'string' ? href : `${href.pathname ?? ''}${href.hash ? '#' + href.hash : ''}`
  return <a href={url} {...rest} />
}
