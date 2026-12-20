/**
 * next-intl/server en el navegador: lo que la original pedía en el servidor (getTranslations, getMessages…) sale de su
 * misma configuración (i18n/request), con el idioma de la dirección.
 */
import { createFormatter, createTranslator } from "next-intl"
import configuracion from "CONFIGURACION"
import { idiomas } from "./idiomas"

type Config = { locale?: string; messages?: Record<string, any>; timeZone?: string; now?: Date }
let fijado: string | undefined
const deLaDireccion = () => {
  const x = location.pathname.split("/")[1]
  return x && idiomas.includes(x) ? x : undefined
}
const pedidos = new Map<string, Promise<Config>>()
function cfg(): Promise<Config> {
  const pedido = fijado ?? deLaDireccion()
  const k = pedido ?? ""
  let p = pedidos.get(k)
  if (!p) {
    const f = configuracion as unknown as (o: { requestLocale: Promise<string | undefined>; locale?: string }) => Config | Promise<Config>
    p = Promise.resolve(f({ requestLocale: Promise.resolve(pedido), locale: pedido }))
    pedidos.set(k, p)
  }
  return p
}
export function getRequestConfig<T>(f: T): T {
  return f
}
export function setRequestLocale(l: string) {
  fijado = l
}
export const unstable_setRequestLocale = setRequestLocale
export async function getMessages(_o?: unknown) {
  return (await cfg()).messages ?? {}
}
export async function getLocale() {
  return (await cfg()).locale ?? fijado ?? deLaDireccion() ?? "en"
}
export async function getTranslations(o?: string | { namespace?: string; locale?: string }) {
  const c = await cfg()
  const namespace = typeof o === "string" ? o : o?.namespace
  return createTranslator({ locale: c.locale ?? "en", messages: c.messages ?? {}, namespace: namespace as never }) as any
}
export async function getFormatter(_o?: unknown) {
  const c = await cfg()
  return createFormatter({ locale: c.locale ?? "en", timeZone: c.timeZone })
}
export async function getNow() {
  return (await cfg()).now ?? new Date()
}
export async function getTimeZone() {
  return (await cfg()).timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
}
