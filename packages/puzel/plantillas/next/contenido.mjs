// Después de leer los artículos (velite), deja su código como parte del programa: el navegador no ejecuta textos sueltos.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const salida = 'SALIDA'
// la misma cuenta que src/puente/mdx.ts
const huella = (t) => {
  let a = 5381, b = 52711
  for (let i = 0; i < t.length; i++) (a = (a * 33) ^ t.charCodeAt(i)), (b = (b * 31) ^ t.charCodeAt(i))
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${t.length.toString(36)}`
}
const partes = new Map()
const ver = (x) => {
  if (typeof x === 'string') {
    if (/arguments\[0\]/.test(x) && /return\s*\{[^}]*default\s*:/.test(x)) partes.set(huella(x), x)
  } else if (x && typeof x === 'object') Object.values(x).forEach(ver)
}
for (const f of readdirSync(salida)) if (f.endsWith('.json')) ver(JSON.parse(readFileSync(`${salida}/${f}`, 'utf8')))
writeFileSync('src/puente/mdx-partes.ts', `// @ts-nocheck\n// Lo escribe scripts/contenido.mjs. No lo edites.\nexport const partes = {\n${[...partes].map(([h, c]) => `"${h}": function () {\n${c}\n},`).join('\n')}\n}\n`)
console.log(partes.size ? `${partes.size} artículos listos` : 'Contenidos listos')
