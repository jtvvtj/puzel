/** Formateo con Prettier standalone (funciona igual en el navegador y en Node/vitest). */
import type { Plugin } from 'prettier'
import * as prettier from 'prettier/standalone'
import * as estree from 'prettier/plugins/estree'
import * as typescript from 'prettier/plugins/typescript'
import * as postcss from 'prettier/plugins/postcss'

export const PRETTIER_OPTIONS = { semi: false, singleQuote: false, printWidth: 100, trailingComma: 'all' as const }

export async function formatTsx(code: string, filepath = 'page.tsx'): Promise<string> {
  return prettier.format(code, {
    ...PRETTIER_OPTIONS,
    parser: 'typescript',
    filepath,
    plugins: [typescript as unknown as Plugin, estree as unknown as Plugin],
  })
}

export async function formatCss(code: string): Promise<string> {
  return prettier.format(code, { parser: 'css', plugins: [postcss as unknown as Plugin] })
}

/** Formatea; si Prettier falla (código del usuario inválido) devuelve el original y el error. */
export async function tryFormatTsx(code: string, filepath?: string): Promise<{ code: string; error?: string }> {
  try {
    return { code: await formatTsx(code, filepath) }
  } catch (e) {
    return { code, error: e instanceof Error ? e.message.split('\n')[0] : String(e) }
  }
}
