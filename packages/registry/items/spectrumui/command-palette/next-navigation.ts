/* Shim de next/navigation para el registry (sin Next.js). */
export function usePathname() {
  return typeof window === 'undefined' ? '/' : window.location.pathname
}
export function useSearchParams() {
  return new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
}
export function useRouter() {
  return { push: (_: string) => {}, replace: (_: string) => {}, back: () => {}, forward: () => {}, refresh: () => {}, prefetch: (_: string) => {} }
}
export function useParams() {
  return {} as Record<string, string>
}
