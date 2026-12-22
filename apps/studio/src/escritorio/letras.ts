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
import { t } from '@/lib/idioma'

export interface LetraT { nombre: string; dice: string; familia: string; archivo: string; cargar: () => Promise<unknown>; licencia: () => Promise<string> }
export const LETRAS: LetraT[] = [
  { nombre: 'Inter', get dice() { return t('pantalla-barrido.letra.inter') }, familia: 'Inter Variable', archivo: inter, cargar: () => import('@fontsource-variable/inter'), licencia: () => import('@fontsource-variable/inter/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Nunito', get dice() { return t('pantalla-barrido.letra.nunito') }, familia: 'Nunito Variable', archivo: nunito, cargar: () => import('@fontsource-variable/nunito'), licencia: () => import('@fontsource-variable/nunito/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Montserrat', get dice() { return t('pantalla-barrido.letra.montserrat') }, familia: 'Montserrat Variable', archivo: montserrat, cargar: () => import('@fontsource-variable/montserrat'), licencia: () => import('@fontsource-variable/montserrat/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Space Grotesk', get dice() { return t('pantalla-barrido.letra.space_grotesk') }, familia: 'Space Grotesk Variable', archivo: space_grotesk, cargar: () => import('@fontsource-variable/space-grotesk'), licencia: () => import('@fontsource-variable/space-grotesk/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Lora', get dice() { return t('pantalla-barrido.letra.lora') }, familia: 'Lora Variable', archivo: lora, cargar: () => import('@fontsource-variable/lora'), licencia: () => import('@fontsource-variable/lora/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Playfair Display', get dice() { return t('pantalla-barrido.letra.playfair_display') }, familia: 'Playfair Display Variable', archivo: playfair_display, cargar: () => import('@fontsource-variable/playfair-display'), licencia: () => import('@fontsource-variable/playfair-display/LICENSE?raw').then((m) => m.default) },
  { nombre: 'Caveat', get dice() { return t('pantalla-barrido.letra.caveat') }, familia: 'Caveat Variable', archivo: caveat, cargar: () => import('@fontsource-variable/caveat'), licencia: () => import('@fontsource-variable/caveat/LICENSE?raw').then((m) => m.default) },
]
export const ICONOS_BOTON: { nombre: string; busca: string; lucide: string; I: ComponentType<{ className?: string }> }[] = [
  { get nombre() { return t('pantalla-barrido.icono.carro') }, get busca() { return t('pantalla-barrido.icono.carro.busca') }, lucide: 'ShoppingCart', I: L.ShoppingCart },
  { get nombre() { return t('pantalla-barrido.icono.bolsa') }, get busca() { return t('pantalla-barrido.icono.bolsa.busca') }, lucide: 'ShoppingBag', I: L.ShoppingBag },
  { get nombre() { return t('pantalla-barrido.icono.corazon') }, get busca() { return t('pantalla-barrido.icono.corazon.busca') }, lucide: 'Heart', I: L.Heart },
  { get nombre() { return t('pantalla-barrido.icono.estrella') }, get busca() { return t('pantalla-barrido.icono.estrella.busca') }, lucide: 'Star', I: L.Star },
  { get nombre() { return t('pantalla-barrido.icono.casa') }, get busca() { return t('pantalla-barrido.icono.casa.busca') }, lucide: 'House', I: L.House },
  { get nombre() { return t('pantalla-barrido.icono.persona') }, get busca() { return t('pantalla-barrido.icono.persona.busca') }, lucide: 'User', I: L.User },
  { get nombre() { return t('pantalla-barrido.icono.sobre') }, get busca() { return t('pantalla-barrido.icono.sobre.busca') }, lucide: 'Mail', I: L.Mail },
  { get nombre() { return t('pantalla-barrido.icono.calendario') }, get busca() { return t('pantalla-barrido.icono.calendario.busca') }, lucide: 'CalendarDays', I: L.CalendarDays },
  { get nombre() { return t('pantalla-barrido.icono.mas') }, get busca() { return t('pantalla-barrido.icono.mas.busca') }, lucide: 'Plus', I: L.Plus },
  { get nombre() { return t('pantalla-barrido.icono.enviar') }, get busca() { return t('pantalla-barrido.icono.enviar.busca') }, lucide: 'Send', I: L.Send },
  { get nombre() { return t('pantalla-barrido.icono.camara') }, get busca() { return t('pantalla-barrido.icono.camara.busca') }, lucide: 'Camera', I: L.Camera },
  { get nombre() { return t('pantalla-barrido.icono.candado') }, get busca() { return t('pantalla-barrido.icono.candado.busca') }, lucide: 'Lock', I: L.Lock },
  { get nombre() { return t('pantalla-barrido.icono.tarjeta') }, get busca() { return t('pantalla-barrido.icono.tarjeta.busca') }, lucide: 'CreditCard', I: L.CreditCard },
  { get nombre() { return t('pantalla-barrido.icono.descargar') }, get busca() { return t('pantalla-barrido.icono.descargar.busca') }, lucide: 'Download', I: L.Download },
  { get nombre() { return t('pantalla-barrido.icono.buscar') }, get busca() { return t('pantalla-barrido.icono.buscar.busca') }, lucide: 'Search', I: L.Search },
  { get nombre() { return t('pantalla-barrido.icono.listo') }, get busca() { return t('pantalla-barrido.icono.listo.busca') }, lucide: 'Check', I: L.Check },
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
