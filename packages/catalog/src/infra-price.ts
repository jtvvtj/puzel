/**
 * Precio de una infraestructura como suma de sus piezas (`data/infra/precios.yml`), en 2 variantes:
 *   administrada: la plataforma de hosting + servicios gestionados
 *   vps:          todo en un servidor propio (docker compose), con el tamaño según los servicios
 * Lo usa el clustering (precio de cada arquetipo) y Puzel (precio con los servicios reales de tu app).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { ROOT } from './paths'

export const PRECIOS_PATH = join(ROOT, 'data', 'infra', 'precios.yml')

type Triple = [number, number, number]
export interface Precios {
  revisado: string
  hosting: Record<string, { nombre: string; precio: Triple; nota?: string; estimado?: boolean; fuente: string }>
  vps: Record<'chico' | 'medio' | 'grande', { nombre: string; precio: number; fuente: string }>
  servicios: Record<string, { nombre: string; precio: Triple; nota?: string; estimado?: boolean; fuente: string }>
  incluido_en: Record<string, string[]>
}

export const loadPrecios = (path = PRECIOS_PATH): Precios => parse(readFileSync(path, 'utf8')) as Precios

/** Hosting que no sostiene procesos largos ni conexiones abiertas (tiempo real va aparte). */
const SERVERLESS = new Set(['vercel', 'netlify', 'cloudflare', 'aws', 'gcp', 'firebase'])
/** Servicios que pesan en un VPS (memoria/CPU). */
const HEAVY = ['postgres', 'mysql', 'mongodb', 'redis', 'search', 'queue', 's3', 'clickhouse']

export interface PriceLine {
  pieza: string
  precio: Triple
  estimado?: boolean
}

export interface Price {
  administrada: { total: Triple; lineas: PriceLine[]; hosting: string }
  vps: { total: Triple; lineas: PriceLine[]; tamano: string[] }
  estimado: boolean
}

const sum = (lines: PriceLine[]): Triple => lines.reduce<Triple>((a, l) => [a[0] + l.precio[0], a[1] + l.precio[1], a[2] + l.precio[2]], [0, 0, 0])

/**
 * `host` = familia de hosting (vercel, cloudflare, …, vps, k8s). `features` = rasgos (`svc:*`, `cf:*`).
 * Para apps autohospedadas (vps/k8s) la variante administrada usa Render como plataforma equivalente.
 */
export function priceOf(host: string, features: string[], p: Precios = loadPrecios()): Price {
  const svcs = features.filter((f) => f.startsWith('svc:')).map((f) => f.slice(4))
  const included = new Set(p.incluido_en[host] ?? [])
  const managedHost = host === 'vps' || host === 'k8s' ? 'render' : host
  const h = p.hosting[managedHost] ?? p.hosting.render!
  const admin: PriceLine[] = [{ pieza: h.nombre, precio: h.precio, ...(h.estimado ? { estimado: true } : {}) }]
  for (const s of svcs) {
    if (included.has(`svc:${s}`) || s === 'supabase') continue
    if (s === 'realtime' && !(SERVERLESS.has(managedHost) && !(host === 'cloudflare' && features.includes('cf:durable-objects')))) continue
    if (s === 'worker' && SERVERLESS.has(managedHost)) continue
    if (s === 'sqlite' && !SERVERLESS.has(managedHost)) continue
    const sv = p.servicios[s]
    if (!sv || (sv.precio[0] === 0 && sv.precio[1] === 0 && sv.precio[2] === 0)) continue
    admin.push({ pieza: sv.nombre, precio: sv.precio, ...(sv.estimado ? { estimado: true } : {}) })
  }
  // VPS: un servidor con todo dentro; el tamaño sube con los servicios pesados, y uno más en la escala alta
  const heavy = HEAVY.filter((s) => svcs.includes(s)).length
  const base: 'chico' | 'medio' | 'grande' = svcs.includes('clickhouse') || heavy >= 5 || (svcs.includes('search') && heavy >= 3) ? 'grande' : heavy >= 2 || svcs.includes('search') ? 'medio' : 'chico'
  const up = { chico: 'medio', medio: 'grande', grande: 'grande' } as const
  const sizes = [base, base, up[base]] as const
  const names = [...new Set(sizes.map((s) => p.vps[s].nombre.replace(/^VPS /, '').split(' (')[0]))]
  const vpsLines: PriceLine[] = [{ pieza: `VPS ${names.join(' → ')}`, precio: sizes.map((s) => p.vps[s].precio) as Triple }]
  // lo que no se autohospeda: correo saliente (reputación) sigue afuera
  if (svcs.includes('email')) vpsLines.push({ pieza: p.servicios.email!.nombre, precio: p.servicios.email!.precio })
  const estimado = admin.some((l) => l.estimado)
  return { administrada: { total: sum(admin), lineas: admin, hosting: managedHost }, vps: { total: sum(vpsLines), lineas: vpsLines, tamano: [...sizes] }, estimado }
}
