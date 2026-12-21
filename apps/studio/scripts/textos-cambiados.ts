/**
 * Busca textos en español del código original (git HEAD) que ya no aparecen ni en el código nuevo ni en
 * data/idiomas/es: señal de que al pasarlos a claves se cambió o se perdió un texto. Lee el código con TypeScript.
 *   npx tsx scripts/textos-cambiados.ts
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import ts from 'typescript'

const raiz = resolve(import.meta.dirname, '../../..')
const carpeta = join(raiz, 'data/idiomas/es')
const es = Object.assign({}, ...readdirSync(carpeta).map((f) => JSON.parse(readFileSync(join(carpeta, f), 'utf8')))) as Record<string, string>
const norm = (s: string) => s.replace(/\{[^}]*\}/g, '§').replace(/\s+/g, ' ').trim()
const valores = Object.values(es).map(norm).join('\n')
const cambiados = execFileSync('git', ['diff', '--name-only', '--diff-filter=M', '--', 'packages/puzel/src', 'apps/studio/src'], { cwd: raiz, encoding: 'utf8' }).split('\n').filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
const esTexto = (s: string) => /[a-záéíóúñ]{3,}/i.test(s) && (/[áéíóúñ¿¡]/.test(s) || s.trim().split(/\s+/).length >= 3) && !/^\s*(https?:|\/|\.\/|#|--)/.test(s)

let total = 0
for (const f of cambiados) {
  const viejo = execFileSync('git', ['show', `HEAD:${f}`], { cwd: raiz, encoding: 'utf8' })
  const nuevo = readFileSync(join(raiz, f), 'utf8').replace(/\s+/g, ' ')
  const fuente = ts.createSourceFile(f, viejo, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const trozos: string[] = []
  const ver = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) trozos.push(n.text)
    else if (ts.isTemplateExpression(n)) { trozos.push(n.head.text); for (const s of n.templateSpans) trozos.push(s.literal.text) }
    else if (ts.isJsxText(n)) trozos.push(n.text)
    if (ts.isImportDeclaration(n) || ts.isRegularExpressionLiteral(n)) return
    ts.forEachChild(n, ver)
  }
  ver(fuente)
  for (const t of trozos) {
    const x = norm(t)
    if (x.length < 6 || !esTexto(x)) continue
    if (nuevo.includes(t.replace(/\s+/g, ' ').trim()) || valores.includes(x)) continue
    total++
    console.log(`${f}: «${x.slice(0, 120)}»`)
  }
}
console.log(`Total: ${total} textos que ya no se encuentran.`)
