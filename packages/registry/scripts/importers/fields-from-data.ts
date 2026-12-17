/**
 * Datos en array → prop. Muchas piezas (uitripled, coss, ui-layouts…) recorren una lista escrita en el módulo
 * (`const blogPosts = [{ title, image, date }, …]` + `blogPosts.map(...)`): se ven bien pero muestran siempre los mismos
 * artículos. Este script expone esa lista como prop con la original como default:
 *
 *   const defaultBlogPosts = [...]
 *   export function BlogBlock({ blogPosts = defaultBlogPosts }: { blogPosts?: Array<(typeof defaultBlogPosts)[number]> } = {})
 *
 * Reglas: la lista es de objetos literales (≥ 2), no se exporta y solo se usa dentro del componente principal. Con
 * varias listas se expone la principal (la que más claves de contenido tiene). Sin IA, sobre los archivos locales; el
 * `status` del smoke se conserva. La lista no va a `item.json` (el schema no tiene tipo lista): Puzel la lee del código.
 *
 * Uso: tsx scripts/importers/fields-from-data.ts [--dry] [--lib uitripled,coss,…] (por defecto: todas)
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import ts from 'typescript'
import { allLibs, isContentItem } from './fields-from-fixed'

/** claves que delatan contenido propio (no estilos ni animación) */
const CONTENT_KEY = /^(title|name|heading|headline|excerpt|description|summary|text|quote|content|body|image|img|src|cover|photo|thumbnail|avatar|author|date|time|publishedAt|readTime|category|categories|tag|tags|label|price|amount|role|position|company|href|link|url|rating|stars|bio|location)$/i

export interface DataResult {
  code: string
  /** nombre de la prop (el de la lista original) */
  prop: string
  /** claves del primer elemento */
  keys: string[]
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Nombres de lista que un gráfico o una tabla muestran (chartData, series, rows, invoices…). */
const CHART_LIST = /(data|series|points|values|stats|metrics|rows|items|invoices|orders|users|customers|transactions|payments|products|employees|records)$/i

/**
 * `charts`: modo gráficos. Acepta la lista que el gráfico dibuja aunque sus claves no sean «contenido» (month,
 * desktop, value…): por el nombre de la lista o porque sus elementos traen cifras.
 */
export function transformData(src: string, exportName: string, o: { charts?: boolean } = {}): DataResult | null {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const fn = sf.statements.find((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name?.text === exportName)
  if (!fn?.body) return null

  // listas del módulo: `const x (: T)? = [ {…}, {…} ]`, sin export
  const lists: { decl: ts.VariableDeclaration; stmt: ts.VariableStatement; name: string; keys: string[]; score: number }[] = []
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st) || st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue
    if (!(st.declarationList.flags & ts.NodeFlags.Const) || st.declarationList.declarations.length !== 1) continue
    const d = st.declarationList.declarations[0]!
    if (!ts.isIdentifier(d.name) || !d.initializer || !ts.isArrayLiteralExpression(d.initializer)) continue
    const els = d.initializer.elements
    if (els.length < 2 || !els.every(ts.isObjectLiteralExpression)) continue
    const keys = (els[0] as ts.ObjectLiteralExpression).properties
      .map((p) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : ''))
      .filter(Boolean)
    let score = keys.filter((k) => CONTENT_KEY.test(k)).length
    // definiciones de columnas de una tabla (cell, header, accessorKey) no son los datos
    if (o.charts && keys.some((k) => /^(cell|header|accessorKey|accessorFn)$/.test(k))) continue
    if (o.charts) {
      const numeric = (els[0] as ts.ObjectLiteralExpression).properties.some((p) => ts.isPropertyAssignment(p) && ts.isNumericLiteral(p.initializer))
      if (CHART_LIST.test(d.name.text) || numeric) score = Math.max(score, 2) + (CHART_LIST.test(d.name.text) ? 1 : 0)
    }
    if (score >= 2) lists.push({ decl: d, stmt: st, name: d.name.text, keys, score })
  }
  if (!lists.length) return null

  // solo se usa dentro del componente principal (si otro componente/función la lee, cambiarla rompería ese otro)
  const refs = new Map<string, ts.Identifier[]>()
  const usedOnlyInMain = (name: string, decl: ts.VariableDeclaration) => {
    let ok = true
    let inMain = 0
    const mine: ts.Identifier[] = []
    refs.set(name, mine)
    const walk = (n: ts.Node) => {
      if (ts.isIdentifier(n) && n.text === name && n !== decl.name) {
        // `obj.blogPosts` o `{ blogPosts: … }` no son referencias a la lista
        const p = n.parent
        const isRef = !(ts.isPropertyAccessExpression(p) && p.name === n) && !(ts.isPropertyAssignment(p) && p.name === n)
        if (isRef) {
          if (n.pos >= fn.body!.pos && n.end <= fn.body!.end) inMain++, mine.push(n)
          else ok = false
        }
      }
      ts.forEachChild(n, walk)
    }
    walk(sf)
    return ok && inMain > 0
  }
  const pick = lists.filter((l) => usedOnlyInMain(l.name, l.decl)).sort((a, b) => b.score - a.score)[0]
  if (!pick) return null

  // `CUSTOMERS` / `INITIAL_CARDS` → `customers` / `initialCards` (nombre de prop normal)
  const prop = /^[A-Z0-9_]+$/.test(pick.name) ? pick.name.toLowerCase().replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase()) : pick.name
  const def = `default${cap(prop)}`
  if (src.includes(def) || (prop !== pick.name && new RegExp(`\\b${prop}\\b`).test(src))) return null
  const declType = pick.decl.type ? pick.decl.type.getText(sf) : null
  const type = declType && /\[\]$/.test(declType) ? declType : `Array<(typeof ${def})[number]>`

  const edits: { start: number; end: number; text: string }[] = []
  // 1) renombra la declaración (y los usos dentro del componente si la prop se llama distinto)
  edits.push({ start: pick.decl.name.getStart(), end: pick.decl.name.getEnd(), text: def })
  if (prop !== pick.name) for (const r of refs.get(pick.name) ?? []) edits.push({ start: r.getStart(), end: r.getEnd(), text: prop })
  // 2) parámetro del componente
  const param = fn.parameters[0]
  if (!param) {
    const open = fn.parameters.pos
    edits.push({ start: open, end: open, text: `{ ${prop} = ${def} }: { ${prop}?: ${type} } = {}` })
  } else {
    if (!ts.isObjectBindingPattern(param.name) || !param.type) return null
    if (param.name.elements.some((e) => e.name.getText() === prop || e.dotDotDotToken)) return null
    // agrega a la desestructuración
    const first = param.name.elements[0]
    if (first) edits.push({ start: first.getStart(), end: first.getStart(), text: `${prop} = ${def}, ` })
    else edits.push({ start: param.name.getStart() + 1, end: param.name.getStart() + 1, text: ` ${prop} = ${def} ` })
    // y al tipo: literal en línea o interfaz/type del mismo archivo
    const member = `  ${prop}?: ${type}\n`
    if (ts.isTypeLiteralNode(param.type)) {
      edits.push({ start: param.type.getStart() + 1, end: param.type.getStart() + 1, text: ` ${prop}?: ${type};` })
    } else if (ts.isTypeReferenceNode(param.type)) {
      const tname = param.type.typeName.getText(sf)
      const target = sf.statements.find(
        (s) => (ts.isInterfaceDeclaration(s) && s.name.text === tname) || (ts.isTypeAliasDeclaration(s) && s.name.text === tname && ts.isTypeLiteralNode(s.type)),
      )
      if (!target) return null
      const body = ts.isInterfaceDeclaration(target) ? target : (target as ts.TypeAliasDeclaration).type
      const brace = src.indexOf('{', ts.isInterfaceDeclaration(target) ? target.name.getEnd() : body.getStart())
      if (brace < 0) return null
      edits.push({ start: brace + 1, end: brace + 1, text: `\n${member.replace(/\n$/, '')}` })
    } else return null
  }
  let code = src
  for (const e of edits.sort((a, b) => b.start - a.start)) code = code.slice(0, e.start) + e.text + code.slice(e.end)
  return { code, prop, keys: pick.keys }
}

