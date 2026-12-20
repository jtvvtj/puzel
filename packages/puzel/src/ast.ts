/** Parser de TypeScript compartido (analizar y reglas de calidad). Se carga solo cuando hace falta. */
import { createRequire } from 'node:module'

export type TS = typeof import('typescript')
let tsMod: TS | null = null
export const ts = (): TS => (tsMod ??= createRequire(import.meta.url)('typescript') as TS)

export function parse(path: string, code: string) {
  const T = ts()
  return T.createSourceFile(path, code, T.ScriptTarget.Latest, true, /(x|\.m?js)$/.test(path) ? T.ScriptKind.TSX : T.ScriptKind.TS)
}
