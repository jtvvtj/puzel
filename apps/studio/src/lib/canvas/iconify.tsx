/**
 * Ícono de Iconify para el canvas, cargado bajo demanda.
 *
 * `@iconify/react` es dependencia de `packages/registry` (no del Studio, y no se instalan paquetes
 * nuevos en el workspace), así que se importa por ruta desde el node_modules del registry.
 * El proyecto exportado lo declara en su package.json (lo agrega el exportador).
 */
import { lazy, Suspense, type CSSProperties } from 'react'
import { iconSearchUrl, safeIconName } from '@puzel/exporter'

type IconProps = { icon: string; width?: number; height?: number; color?: string; className?: string; style?: CSSProperties }

const LazyIcon = lazy(() =>
  import('../../../../../packages/registry/node_modules/@iconify/react/dist/iconify.js').then((m) => ({
    default: m.Icon as unknown as React.ComponentType<IconProps>,
  })),
)

export function IconifyIcon(props: IconProps) {
  const w = props.width ?? 24
  const h = props.height ?? w
  // el placeholder ocupa lo mismo que el ícono: sin saltos de layout mientras carga
  const ph = <span aria-hidden style={{ display: 'inline-block', width: w, height: h }} className={props.className} />
  return (
    <Suspense fallback={ph}>
      <LazyIcon {...props} width={w} height={h} />
    </Suspense>
  )
}

/** Búsqueda en la API pública de Iconify, restringida a sets con licencia permisiva. */
export async function searchIcons(query: string, signal?: AbortSignal): Promise<string[]> {
  const q = query.trim()
  if (!q) return []
  const res = await fetch(iconSearchUrl(q, 64), { signal })
  if (!res.ok) throw new Error(`Iconify respondió ${res.status}`)
  const json = (await res.json()) as { icons?: unknown }
  // doble filtro: aunque la API devolviera otro set, solo pasan nombres válidos y permitidos
  return Array.isArray(json.icons) ? json.icons.filter((i): i is string => typeof i === 'string' && safeIconName(i, '') === i) : []
}

/** Sugerencias cuando el buscador está vacío. */
export const SUGGESTED_ICONS = [
  'lucide:sparkles', 'lucide:rocket', 'lucide:zap', 'lucide:shield-check', 'lucide:heart', 'lucide:star',
  'lucide:arrow-right', 'lucide:check', 'lucide:mail', 'lucide:phone', 'lucide:map-pin', 'lucide:calendar',
  'lucide:user', 'lucide:users', 'lucide:settings', 'lucide:search', 'lucide:bell', 'lucide:home',
  'lucide:chart-line', 'lucide:credit-card', 'lucide:shopping-cart', 'lucide:github', 'lucide:twitter', 'lucide:linkedin',
  'tabler:brand-react', 'tabler:brand-tailwind', 'ph:lightning-duotone', 'ph:globe-duotone', 'mdi:palette', 'mdi:code-tags',
]
