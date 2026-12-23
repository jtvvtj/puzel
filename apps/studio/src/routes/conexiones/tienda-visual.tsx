/**
 * Lo visual de la Tienda de conexiones: el ícono y el color de cada tipo de conexión, y la bandera de cada país.
 * Las banderas son imágenes (de flag-icons, MIT; ver src/assets/banderas/LEEME.md) y no emojis, porque en Windows los
 * emojis de bandera salen como dos letras.
 */
import type { ComponentType, SVGProps } from 'react'
import { Cloud, CreditCard, Database, Globe, LayoutGrid, MapIcon, MessagesSquare, ReceiptText, Share2, Sparkles, Store, Truck, UsersRound, Workflow } from '@/components/icons'
import { cn } from '@/lib/cn'

type Icono = ComponentType<SVGProps<SVGSVGElement>>

/** Ícono y color (legible en tema claro y oscuro) de cada tipo; las claves son las de CATEGORIAS en packages/puzel/src/conexiones.ts. */
export const TIPOS: Record<string, { Icono: Icono; color: string }> = {
  pagos: { Icono: CreditCard, color: 'text-emerald-600 dark:text-emerald-400' },
  envios: { Icono: Truck, color: 'text-amber-700 dark:text-amber-400' },
  mensajes: { Icono: MessagesSquare, color: 'text-sky-600 dark:text-sky-400' },
  redes: { Icono: Share2, color: 'text-pink-600 dark:text-pink-400' },
  ventas: { Icono: Store, color: 'text-orange-600 dark:text-orange-400' },
  facturacion: { Icono: ReceiptText, color: 'text-teal-700 dark:text-teal-400' },
  ia: { Icono: Sparkles, color: 'text-violet-600 dark:text-violet-400' },
  nube: { Icono: Cloud, color: 'text-blue-600 dark:text-blue-400' },
  automatizacion: { Icono: Workflow, color: 'text-fuchsia-600 dark:text-fuchsia-400' },
  datos: { Icono: Database, color: 'text-lime-700 dark:text-lime-400' },
  gestion: { Icono: UsersRound, color: 'text-indigo-600 dark:text-indigo-400' },
}

/** El ícono de un tipo («» = todos los tipos). Decorativo: el nombre del tipo va siempre escrito al lado. */
export function IconoTipo({ tipo, className }: { tipo: string; className?: string }) {
  const d = TIPOS[tipo]
  const I = d?.Icono ?? LayoutGrid
  return <I aria-hidden className={cn('size-4 shrink-0', d ? d.color : 'text-muted-foreground', className)} />
}

const archivos = import.meta.glob<string>('../../assets/banderas/*.{svg,png}', { eager: true, query: '?url', import: 'default' })
const BANDERAS: Record<string, string> = Object.fromEntries(Object.entries(archivos).map(([ruta, url]) => [(/([a-z]{2})\.(?:svg|png)$/.exec(ruta)?.[1] ?? '').toUpperCase(), url]))

/** Códigos de país que tienen bandera (para las pruebas). */
export const conBandera = (p: string) => p in BANDERAS

/** Bandera de 20×15 px con esquinas redondeadas y un borde sutil. «global» = un globo; «» = todos los países. Decorativa. */
export function Bandera({ pais, className }: { pais: string; className?: string }) {
  if (pais === 'global') return <Globe aria-hidden className={cn('size-4 shrink-0 text-sky-600 dark:text-sky-400', className)} />
  const url = BANDERAS[pais.toUpperCase()]
  if (!url) return <MapIcon aria-hidden className={cn('size-4 shrink-0 text-muted-foreground', className)} />
  return <img src={url} alt="" aria-hidden width={20} height={15} loading="lazy" decoding="async" draggable={false} className={cn('h-[15px] w-5 shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgb(0_0_0/0.14)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.18)]', className)} />
}
