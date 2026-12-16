/**
 * Campos reales para piezas HTML ya importadas (HyperUI, Mamba UI, Tailblocks): lo que html2jsx dejó escrito fijo en
 * el TSX (imagen, fecha, autor, etiqueta, enlace, precio, tiempo de lectura, cargo, avatar) pasa a ser una prop con
 * su valor original como `default`. Trabaja sobre los archivos locales: no vuelve a bajar nada (arriba los ejemplos
 * cambian de número y una pieza podría terminar siendo otra). Sin IA: lee el TSX con la API de TypeScript.
 *
 * Solo toca el componente principal si tiene la forma que genera html2jsx (`export interface XProps` + `export
 * function X({ …, className }: XProps)`); si no, lo salta. El `status` del smoke y `addedAt` se conservan.
 *
 * Uso: tsx scripts/importers/fields-from-fixed.ts [--dry] [--lib hyperui,mamba,…] (por defecto: todas)
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import ts from 'typescript'

export type FieldProp = 'image' | 'avatar' | 'date' | 'readTime' | 'author' | 'role' | 'label' | 'href' | 'price'

export const FIELD_PROP_LABEL: Record<FieldProp, string> = {
  image: 'Imagen (URL)',
  avatar: 'Avatar (URL)',
  date: 'Fecha',
  readTime: 'Tiempo de lectura',
  author: 'Autor',
  role: 'Cargo',
  label: 'Etiqueta',
  href: 'Enlace',
  price: 'Precio',
}

/** Valores de la demo en español (la imagen y el enlace no se pasan: el default sirve). */
const DEMO_ES: Partial<Record<FieldProp, string>> = {
  date: '12 de marzo de 2026',
  readTime: '6 min de lectura',
  author: 'Ana Torres',
  role: 'Directora de diseño',
  label: 'Diseño',
  price: '$29',
}

export interface FieldEdit {
  name: FieldProp
  default: string
}

const DATE = /^(\d{1,2}(st|nd|rd|th)?\s+[A-Z][a-z]{2,8},?\s+\d{4}|[A-Z][a-z]{2,8}\.?\s+\d{1,2}(st|nd|rd|th)?,?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})$/
const READ = /\b\d+\s*(min|mins|minutes?)\s*read\b/i
const BY = /^(by|por)\s+([A-Z][\p{L}.'-]+(\s+[A-Z][\p{L}.'-]+){0,3})$/u
const PRICE = /^[$€£]\s?\d[\d.,]*(\s*\/\s*[a-z]+)?$|^\d[\d.,]*\s?[$€£]$/i
/** «Ana Torres»: mayúscula inicial y el resto en minúsculas («UI DEVELOPER» es un cargo, no un nombre) */
const PERSON = /^[A-Z][\p{Ll}.'-]+(\s+[A-Z][\p{Ll}.'-]+){1,3}$/u
const CHIP = /\b(rounded-full|badge|uppercase)\b/
/** un cargo no es un email, una hora ni «hace 5 minutos» */
const NOT_ROLE = /@|\d{1,2}:\d{2}|\bago\b|\bhace\b|^\d/i
/** un chip no es un botón: «Order now», «Contact», «Read more» */
/** «Most popular», «Recommended», «Plan»: destacan un plan, no son una etiqueta de categoría */
const HIGHLIGHT = /\b(popular|recommended|best|plans?|pricing|save|off|new)\b/i
const ACTION = /^(order|buy|shop|contact|hello|hi|learn|read|view|see|get|sign|subscribe|join|start|try|download|add|book|follow|more|click|go)\b/i

