/** next/head: React pone solo en la cabeza de la página los <title>, <meta> y <link> que se dibujan en cualquier parte. */
import type { ReactNode } from "react"
export default function Head({ children }: { children?: ReactNode }) {
  return <>{children}</>
}