interface ItemJson {
  exportName: string
  title?: string
  categories?: string[]
  runtime?: string
  files: string[]
}

export function run(itemsRoot: string, libs: string[], dry: boolean, o: { charts?: boolean } = {}) {
  const report: Record<string, { changed: number; props: string[] }> = {}
  for (const lib of libs) {
    for (const name of readdirSync(join(itemsRoot, lib)).sort()) {
      const itemPath = join(itemsRoot, lib, name, 'item.json')
      if (!existsSync(itemPath)) continue
      const item = JSON.parse(readFileSync(itemPath, 'utf8')) as ItemJson
      // modo gráficos: solo piezas de la categoría chart (React); si no, las de contenido
      // gráficos y tablas: una pieza que muestra todo el conjunto de datos (filas, series)
      const isChart = (item.categories ?? []).some((c) => c === 'chart' || c === 'table') && (!item.runtime || item.runtime === 'react')
      if ((o.charts ? !isChart : !isContentItem(name, item)) || !item.files?.[0]) continue
      const file = join(itemsRoot, lib, name, item.files[0])
      const out = transformData(readFileSync(file, 'utf8'), item.exportName, o)
      if (!out) continue
      const r = (report[lib] ??= { changed: 0, props: [] })
      r.changed++
      r.props.push(`${name}.${out.prop}(${out.keys.join('|')})`)
      if (!dry) writeFileSync(file, out.code)
    }
  }
  return report
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('fields-from-data.ts')) {
  const args = process.argv.slice(2)
  const root = resolve(import.meta.dirname, '../../items')
  const libArg = args[args.indexOf('--lib') + 1]
  const libs = args.includes('--lib') && libArg ? libArg.split(',') : allLibs(root)
  const rep = run(root, libs, args.includes('--dry'), { charts: args.includes('--charts') })
  let total = 0
  for (const [lib, r] of Object.entries(rep)) {
    total += r.changed
    console.log(`${lib}: ${r.changed} · ${args.includes('--verbose') ? r.props.join(' ') : r.props.slice(0, 3).join(' ')}`)
  }
  console.log(`total: ${total}`)
}
