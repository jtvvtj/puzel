/** Cambios que no necesitan una IA: poner una letra en los títulos de una app, con su archivo guardado adentro. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { safeTarget } from './add'
import { t as tr } from './idioma'

const BLOQUE = /\n*\/\* puzel:letra \*\/[\s\S]*?\/\* fin puzel:letra \*\/\n?/
export const letraCss = (nombre: string, url: string) =>
  `@font-face { font-family: "${nombre}"; src: url("${url}") format("woff2"); font-weight: 100 900; font-display: swap; }\nh1, h2, h3, h1 *, h2 *, h3 * { font-family: "${nombre}", sans-serif !important; }`

/** La hoja de estilos principal: la que trae Tailwind o, si no hay, la de siempre. */
function estilos(dir: string): string {
  const hay: string[] = []
  const ver = (rel: string) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      if (e.isSymbolicLink()) continue
      if (e.isDirectory()) ver(`${rel}/${e.name}`)
      else if (e.name.endsWith('.css') && !e.name.endsWith('.module.css')) hay.push(`${rel}/${e.name}`)
    }
  }
  if (existsSync(join(dir, 'src'))) ver('src')
  const de = hay.find((f) => /@tailwind\s+base|@import\s+["']tailwindcss/.test(readFileSync(join(dir, f), 'utf8'))) ?? hay.find((f) => /(index|global|app|main)s?\.css$/i.test(f))
  if (!de) throw new Error(tr('motor-barrido.letra.sin_estilos'))
  return de
}
export function ponerLetra(dir: string, x: { nombre: string; woff2: Buffer; licencia: string }) {
  if (!/^[A-Z][\w ]{1,39}$/.test(x.nombre)) throw new Error(tr('motor-barrido.letra.no_conozco'))
  if (x.woff2.subarray(0, 4).toString('latin1') !== 'wOF2' || x.woff2.length > 600_000) throw new Error(tr('motor-barrido.letra.no_sirve'))
  const n = x.nombre.toLowerCase().replace(/\W+/g, '-')
  const va = safeTarget(dir, `public/letras/${n}.woff2`)
  const css = safeTarget(dir, estilos(dir))
  mkdirSync(dirname(va), { recursive: true })
  writeFileSync(va, x.woff2)
  writeFileSync(safeTarget(dir, `public/letras/${n}-licencia.txt`), x.licencia.slice(0, 20_000))
  writeFileSync(css, `${readFileSync(css, 'utf8').replace(BLOQUE, '\n').trimEnd()}\n\n/* puzel:letra */\n${letraCss(x.nombre, `/letras/${n}.woff2`)}\n/* fin puzel:letra */\n`)
}
