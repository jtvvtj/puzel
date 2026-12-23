/**
 * El ícono de cada conexión en la Tienda y de cada servicio en «Conectar», en este orden:
 *   1. su logo oficial con permiso (data/infra/logos, el mismo de LogoDe),
 *   2. el ícono público de su sitio, el que sale en la pestaña del navegador (data/conexiones/iconos/<id>.png; de dónde
 *      salió cada uno está en fuentes.json; ver docs/permisos-logos.md),
 *   3. si no hay ninguno: sus iniciales en un cuadrado del color de su tipo (se dibuja aquí, no es un archivo).
 * Es decorativo: el nombre va siempre escrito al lado.
 */
import { logoDe } from '@/components/LogoDe'
import { cn } from '@/lib/cn'

const URLS = import.meta.glob<string>('../../../../../data/conexiones/iconos/*.png', { eager: true, query: '?url&no-inline', import: 'default' })
const ICONOS = new Map(Object.entries(URLS).map(([ruta, url]) => [ruta.slice(ruta.lastIndexOf('/') + 1), url]))

/** Color del cuadrado de iniciales según el tipo (las claves son las de CATEGORIAS en packages/puzel/src/conexiones.ts). */
export const COLOR_MONOGRAMA: Record<string, string> = {
  pagos: 'bg-emerald-700',
  envios: 'bg-amber-700',
  mensajes: 'bg-sky-700',
  redes: 'bg-pink-700',
  ventas: 'bg-orange-700',
  facturacion: 'bg-teal-700',
  ia: 'bg-violet-700',
  nube: 'bg-blue-700',
  automatizacion: 'bg-fuchsia-700',
  datos: 'bg-lime-700',
  gestion: 'bg-indigo-700',
}

const SOBRAN = new Set(['de', 'del', 'en', 'con', 'para', 'por', 'via', 'vía', 'la', 'las', 'los', 'el', 'y', 'e', 'and', 'the', 'of', 'da', 'do', 'api', 'apis'])
/** Iniciales para el monograma: «Mercado Pago» → «MP», «Flow» → «F», «99minutos» → «99». Sin lo que va entre paréntesis. */
export function iniciales(nombre: string): string {
  const limpio = nombre.replace(/\([^)]*\)/g, ' ').replace(/[–—/|].*$/, ' ')
  const palabras = limpio.split(/[\s.\-_&+·,:]+/).filter((p) => p && !SOBRAN.has(p.toLowerCase()) && /[\p{L}\p{N}]/u.test(p))
  const lista = palabras.length ? palabras : nombre.split(/\s+/).filter(Boolean)
  const primera = (p: string) => (/^\d/.test(p) ? (/^\d+/.exec(p)?.[0] ?? '').slice(0, 2) : ([...p.replace(/[^\p{L}\p{N}]/gu, '')][0] ?? ''))
  const a = primera(lista[0] ?? '')
  if (/^\d{2}$/.test(a) || lista.length < 2) return a.toUpperCase()
  return (a + primera(lista[1] ?? '')).toUpperCase().slice(0, 2)
}

export interface ConIcono { nombre: string; categoria: string; icono?: string | null; icono_tono?: 'oscuro' | 'claro' | null }

/** El de un servicio de «Conectar» (data/infra/mcp.yml), con el mismo criterio: su archivo lleva el id del servicio. Hoy
 *  ninguno pide fondo por tema (tono null en fuentes.json); si uno lo pidiera, la prueba avisa y se agrega `icono_tono`. */
export const iconoServicio = (s: { id: string; nombre: string }): ConIcono => ({ nombre: s.nombre, categoria: 'nube', icono: `${s.id}.png` })

/** Fondo del cuadrado para que el ícono se vea en los dos temas, sin contorno: un tono que lo separa de lo de atrás.
 *  Oscuro con transparencia → blanco suave en tema oscuro; claro con transparencia → oscuro en los dos. */
const TONO = 'bg-black/[0.06] dark:bg-white/[0.08]'
const FONDO = { oscuro: 'bg-black/[0.06] dark:bg-white/90', claro: 'bg-neutral-800', normal: TONO }

/** `xs` (16 px, sin fondo): para chips con el nombre al lado, como en «Terminar». */
export function IconoConexion({ c, tam = 'md' }: { c: ConIcono; tam?: 'xs' | 'sm' | 'md' | 'lg' }) {
  const xs = tam === 'xs'
  const caja = cn('grid shrink-0 place-items-center overflow-hidden', xs ? 'size-4 rounded-[4px]' : tam === 'sm' ? 'size-8 rounded-lg' : tam === 'md' ? 'size-10 rounded-xl' : 'size-14 rounded-2xl')
  const oficial = logoDe(c.nombre)
  if (oficial?.claro) {
    return (
      <span className={cn(caja, xs ? 'bg-transparent' : TONO, xs ? '' : tam === 'lg' ? 'p-2.5' : 'p-1.5')} aria-hidden data-icono="oficial">
        <img src={oficial.claro} alt="" className={cn('max-h-full max-w-full object-contain', oficial.oscuro && 'dark:hidden')} />
        {oficial.oscuro && <img src={oficial.oscuro} alt="" className="max-h-full max-w-full object-contain not-dark:hidden" />}
      </span>
    )
  }
  const url = c.icono ? ICONOS.get(c.icono) : undefined
  if (url) {
    return (
      <span className={cn(caja, xs && !c.icono_tono ? 'bg-transparent' : FONDO[c.icono_tono ?? 'normal'], xs ? (c.icono_tono ? 'p-px' : '') : tam === 'lg' ? 'p-2' : 'p-1')} aria-hidden data-icono="sitio">
        <img src={url} alt="" loading="lazy" decoding="async" width={64} height={64} className="size-full rounded-[22%] object-contain" />
      </span>
    )
  }
  return (
    <span className={cn(caja, 'font-semibold tracking-tight text-white', COLOR_MONOGRAMA[c.categoria] ?? 'bg-neutral-600', tam === 'lg' ? 'text-xl' : tam === 'md' ? 'text-[15px]' : xs ? 'text-[8px]' : 'text-xs')} aria-hidden data-icono="iniciales">
      {iniciales(c.nombre) || '?'}
    </span>
  )
}
