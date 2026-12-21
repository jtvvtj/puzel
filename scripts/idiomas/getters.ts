/**
 * En objetos que se arman al cargar el archivo (fuera de toda función), `clave: t('…')` quedaría fijo en el idioma del
 * momento de cargar. Este script lo cambia por `get clave() { return t('…') }`, que se calcula cada vez que se lee.
 * Dentro de funciones no toca nada. Lee el código con TypeScript, no con expresiones regulares.
 *   npx tsx scripts/idiomas/getters.ts <archivo.ts> [...]   (escribe los cambios y dice cuántos hizo)
 */
import { readFileSync, writeFileSync } from 'node:fs'
import ts from 'typescript'

const dentroDeFuncion = (n: ts.Node): boolean => {
  for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p) || ts.isClassLike(p)) return true
  return false
}
const esT = (e: ts.Expression) => ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 't'

let total = 0
for (const f of process.argv.slice(2)) {
  const texto = readFileSync(f, 'utf8')
  const fuente = ts.createSourceFile(f, texto, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const cambios: { desde: number; hasta: number; por: string }[] = []
  const ver = (n: ts.Node) => {
    if (ts.isPropertyAssignment(n) && esT(n.initializer) && !dentroDeFuncion(n)) {
      cambios.push({ desde: n.getStart(fuente), hasta: n.getEnd(), por: `get ${n.name.getText(fuente)}() { return ${n.initializer.getText(fuente)} }` })
    }
    ts.forEachChild(n, ver)
  }
  ver(fuente)
  if (!cambios.length) continue
  let nuevo = texto
  for (const c of cambios.sort((a, b) => b.desde - a.desde)) nuevo = nuevo.slice(0, c.desde) + c.por + nuevo.slice(c.hasta)
  writeFileSync(f, nuevo)
  total += cambios.length
  console.log(`${cambios.length}\t${f}`)
}
console.log(`Total: ${total} cambiados a get.`)
