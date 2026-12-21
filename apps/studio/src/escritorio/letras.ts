/** Las letras y los íconos que se pueden probar al instante en tu app. Las letras son de uso libre (OFL) y se guardan en la app. */
import { createElement, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import * as L from '@/components/icons'
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url'
import montserrat from '@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2?url'
import space_grotesk from '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?url'
import lora from '@fontsource-variable/lora/files/lora-latin-wght-normal.woff2?url'
import playfair_display from '@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2?url'
import caveat from '@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2?url'

export interface LetraT { nombre: string; dice: string; familia: string; archivo: string; cargar: () => Promise<unknown>; licencia: () => Promise<string> }
export const LETRAS: LetraT[] = [
  { nombre: 'Inter', dice: 'Clara', familia: 'Inter Variable', archivo: inter, cargar: () => import('@fontsource-variable/inter'), licencia: () => import('@fontsource-variable/inter/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Nunito', dice: 'Redonda y amable', familia: 'Nunito Variable', archivo: nunito, cargar: () => import('@fontsource-variable/nunito'), licencia: () => import('@fontsource-variable/nunito/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Montserrat', dice: 'Firme y moderna', familia: 'Montserrat Variable', archivo: montserrat, cargar: () => import('@fontsource-variable/montserrat'), licencia: () => import('@fontsource-variable/montserrat/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Space Grotesk', dice: 'De tecnología', familia: 'Space Grotesk Variable', archivo: space_grotesk, cargar: () => import('@fontsource-variable/space-grotesk'), licencia: () => import('@fontsource-variable/space-grotesk/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Lora', dice: 'Como un libro', familia: 'Lora Variable', archivo: lora, cargar: () => import('@fontsource-variable/lora'), licencia: () => import('@fontsource-variable/lora/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Playfair Display', dice: 'Elegante', familia: 'Playfair Display Variable', archivo: playfair_display, cargar: () => import('@fontsource-variable/playfair-display'), licencia: () => import('@fontsource-variable/playfair-display/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Caveat', dice: 'Escrita a mano', familia: 'Caveat Variable', archivo: caveat, cargar: () => import('@fontsource-variable/caveat'), licencia: () => import('@fontsource-variable/caveat/LICENSE?raw').then((m) => m.default) },
]
export const ICONOS_BOTON: { nombre: string; busca: string; lucide: string; I: ComponentType<{ className?: string }> }[] = [
  { nombre: 'Carro', busca: 'compra tienda', lucide: 'ShoppingCart', I: L.ShoppingCart },
  { nombre: 'Bolsa', busca: 'compra tienda', lucide: 'ShoppingBag', I: L.ShoppingBag },
  { nombre: 'Corazón', busca: 'favorito me gusta', lucide: 'Heart', I: L.Heart },
  { nombre: 'Estrella', busca: 'favorito opinión', lucide: 'Star', I: L.Star },
  { nombre: 'Casa', busca: 'inicio hogar', lucide: 'House', I: L.House },
  { nombre: 'Persona', busca: 'cuenta perfil usuario', lucide: 'User', I: L.User },
  { nombre: 'Sobre', busca: 'correo contacto mensaje', lucide: 'Mail', I: L.Mail },
  { nombre: 'Calendario', busca: 'fecha reserva hora', lucide: 'CalendarDays', I: L.CalendarDays },
  { nombre: 'Más', busca: 'agregar sumar', lucide: 'Plus', I: L.Plus },
  { nombre: 'Enviar', busca: 'mandar avión', lucide: 'Send', I: L.Send },
  { nombre: 'Cámara', busca: 'foto', lucide: 'Camera', I: L.Camera },
  { nombre: 'Candado', busca: 'seguro clave entrar', lucide: 'Lock', I: L.Lock },
  { nombre: 'Tarjeta', busca: 'pago pagar', lucide: 'CreditCard', I: L.CreditCard },
  { nombre: 'Descargar', busca: 'bajar guardar', lucide: 'Download', I: L.Download },
  { nombre: 'Buscar', busca: 'lupa', lucide: 'Search', I: L.Search },
  { nombre: 'Listo', busca: 'visto bien aceptar', lucide: 'Check', I: L.Check },
]

/** Un ícono como texto SVG (para ponerlo en la página de la app o en el diseño). */
export function svgDe(I: ComponentType<{ className?: string; strokeWidth?: number }>, props: { strokeWidth?: number } = {}): string {
  const d = document.createElement('div')
  const r = createRoot(d)
  flushSync(() => r.render(createElement(I, props)))
  const s = d.innerHTML
  r.unmount()
  return s
}
