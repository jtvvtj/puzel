/** Partes internas de Next (next/dist/…) que algunas apps importan directo: lo mismo, sobre las piezas de Puzel. */
import { NoEncontrado, Redirige } from "./nucleo"
export * from "./next-navigation"
export const isRedirectError = (e: unknown): boolean => e instanceof Redirige
export const isNotFoundError = (e: unknown): boolean => e instanceof NoEncontrado
export const isHTTPAccessFallbackError = isNotFoundError
export const isDynamicServerError = (_e: unknown) => false
export const isNextRouterError = (e: unknown) => isRedirectError(e) || isNotFoundError(e)
export const unstable_rethrow = (e: unknown) => { if (isNextRouterError(e)) throw e }
export const getRedirectTypeFromError = (_e: unknown) => "replace"
export const getURLFromRedirectError = (e: unknown) => (e instanceof Redirige ? e.a : "")