const classOf = (el: ts.JsxOpeningLikeElement): string => {
  for (const a of el.attributes.properties) {
    if (ts.isJsxAttribute(a) && a.name.getText() === 'className' && a.initializer && ts.isStringLiteral(a.initializer)) return a.initializer.text
  }
  return ''
}
const attr = (el: ts.JsxOpeningLikeElement, name: string): ts.JsxAttribute | undefined =>
  el.attributes.properties.find((a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText() === name)
const tagOf = (el: ts.JsxOpeningLikeElement) => el.tagName.getText()
/** avatar: imagen redonda y chica (w-/h- ≤ 16) */
const isAvatar = (cls: string) => /\brounded-full\b/.test(cls) && /\b(size|w|h)-(\d+)\b/.test(cls) && Number(/\b(?:size|w|h)-(\d+)\b/.exec(cls)![1]) <= 16

/**
 * Calcula los reemplazos y devuelve el código nuevo. `existing` son las props que la pieza ya tiene (no se repiten).
 * Devuelve null si el archivo no tiene la forma esperada o no hay nada que convertir.
 */
export function transformFields(src: string, exportName: string, existing: string[]): { code: string; added: FieldEdit[] } | null {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const fn = sf.statements.find((s): s is ts.FunctionDeclaration => ts.isFunctionDeclaration(s) && s.name?.text === exportName)
  const iface = sf.statements.find((s): s is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(s) && s.name.text === `${exportName}Props`)
  const param = fn?.parameters[0]
  if (!fn?.body || !iface || !param || !ts.isObjectBindingPattern(param.name)) return null
  const binding = param.name
  const classNameEl = binding.elements.find((e) => e.name.getText() === 'className')
  if (!classNameEl) return null

  const taken = new Set<string>([...existing, ...binding.elements.map((e) => e.name.getText())])
  // candidatos por campo: solo se convierte un campo que aparece UNA vez (en una sección con 3 planes o 4 personas,
  // una prop cambiaría solo el primero y la pieza diría que «recibe precio» sin recibirlo de verdad)
  const found = new Map<FieldProp, { start: number; end: number; text: string; def: string }[]>()
  const seen = (name: FieldProp) => (found.get(name)?.length ?? 0) > 0
  const claim = (name: FieldProp, def: string, start: number, end: number, text: string) => {
    if (taken.has(name) || !def.trim() || /[{}]/.test(def)) return false
    const list = found.get(name) ?? []
    // el mismo texto puede llegar por dos caminos (elemento con un solo texto y texto mixto): cuenta una vez
    if (list.some((c) => c.start === start)) return true
    list.push({ start, end, text, def })
    found.set(name, list)
    return true
  }
  /** Reemplaza un texto JSX (o un trozo) por `{name}` conservando los espacios de alrededor. */
  const claimText = (name: FieldProp, node: ts.JsxText, match: string, def = match) => {
    const raw = node.getFullText()
    const i = raw.indexOf(match)
    if (i < 0) return false
    const start = node.getFullStart() + i
    return claim(name, def, start, start + match.length, `{${name}}`)
  }

  let avatarSeen = false
  let authorAt = -1
  /** contenedores de cada autor encontrado: el cargo va junto al nombre (mismo padre) */
  const authorParents = new Set<ts.Node>()
  const visit = (n: ts.Node) => {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) {
      const tag = tagOf(n)
      const cls = classOf(n)
      if (tag === 'img') {
        const s = attr(n, 'src')
        if (s?.initializer && ts.isStringLiteral(s.initializer) && /^https?:\/\//.test(s.initializer.text)) {
          const which: FieldProp = isAvatar(cls) ? 'avatar' : 'image'
          claim(which, s.initializer.text, s.initializer.getStart(), s.initializer.getEnd(), `{${which}}`)
          if (which === 'avatar') avatarSeen = true
        }
      }
      if (tag === 'a') {
        const h = attr(n, 'href')
        if (h?.initializer && ts.isStringLiteral(h.initializer) && h.initializer.text === '#') claim('href', '#', h.initializer.getStart(), h.initializer.getEnd(), '{href}')
      }
      // style={{ backgroundImage: "url('…')" }}
      const style = attr(n, 'style')
      if (style?.initializer && ts.isJsxExpression(style.initializer) && style.initializer.expression && ts.isObjectLiteralExpression(style.initializer.expression)) {
        for (const p of style.initializer.expression.properties) {
          if (ts.isPropertyAssignment(p) && p.name.getText() === 'backgroundImage' && ts.isStringLiteral(p.initializer)) {
            const m = /^url\((['"]?)(https?:\/\/[^'")]+)\1\)$/.exec(p.initializer.text)
            if (m) claim('image', m[2]!, p.initializer.getStart(), p.initializer.getEnd(), '`url(\'${image}\')`')
          }
        }
      }
    }
    if (ts.isJsxElement(n)) {
      const open = n.openingElement
      const tag = tagOf(open)
      const cls = classOf(open)
      const kids = n.children.filter((c) => !(ts.isJsxText(c) && !c.text.trim()))
      const only = kids.length === 1 && ts.isJsxText(kids[0]!) ? (kids[0] as ts.JsxText) : null
      const text = only?.text.replace(/\s+/g, ' ').trim() ?? ''
      if (only && text) {
        if (tag === 'time' || DATE.test(text)) claimText('date', only, only.text.trim())
        else if (BY.test(text)) {
          if (claimText('author', only, only.text.trim(), BY.exec(text)![2]!)) (authorAt = n.getStart()), authorParents.add(n.parent)
        } else if (READ.test(text) && text.length <= 24) claimText('readTime', only, only.text.trim())
        else if (PRICE.test(text)) claimText('price', only, only.text.trim())
        else if (avatarSeen && PERSON.test(text) && !ACTION.test(text) && !HIGHLIGHT.test(text) && /^(p|span|h3|h4|h5|strong|div|a|dt|dd|cite)$/.test(tag)) {
          if (claimText('author', only, only.text.trim())) (authorAt = n.getStart()), authorParents.add(n.parent)
        } else if (authorAt >= 0 && n.getStart() > authorAt && authorParents.has(n.parent) && !CHIP.test(cls) && !HIGHLIGHT.test(text) && !ACTION.test(text) && !PERSON.test(text) && text.length <= 40 && !/[.!?]$/.test(text) && !NOT_ROLE.test(text) && /^(p|span|dd|div|small)$/.test(tag)) {
          claimText('role', only, only.text.trim())
        } else if (CHIP.test(cls) && !ACTION.test(text) && !HIGHLIGHT.test(text) && !/[!?]$/.test(text) && text.length <= 24 && text.split(' ').length <= 3 && /^(span|p|a|div|strong|small)$/.test(tag)) claimText('label', only, only.text.trim())
      }
      // «28 Jan 2026 · 8 min read» o «… · 3 min read»: el tiempo de lectura dentro de un texto mixto
      for (const c of n.children) {
        if (ts.isJsxText(c)) {
          const m = READ.exec(c.text)
          if (m) {
            const end = c.text.indexOf(m[0]) + m[0].length
            const tail = c.text.slice(end).trim()
            if (!tail) claimText('readTime', c, c.text.slice(c.text.indexOf(m[0])).trim())
          }
        }
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(fn.body)
  const edits: { start: number; end: number; text: string }[] = []
  const added: FieldEdit[] = []
  for (const [name, list] of found) {
    if (list.length !== 1) continue
    const c = list[0]!
    if (edits.some((e) => c.start < e.end && c.end > e.start)) continue
    added.push({ name, default: c.def })
    edits.push(c)
  }
  if (!added.length) return null
  const order: FieldProp[] = ['image', 'avatar', 'label', 'date', 'readTime', 'author', 'role', 'price', 'href']
  added.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))

  // props nuevas: en la interfaz (antes de className) y en la desestructuración (con su default)
  const classMember = iface.members.find((m) => m.name?.getText() === 'className')
  if (!classMember) return null
  const ifaceText = added.map((a) => `  /** ${FIELD_PROP_LABEL[a.name]} */\n  ${a.name}?: string\n`).join('')
  const jsDoc = ts.getJSDocCommentsAndTags(classMember)[0]
  const ifaceAt = (jsDoc ?? classMember).getStart()
  // la línea de la interfaz empieza con 2 espacios: se inserta al comienzo de la línea
  const lineStart = src.lastIndexOf('\n', ifaceAt) + 1
  edits.push({ start: lineStart, end: lineStart, text: ifaceText })
  edits.push({ start: classNameEl.getStart(), end: classNameEl.getStart(), text: added.map((a) => `${a.name} = ${JSON.stringify(a.default)}, `).join('') })

  let code = src
  for (const e of edits.sort((a, b) => b.start - a.start)) code = code.slice(0, e.start) + e.text + code.slice(e.end)
  return { code, added }
}

/** Añade al demo los valores en español de los campos nuevos (los que tienen traducción). */
export function demoWithFields(demo: string, exportName: string, added: FieldEdit[]): string {
  const attrs = added.filter((a) => DEMO_ES[a.name]).map((a) => `${a.name}=${JSON.stringify(DEMO_ES[a.name])}`)
  if (!attrs.length) return demo
  const re = new RegExp(`<${exportName}(\\s[^>]*?)?\\s*/>`)
  return re.test(demo) ? demo.replace(re, (_m, rest: string | undefined) => `<${exportName}${rest ?? ''} ${attrs.join(' ')} />`) : demo
}

/** Piezas con contenido propio (tarjetas, artículos, equipo, precios, testimonios, perfil, productos), en cualquier librería. */
export const CONTENT = /\b(blog|posts?|articles?|news|product|products|ecommerce|shop|cart|testimonials?|reviews?|team|members?|pricing|plans?|profile|cards?)\b/i

export function isContentItem(name: string, item: Pick<ItemJson, 'title' | 'categories' | 'runtime'>): boolean {
  if (item.runtime && item.runtime !== 'react') return false
  // chats, menús, métricas y clima traen nombres, horas o cifras que no son contenido de una tarjeta
  if (/\b(chat|message|messages|menu|nav|navbar|sidebar|stats?|weather|kpi)\b/i.test(name.replace(/-/g, ' '))) return false
  return CONTENT.test(`${name.replace(/-/g, ' ')} ${item.title ?? ''} ${(item.categories ?? []).join(' ')}`)
}

/** Librerías a recorrer: todas menos las del piloto de piezas sacadas de apps (`app-*`, aún sin probar). */
export function allLibs(itemsRoot: string): string[] {
  return readdirSync(itemsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('app-'))
    .map((d) => d.name)
    .sort()
}

interface ItemJson {
  exportName: string
  title?: string
  categories?: string[]
  runtime?: string
  files: string[]
  demo?: string | null
  props: Record<string, { type: string; label?: string; default?: unknown }>
}

export function run(itemsRoot: string, libs: string[], dry: boolean) {
  const report: Record<string, { items: number; changed: number; fields: Record<string, number> }> = {}
  for (const lib of libs) {
    const r = { items: 0, changed: 0, fields: {} as Record<string, number> }
    for (const name of readdirSync(join(itemsRoot, lib)).sort()) {
      const dir = join(itemsRoot, lib, name)
      const itemPath = join(dir, 'item.json')
      if (!existsSync(itemPath)) continue
      const item = JSON.parse(readFileSync(itemPath, 'utf8')) as ItemJson
      if (!isContentItem(name, item) || !item.files?.[0]) continue
      r.items++
      const file = join(dir, item.files[0]!)
      const out = transformFields(readFileSync(file, 'utf8'), item.exportName, Object.keys(item.props))
      if (!out) continue
      r.changed++
      report[lib] = r
      for (const a of out.added) {
        r.fields[a.name] = (r.fields[a.name] ?? 0) + 1
        item.props[a.name] = { type: 'text', label: FIELD_PROP_LABEL[a.name], default: a.default }
      }
      if (dry) continue
      writeFileSync(file, out.code)
      writeFileSync(itemPath, JSON.stringify(item, null, 2) + '\n')
      const demoPath = item.demo ? join(dir, item.demo) : null
      if (demoPath && existsSync(demoPath)) writeFileSync(demoPath, demoWithFields(readFileSync(demoPath, 'utf8'), item.exportName, out.added))
    }
  }
  return report
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('fields-from-fixed.ts')) {
  const args = process.argv.slice(2)
  const root = resolve(import.meta.dirname, '../../items')
  const libArg = args[args.indexOf('--lib') + 1]
  const libs = args.includes('--lib') && libArg ? libArg.split(',') : allLibs(root)
  const rep = run(root, libs, args.includes('--dry'))
  for (const [lib, r] of Object.entries(rep)) console.log(`${lib}: ${r.changed}/${r.items} piezas con campos nuevos · ${JSON.stringify(r.fields)}`)
}
