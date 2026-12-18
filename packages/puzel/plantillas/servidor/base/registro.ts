/** Registro en JSON, una línea por hecho. Tapa claves, códigos, correos y tarjetas antes de escribir. */
const CAMPO = /clave|password|token|secreto|secret|cookie|authorization|firma|codigo|tarjeta|rut/i
const tapar = (t: string) =>
  t
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo]')
    .replace(/\b\d(?:[ -]?\d){12,18}\b/g, '[número]')
    .replace(/(token|clave|password|secreto|codigo)=[^\s&"]+/gi, '$1=[tapado]')

export function limpiar(v: unknown, campo = '', nivel = 0): unknown {
  if (CAMPO.test(campo)) return '[tapado]'
  if (typeof v === 'string') return tapar(v).slice(0, 2000)
  if (v instanceof Error) return { nombre: v.name, mensaje: tapar(v.message), pila: tapar(v.stack ?? '').split('\n').slice(1, 6) }
  if (v && typeof v === 'object') return nivel > 4 ? '…' : Array.isArray(v) ? v.slice(0, 20).map((x) => limpiar(x, '', nivel + 1)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpiar(x, k, nivel + 1)]))
  return v
}
const escribir = (nivel: string, hecho: string, datos: object = {}) => process.stdout.write(`${JSON.stringify({ hora: new Date().toISOString(), nivel, hecho, ...(limpiar(datos) as object) })}\n`)
export const registro = {
  info: (hecho: string, datos?: object) => escribir('info', hecho, datos),
  aviso: (hecho: string, datos?: object) => escribir('aviso', hecho, datos),
  error: (hecho: string, datos?: object) => escribir('error', hecho, datos),
}

/** Contadores del negocio (pedidos creados, pagos fallidos…): se leen en /api/admin/metricas. */
export const metricas = new Map<string, number>()
export const contar = (nombre: string, n = 1) => void metricas.set(nombre, (metricas.get(nombre) ?? 0) + n)
