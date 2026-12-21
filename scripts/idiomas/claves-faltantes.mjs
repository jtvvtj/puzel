// Lista las claves que el código usa con t('…') o tr('…') y que no están en data/idiomas/es/*.json.
//   node scripts/idiomas/claves-faltantes.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const raiz = new URL('../..', import.meta.url).pathname
const es = Object.assign({}, ...readdirSync(join(raiz, 'data/idiomas/es')).map((f) => JSON.parse(readFileSync(join(raiz, 'data/idiomas/es', f), 'utf8'))))
const archivos = (d) => readdirSync(d).flatMap((x) => { const p = join(d, x); return x === 'node_modules' ? [] : statSync(p).isDirectory() ? archivos(p) : /\.tsx?$/.test(x) && !/\.test\./.test(x) ? [p] : [] })
let faltan = 0
for (const f of [...archivos(join(raiz, 'packages/puzel/src')), ...archivos(join(raiz, 'apps/studio/src'))]) {
  const s = readFileSync(f, 'utf8')
  for (const m of s.matchAll(/\b(?:t|tr)\(\s*['"`]([a-z0-9_-]+(?:\.[a-z0-9_-]+)+)['"`]/g)) if (!(m[1] in es)) { faltan++; console.log(`${f.replace(raiz, '')}: ${m[1]}`) }
}
console.log(`Faltan ${faltan} claves.`)
