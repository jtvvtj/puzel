/**
 * Cuenta los textos de la pantalla que todavía no pasan por t() (docs/idiomas.md): texto entre etiquetas JSX y los
 * atributos aria-label, title, placeholder, alt y label con letras. Lee el código con TypeScript (no con expresiones
 * regulares), así que no confunde comentarios ni código.
 *   npx tsx scripts/textos-sin-pasar.ts [carpeta-o-archivo …] [--detalle] [--max N]
 * Sale con código 1 si encuentra más de N (por defecto: no falla, solo informa).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript'

const args = process.argv.slice(2)
const detalle = args.includes('--detalle')
const maxI = args.indexOf('--max')
const max = maxI >= 0 ? Number(args[maxI + 1]) : Number.POSITIVE_INFINITY
const base = resolve(import.meta.dirname, '../src')
const rutas = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--max').map((a) => resolve(a))
const ATRIBUTOS = new Set(['aria-label', 'title', 'placeholder', 'alt', 'label'])
/** Al menos dos letras seguidas: «Guardar», «Sí». No cuenta «·», «→», «3», «/». */
const conLetras = (s: string) => /\p{L}{2,}/u.test(s)

function archivos(d: string): string[] {
  if (statSync(d).isFile()) return /\.tsx$/.test(d) && !/\.test\.tsx$/.test(d) ? [d] : []
  return readdirSync(d).flatMap((x) => (x === 'node_modules' ? [] : archivos(join(d, x))))
}

let total = 0
const porArchivo: [string, number][] = []
for (const f of (rutas.length ? rutas : [base]).flatMap(archivos)) {
  const fuente = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const hallados: string[] = []
  const ver = (n: ts.Node) => {
    if (ts.isJsxText(n) && conLetras(n.text)) hallados.push(n.text.trim())
    if (ts.isJsxAttribute(n) && ATRIBUTOS.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer) && conLetras(n.initializer.text)) hallados.push(`${n.name.getText()}="${n.initializer.text}"`)
    ts.forEachChild(n, ver)
  }
  ver(fuente)
  if (!hallados.length) continue
  total += hallados.length
  porArchivo.push([relative(base, f), hallados.length])
  if (detalle) for (const h of hallados) console.log(`  ${relative(base, f)}: ${h.replace(/\s+/g, ' ').slice(0, 100)}`)
}
for (const [f, n] of porArchivo.sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(4)}  ${f}`)
console.log(`Total: ${total} textos sin pasar en ${porArchivo.length} archivos.`)
if (total > max) process.exit(1)
