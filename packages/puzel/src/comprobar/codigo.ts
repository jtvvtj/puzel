import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { t as tr } from '../idioma'

/** Código propio de la app (sin dependencias, compilados ni lo que Puzel guarda). */
export function codigoDe(dir: string): { archivo: string; texto: string }[] {
  const out: { archivo: string; texto: string }[] = []
  const ver = (d: string, rel: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (/^(node_modules|dist|build|coverage|\..*)$/.test(e.name) && e.name !== '.github') continue
      const r = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) ver(join(d, e.name), r)
      // un enlace podría apuntar a un archivo de la persona: no se lee
      else if (e.isFile() && /\.(tsx?|jsx?|mjs|cjs|sql|css|html|ya?ml|json)$/.test(e.name) && !/lock/.test(e.name)) out.push({ archivo: r, texto: readFileSync(join(d, e.name), 'utf8') })
    }
  }
  ver(dir, '')
  return out
}
/** Los enlaces de la app, de a uno y sin entrar en ellos. */
export function* enlacesDe(dir: string, rel = ''): Generator<string> {
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isSymbolicLink()) yield r
    else if (e.isDirectory() && !(e.name === 'node_modules' || e.name === '.venv' || e.name === 'venv' || e.name === '.next' || r === '.git' || r === '.puzel/tmp')) yield* enlacesDe(dir, r)
  }
}
/** Puzel lee la app desde afuera del encierro: un enlace dejado en ella le mostraría archivos de la persona. */
export function sinEnlaces(dir: string) {
  for (const ruta of enlacesDe(dir)) throw new Error(tr('motor-barrido.codigo.enlace', { ruta }))
}
export const huella = (dir: string) => createHash('sha256').update(codigoDe(dir).map((c) => c.archivo + c.texto).join('\0')).digest('hex').slice(0, 16)
