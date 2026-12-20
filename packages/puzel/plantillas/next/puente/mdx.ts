/** Un artículo (MDX) ya armado, a partir del texto con que lo nombra la página. El navegador no ejecuta textos sueltos. */
import { partes } from "./mdx-partes"

const huella = (t: string) => {
  let a = 5381, b = 52711
  for (let i = 0; i < t.length; i++) (a = (a * 33) ^ t.charCodeAt(i)), (b = (b * 31) ^ t.charCodeAt(i))
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${t.length.toString(36)}`
}
export const funcionDe = (codigo: string): ((...a: unknown[]) => any) => {
  const f = (partes as Record<string, (...a: unknown[]) => any>)[huella(codigo)]
  if (!f) throw new Error("Este artículo no está armado: corre npm run contenido.")
  return f
}
