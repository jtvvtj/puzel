/**
 * Lee una app ajena (sin ejecutarla) y separa lo que se ve de lo que toca el servidor:
 * - páginas (Next.js con `app/`, o una app de Vite con React),
 * - módulos que se conservan tal cual,
 * - «frontera»: módulos del servidor que las páginas importan directo. Son los únicos que hay que volver a escribir.
 */
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { dirname, join, posix, relative, sep } from 'node:path'
import type { Node, SourceFile } from 'typescript'
import { parse, ts } from '../ast'
import { stripJsonComments } from '../scan'

export class NoPuedo extends Error {}

export interface Modulo {
  archivo: string
  codigo: string
  /** lo que importa de la propia app: ruta resuelta → nombres (`*` si es todo) */
  propios: { a: string; nombres: string[]; tipo: boolean; texto: string }[]
  /** contenidos que arma otra herramienta (velite): cómo lo importa → dónde queda */
  contenidos: { texto: string; a: string }[]
  /** importes de la propia app que no llevan a ningún archivo */
  perdidos: string[]
  /** de esos, los que lleva a un lugar de la app que armaba otra herramienta (`.content-collections/generated`): qué nombres usa */
  faltan?: { texto: string; a: string; nombres: string[]; tipos: string[] }[]
  /** paquete (como se importa) → nombres que se usan de él */
  usos?: Record<string, { nombres: string[]; tipos: string[] }>
  /** importes del cliente de Prisma que la original generaba en su carpeta (`@/generated/prisma`) */
  prismas?: string[]
  paquetes: string[]
  servidor: boolean
  /** por qué es del servidor */
  porque?: string
  /** toca la base de datos o el sistema: quien lo use sin dibujar nada también es del servidor */
  hondo?: boolean
}
export interface Pagina {
  /** dirección con parámetros al estilo de react-router */
  ruta: string
  archivo: string
  /** de afuera hacia adentro, sin el de la raíz */
  marcos: string[]
  cargando?: string
  error?: string
}
/** Una ranura de Next (`@modal`): algo que se muestra junto a la página, a veces encima de ella. */
export interface Ranura {
  marco: string
  nombre: string
  defecto?: string
  /** `encima`: solo al llegar desde otra página de la app; si se entra directo, se ve la página completa */
  paginas: { ruta: string; archivo: string; encima: boolean }[]
}
export interface Lectura {
  tipo: 'next-app' | 'next-pages' | 'vite'
  raiz: string
  /** carpeta del código, relativa a la raíz ('' o 'src') */
  fuente: string
  paginas: Pagina[]
  marcoRaiz?: string
  noExiste?: string
  ranuras: Ranura[]
  /** `app/[locale]/…`: la misma página en varios idiomas */
  idiomas?: { param: string; lista: string[]; defecto: string }
  /** artículos y textos en archivos aparte, que arma velite */
  contenido?: { config: string; salida: string; raiz: string }
  /** nombres de tablas y listas de Prisma, para hacer sus tipos */
  prisma?: string
  entrada?: string
  /** todo lo que alcanzan las páginas y se conserva */
  conservar: string[]
  /** archivos que la original armaba con otra herramienta y no vienen: quién los usa y con qué nombres */
  faltan: { a: string; nombres: string[]; tipos: string[]; usan: string[] }[]
  frontera: { archivo: string; nombres: string[]; tipos: string[]; usan: string[] }[]
  /** direcciones /api que llaman las páginas, con sus métodos */
  llamadas: { ruta: string; metodos: string[]; archivo: string | null }[]
  paquetes: string[]
  estilos: string[]
  modulos: Map<string, Modulo>
  pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string>; name?: string }
  /** alias de importación → carpeta relativa a la raíz */
  alias: [string, string][]
}

const EXT = ['.tsx', '.ts', '.jsx', '.js', '.mjs']
const DE_PRUEBA = /(^|\/)(__tests__|__mocks__|tests?|e2e|cypress|playwright|\.storybook|stories)\/|\.(test|spec|stories|e2e)\.|\.test-d\./
const NODO = new Set([...builtinModules, ...builtinModules.map((m) => `node:${m}`)])
/** Paquetes que solo tienen sentido en un servidor (o que Puzel reemplaza por su base). */
const DE_SERVIDOR = /^(node:.*|server-only|drizzle-orm|drizzle-zod|drizzle-kit|postgres|pg|mysql2?|better-sqlite3|sqlite3|mongodb|mongoose|@prisma\/.*|prisma|redis|ioredis|@upstash\/.*|@vercel\/(kv|postgres|blob|edge-config)|@neondatabase\/.*|@libsql\/.*|@planetscale\/.*|kysely|typeorm|sequelize|knex|stripe|resend|nodemailer|postmark|@sendgrid\/.*|better-auth|better-auth\/.*|next-auth|next-auth\/.*|@auth\/.*|@clerk\/.*|@supabase\/.*|firebase|firebase\/.*|firebase-admin|firebase-admin\/.*|bcrypt(js)?|argon2|@node-rs\/.*|jsonwebtoken|jose|iron-session|express|fastify|koa|hono|hono\/.*|@hono\/.*|openai|@ai-sdk\/(?!react).*|@anthropic-ai\/.*|aws-sdk|@aws-sdk\/.*|uploadthing\/server|inngest|@trpc\/server.*|sharp|dotenv|fs-extra)$/
const paqueteDe = (s: string) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]!)

/** De estos también hay una parte que corre en el navegador (sesión, formularios): no arrastran a quien los usa. */
const DE_AMBOS = /^(better-auth|next-auth|@auth|@clerk|@supabase|firebase|@ai-sdk|openai|hono|@hono|stripe)(\/|$)/
const esDeServidor = (s: string) => NODO.has(s) || DE_SERVIDOR.test(s) || DE_SERVIDOR.test(paqueteDe(s))

const existe = (p: string) => existsSync(p) && statSync(p).isFile()
export function archivos(dir: string, rel = '', out: string[] = []): string[] {
  if (out.length > 20_000) throw new NoPuedo('Esta app es demasiado grande para usarla como base.')
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    if (e.isSymbolicLink() || /^(node_modules|\.git|\.next|dist|build|out|coverage|vendor|\.turbo|\.vercel)$/.test(e.name)) continue
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) archivos(dir, r, out)
    else if (e.isFile()) out.push(r)
  }
  return out
}

function aliasDe(raiz: string): [string, string][] {
  for (const f of ['tsconfig.app.json', 'tsconfig.json', 'jsconfig.json']) {
    if (!existe(join(raiz, f))) continue
    try {
      // los tsconfig suelen traer comas al final: igual se leen
      const c = (JSON.parse(stripJsonComments(readFileSync(join(raiz, f), 'utf8')).replace(/,(\s*[}\]])/g, '$1')) as { compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string } }).compilerOptions
      if (!c?.paths && !c?.baseUrl) continue
      const out = Object.entries(c.paths ?? {})
        .filter(([k, v]) => v[0] && k.endsWith('/*') === v[0].endsWith('/*'))
        // «content» → «./.velite» es un nombre exacto; «@/*» es todo lo que empieza así
        .map(([k, v]): [string, string] => [k.replace(/\*$/, ''), posix.normalize(posix.join(c.baseUrl ?? '.', v[0]!.replace(/\*$/, ''))).replace(/^\.\/|^\.$/, '')])
      // con baseUrl, «components/x» es la carpeta components de ahí: cada carpeta de primer nivel es un alias
      const base = c.baseUrl ? posix.normalize(c.baseUrl).replace(/^\.\/|^\.$/, '').replace(/\/$/, '') : null
      if (base !== null && !base.startsWith('..') && existsSync(join(raiz, base))) {
        for (const e of readdirSync(join(raiz, base), { withFileTypes: true })) {
          if (!e.isDirectory() || e.isSymbolicLink() || /^(node_modules|\.|public$|dist$|build$)/.test(e.name) || out.some(([k]) => k === `${e.name}/`)) continue
          out.push([`${e.name}/`, base ? `${base}/${e.name}/` : `${e.name}/`])
        }
      }
      if (!out.some(([k]) => k === '@/')) out.push(['@/', existsSync(join(raiz, 'src')) ? 'src/' : ''])
      return out
    } catch {}
  }
  return [['@/', existsSync(join(raiz, 'src')) ? 'src/' : '']]
}

/** Dirección de un import de la propia app → archivo, o null si es un paquete. */
const apunta = (spec: string, a: string) => (a.endsWith('/') ? spec.startsWith(a) : spec === a)
function lleva(desde: string, spec: string, alias: [string, string][]): string | null {
  let base: string | null = null
  if (spec.startsWith('.')) base = posix.join(posix.dirname(desde), spec)
  else {
    // el nombre exacto gana; si no, el comienzo más largo («@repo/ui/globals.css» antes que «@repo/ui/*»)
    const a = alias.filter(([k]) => apunta(spec, k)).sort(([x], [y]) => Number(y === spec) - Number(x === spec) || y.length - x.length)[0]
    if (a) base = posix.join(a[1], spec.slice(a[0].length))
  }
  return base === null || base.startsWith('..') ? null : base
}
export function resolver(raiz: string, desde: string, spec: string, alias: [string, string][]): string | null {
  const base = lleva(desde, spec, alias)
  if (base === null) return null
  const p = base.replace(/\?.*$/, '')
  if (existe(join(raiz, p))) return p
  for (const e of EXT) if (existe(join(raiz, p + e))) return p + e
  for (const e of EXT) if (existe(join(raiz, `${p.replace(/\.m?js$/, '')}${e}`))) return `${p.replace(/\.m?js$/, '')}${e}`
  for (const e of EXT) if (existe(join(raiz, p, `index${e}`))) return posix.join(p, `index${e}`)
  return null
}

const directiva = (f: SourceFile, d: string) => {
  const T = ts()
  for (const s of f.statements) {
    if (!T.isExpressionStatement(s) || !T.isStringLiteral(s.expression)) return false
    if (s.expression.text === d) return true
  }
  return false
}

export function leerModulo(raiz: string, archivo: string, alias: [string, string][], o: { salida?: string; prisma?: Set<string>; prismaSalidas?: string[] } = {}): Modulo {
  const T = ts()
  const codigo = readFileSync(join(raiz, archivo), 'utf8')
  const m: Modulo = { archivo, codigo, propios: [], contenidos: [], perdidos: [], paquetes: [], servidor: false }
  // una hoja de estilos trae otras (@import) y letras o dibujos (url(...)): vienen con ella
  if (/\.(css|s[ac]ss|less)$/.test(archivo)) {
    const sass = /\.(s[ac]ss)$/.exec(archivo)?.[1]
    const sinComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(sass ? /^\s*\/\/.*$/gm : /$^/, '')
    // en Sass, «@use 'variables'» es _variables.scss al lado
    const parcial = (s: string) => {
      if (!sass || /\.(css|s[ac]ss)$/.test(s)) return null
      const d = posix.dirname(s)
      const n = posix.basename(s)
      for (const x of [`${d}/_${n}.${sass}`, `${s}.${sass}`, `${s}/_index.${sass}`, `${d}/_${n}.scss`, `${s}.scss`]) {
        const r = resolver(raiz, archivo, x.startsWith('.') || x.startsWith('/') ? x : `./${x}`, alias)
        if (r) return r
      }
      return null
    }
    for (const x of sinComentarios.matchAll(/@(import|reference|plugin|use|forward)\s+(?:url\()?\s*["']([^"'\n]+)["']/g)) {
      const s0 = x[2]!
      if (/^sass:/.test(s0)) continue
      // «../../node_modules/x»: es el paquete x
      const s = s0.replace(/^(?:\.{1,2}\/)+(?:[\w.-]+\/)*node_modules\//, '')
      const a = resolver(raiz, archivo, s, alias) ?? (s.startsWith('.') || s.startsWith('/') ? null : resolver(raiz, archivo, `./${s}`, alias)) ?? parcial(s.replace(/^~/, ''))
      if (a) m.propios.push({ a, nombres: [], tipo: false, texto: s })
      else if (s.startsWith('.')) m.perdidos.push(s)
      else if (!/^(https?:|\/|tailwindcss$)/.test(s) && x[1] !== 'reference') m.paquetes.push(s)
    }
    for (const x of sinComentarios.matchAll(/url\(\s*["']?(\.{1,2}\/[^"')\s?#]+)/g)) {
      const a = resolver(raiz, archivo, x[1]!, alias)
      if (a) m.propios.push({ a, nombres: [], tipo: false, texto: x[1]! })
    }
    return m
  }
  if (!/\.(tsx?|jsx?|mjs)$/.test(archivo)) return m
  const f = parse(archivo, codigo)
  const del = (porque: string) => {
    if (!m.servidor) Object.assign(m, { servidor: true, porque })
  }
  if (directiva(f, 'use server')) del('"use server"')
  const entra = (spec: string, nombres: string[], tipo: boolean): void => {
    const b0 = lleva(archivo, spec, alias)
    // el cliente que Prisma generaba dentro de la app es lo mismo que @prisma/client
    if (b0 !== null && o.prismaSalidas?.some((d) => b0 === d || b0.startsWith(`${d}/`))) {
      ;(m.prismas ??= []).push(spec)
      return entra('@prisma/client', nombres, tipo)
    }
    const a = resolver(raiz, archivo, spec, alias)
    if (a) return void m.propios.push({ a, nombres, tipo, texto: spec })
    const b = lleva(archivo, spec, alias)
    if (b !== null && o.salida && (b === o.salida || b.startsWith(`${o.salida}/`))) return void m.contenidos.push({ texto: spec, a: b })
    if (spec.startsWith('.') || (b !== null && alias.some(([k]) => apunta(spec, k)))) {
      // algo que no viene con la app y que se usa con nombres: queda un archivo con esos nombres, por llenar
      if (b !== null && !/\.(?!(tsx?|jsx?|mjs)$)\w+$/.test(b.replace(/\?.*$/, ''))) {
        const x = (m.faltan ??= []).find((z) => z.texto === spec) ?? (m.faltan.push({ texto: spec, a: b.replace(/\?.*$/, '').replace(/\.(tsx?|jsx?|mjs)$/, ''), nombres: [], tipos: [] }), m.faltan.at(-1)!)
        ;(tipo ? x.tipos : x.nombres).push(...nombres)
      }
      return void (tipo || m.perdidos.push(spec))
    }
    // «import { User } from '@prisma/client'» sin decir «type»: es el dibujo de una tabla, no la base de datos
    if (spec === '@prisma/client' && o.prisma && nombres.length && nombres.every((n) => o.prisma!.has(n))) tipo = true
    // qué nombres se usan de cada paquete: si el paquete no se puede traer, queda uno vacío con esos nombres
    const u = ((m.usos ??= {})[spec] ??= { nombres: [], tipos: [] })
    ;(tipo ? u.tipos : u.nombres).push(...nombres)
    if (tipo) return void m.paquetes.push(spec)
    m.paquetes.push(spec)
    if (esDeServidor(spec)) {
      del(spec)
      if (!DE_AMBOS.test(spec)) m.hondo = true
    }
  }
  const ver = (n: Node) => {
    if (T.isImportDeclaration(n) && T.isStringLiteral(n.moduleSpecifier)) {
      const c = n.importClause
      const todoTipo = !!c?.isTypeOnly
      const b = c?.namedBindings
      const vals: string[] = []
      const tipos: string[] = []
      if (c?.name) (todoTipo ? tipos : vals).push('default')
      if (b && T.isNamespaceImport(b)) (todoTipo ? tipos : vals).push('*')
      if (b && T.isNamedImports(b)) for (const e of b.elements) (todoTipo || e.isTypeOnly ? tipos : vals).push((e.propertyName ?? e.name).text)
      if (vals.length || !c) entra(n.moduleSpecifier.text, vals, false)
      if (tipos.length) entra(n.moduleSpecifier.text, tipos, true)
    } else if (T.isExportDeclaration(n) && n.moduleSpecifier && T.isStringLiteral(n.moduleSpecifier)) {
      const x = n.exportClause
      entra(n.moduleSpecifier.text, x && T.isNamedExports(x) ? x.elements.map((e) => (e.propertyName ?? e.name).text) : ['*'], n.isTypeOnly)
    } else if (T.isPropertyAssignment(n) && /^(src|path)$/.test(n.name.getText(f)) && T.isStringLiteral(n.initializer) && /\.(woff2?|ttf|otf)$/.test(n.initializer.text) && codigo.includes('next/font/local')) {
      const a = resolver(raiz, archivo, n.initializer.text, alias)
      if (a) m.propios.push({ a, nombres: [], tipo: false, texto: n.initializer.text })
    } else if (T.isNewExpression(n) && n.expression.getText(f) === 'URL' && n.arguments?.length === 2 && T.isStringLiteral(n.arguments[0]!) && n.arguments[0].text.startsWith('.') && n.arguments[1]!.getText(f) === 'import.meta.url') {
      // new Worker(new URL('./x.worker.js', import.meta.url)): ese archivo también es parte de la app
      const a = resolver(raiz, archivo, n.arguments[0].text, alias)
      if (a) m.propios.push({ a, nombres: [], tipo: false, texto: n.arguments[0].text })
    } else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isStringLiteral(n.arguments[0])) entra(n.arguments[0].text, ['*'], false)
    else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isTemplateExpression(n.arguments[0])) {
      // import(`../messages/${locale}.json`): todos los archivos de esa carpeta con esa terminación vienen con la app
      const t = n.arguments[0]
      const ini = t.head.text
      const fin = t.templateSpans.at(-1)!.literal.text
      const dir = /^\.{1,2}\//.test(ini) && ini.endsWith('/') && t.templateSpans.length === 1 && /^[\w.-]*$/.test(fin) ? posix.join(posix.dirname(archivo), ini) : null
      // la carpeta, ya resuelta, tiene que quedar dentro de la app y no ser un enlace; y solo archivos de verdad
      const real = dir && existsSync(join(raiz, dir)) ? realpathSync(join(raiz, dir)) : ''
      if (dir && fin && /^\.(json|ya?ml|md|mdx|txt|csv|bib)$/i.test(fin.slice(fin.lastIndexOf('.'))) && !dir.startsWith('..') && real && (real + sep).startsWith(realpathSync(raiz) + sep) && !lstatSync(join(raiz, dir)).isSymbolicLink() && statSync(real).isDirectory())
        for (const e of readdirSync(join(raiz, dir), { withFileTypes: true }).slice(0, 200)) if (e.isFile() && e.name.endsWith(fin)) m.propios.push({ a: posix.join(dir, e.name), nombres: [], tipo: false, texto: `./${posix.relative(posix.dirname(archivo), posix.join(dir, e.name))}` })
    }
    T.forEachChild(n, ver)
  }
  ver(f)
  return m
}

/** Los nombres que entrega un archivo (también los que pasa de otros con «export *»): para un hueco pedido con «*». */
function exportados(m: Modulo, leer: (f: string) => Modulo, hondo = 0): { valores: string[]; tipos: string[] } {
  const valores = new Set<string>()
  const tipos = new Set<string>()
  if (!/\.(tsx?|jsx?|mjs)$/.test(m.archivo) || hondo > 4) return { valores: [], tipos: [] }
  const T = ts()
  const f = parse(m.archivo, m.codigo)
  const exporta = (n: { modifiers?: readonly Node[] }) => !!n.modifiers?.some((x) => x.kind === T.SyntaxKind.ExportKeyword)
  for (const st of f.statements) {
    if (T.isVariableStatement(st) && exporta(st)) for (const d of st.declarationList.declarations) { if (T.isIdentifier(d.name)) valores.add(d.name.text) }
    else if ((T.isFunctionDeclaration(st) || T.isClassDeclaration(st) || T.isEnumDeclaration(st)) && exporta(st) && st.name) (st.modifiers?.some((x) => x.kind === T.SyntaxKind.DefaultKeyword) ? valores.add('default') : valores.add(st.name.text))
    else if ((T.isInterfaceDeclaration(st) || T.isTypeAliasDeclaration(st)) && exporta(st)) tipos.add(st.name.text)
    else if (T.isExportAssignment(st)) valores.add('default')
    else if (T.isExportDeclaration(st)) {
      if (st.exportClause && T.isNamedExports(st.exportClause)) for (const e of st.exportClause.elements) (st.isTypeOnly || e.isTypeOnly ? tipos : valores).add(e.name.text)
      else if (!st.exportClause && st.moduleSpecifier && T.isStringLiteral(st.moduleSpecifier)) {
        const a = m.propios.find((p) => p.texto === (st.moduleSpecifier as import('typescript').StringLiteral).text)
        if (a) {
          const x = exportados(leer(a.a), leer, hondo + 1)
          for (const v of x.valores) if (v !== 'default') valores.add(v)
          for (const t of x.tipos) tipos.add(t)
        }
      }
    }
  }
  return { valores: [...valores], tipos: [...tipos].filter((t) => !valores.has(t)) }
}

/** ¿Muestra algo o corre en el navegador? */
const dibuja = (m: Modulo) => !/\.(ts|js|mjs)$/.test(m.archivo) || /^\s*["']use client["']/m.test(m.codigo) || /\buse[A-Z]\w*\(|from ["']react["']/.test(m.codigo)
function soloReexporta(m: Modulo): boolean {
  if (!m.propios.length || !/\.(tsx?|jsx?|mjs)$/.test(m.archivo)) return false
  const T = ts()
  return parse(m.archivo, m.codigo).statements.every((s) => (T.isExportDeclaration(s) && !!s.moduleSpecifier) || (T.isExpressionStatement(s) && T.isStringLiteral(s.expression)))
}

/** `app/(tienda)/[categoria]/page.tsx` → `/:categoria` */
export function rutaDe(segmentos: string[]): string | null {
  const out: string[] = []
  for (const s of segmentos) {
    if (/^\(\.{1,3}\)/.test(s) || s.startsWith('@')) return null // intercepta o es una ranura: no es una página propia
    if (/^\(.*\)$/.test(s)) continue
    if (s.startsWith('_')) return null
    const x = /^\[\[?(\.\.\.)?([^\]]+)\]\]?$/.exec(s)
    out.push(x ? (x[1] ? '*' : `:${x[2]!.replace(/\W/g, '_')}`) : s)
  }
  return `/${out.join('/')}`
}

/** Lo que va dentro de `@ranura/`: a qué dirección responde y si se pone encima de lo que había. */
function rutaRanura(antes: string[], adentro: string[]): { ruta: string; encima: boolean } | null {
  let base = antes.filter((s) => !/^\(.*\)$|^@/.test(s))
  let encima = false
  const resto: string[] = []
  for (const s of adentro) {
    const m = /^((?:\(\.{1,3}\))+)(.*)$/.exec(s)
    if (!m) {
      resto.push(s)
      continue
    }
    encima = true
    if (m[1] === '(...)') base = []
    else base = base.slice(0, base.length - (m[1]!.match(/\(\.\.\)/g)?.length ?? 0))
    resto.push(m[2]!)
  }
  const ruta = rutaDe([...base, ...resto])
  return ruta ? { ruta, encima } : null
}
function paginasNext(raiz: string, appDir: string, todos: string[]): Pick<Lectura, 'paginas' | 'marcoRaiz' | 'noExiste' | 'ranuras' | 'idiomas'> {
  const tiene = new Set(todos)
  const arch = (dir: string, n: string) => EXT.map((e) => posix.join(dir, n + e)).find((f) => tiene.has(f))
  const paginas: Pagina[] = []
  for (const f of todos) {
    const m = new RegExp(`^${appDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(?:(.*)/)?page\\.(tsx|jsx|ts|js)$`).exec(f)
    if (!m) continue
    const segs = m[1]?.split('/') ?? []
    const ruta = rutaDe(segs)
    if (!ruta) continue
    const marcos: string[] = []
    let cargando: string | undefined
    let error: string | undefined
    for (let i = 0; i <= segs.length; i++) {
      const d = posix.join(appDir, ...segs.slice(0, i))
      const l = arch(d, 'layout')
      if (l && i > 0) marcos.push(l)
      cargando = arch(d, 'loading') ?? cargando
      error = arch(d, 'error') ?? error
    }
    paginas.push({ ruta, archivo: f, marcos, ...(cargando ? { cargando } : {}), ...(error ? { error } : {}) })
  }
  const ranuras = new Map<string, Ranura>()
  for (const f of todos) {
    const m = new RegExp(`^${appDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(?:(.*)/)?@(\\w+)/(?:(.*)/)?(page|default)\\.(tsx|jsx|ts|js)$`).exec(f)
    if (!m || m[2] === 'children') continue
    const antes = m[1]?.split('/') ?? []
    const marco = arch(posix.join(appDir, ...antes), 'layout')
    if (!marco) continue
    const k = `${marco}@${m[2]}`
    const r = ranuras.get(k) ?? { marco, nombre: m[2]!, paginas: [] }
    ranuras.set(k, r)
    if (m[4] === 'default') {
      if (!m[3]) r.defecto = f
      continue
    }
    const x = rutaRanura(antes, m[3]?.split('/') ?? [])
    if (x) r.paginas.push({ ...x, archivo: f })
  }
  // todas las páginas dentro de [locale]: la dirección sin idioma es la del idioma principal
  const param = /^\/:(locale|lang|lng|language|idioma)(\/|$)/.exec(paginas[0]?.ruta ?? '')?.[1]
  let idiomas: Lectura['idiomas']
  if (param && paginas.every((p) => p.ruta === `/:${param}` || p.ruta.startsWith(`/:${param}/`))) {
    const t = todos.filter((f) => /(^|\/)(middleware|proxy|routing|i18n|i18n-config|config|settings|request|site)[\w.-]*\.[tj]s$/.test(f)).map((f) => readFileSync(join(raiz, f), 'utf8')).join('\n')
    const lista = [...new Set(/\b(?:locales|languages|supportedLngs)\b[^=:\n]*[:=]\s*\[([^\]]*)\]/.exec(t)?.[1]?.match(/[a-z]{2}(?:-[A-Z]{2})?/g) ?? [])]
    const defecto = /\b(?:defaultLocale|defaultLanguage|fallbackLng)\b[^=:\n]*[:=]\s*["']([a-zA-Z-]+)["']/.exec(t)?.[1] ?? lista[0] ?? 'en'
    idiomas = { param, lista: lista.includes(defecto) ? lista : [defecto, ...lista], defecto }
    const sin = (r: string) => r.replace(`/:${param}`, '') || '/'
    for (const p of paginas) p.ruta = sin(p.ruta)
    for (const r of ranuras.values()) for (const p of r.paginas) p.ruta = sin(p.ruta)
  }
  // un layout dentro de [locale] puede ser el que dibuja todo: igual va como marco de cada página
  return { ranuras: [...ranuras.values()], ...(idiomas ? { idiomas } : {}), paginas: paginas.sort((a, b) => a.ruta.localeCompare(b.ruta)), ...(arch(appDir, 'layout') ? { marcoRaiz: arch(appDir, 'layout')! } : {}), ...((arch(appDir, 'not-found') ?? (idiomas && arch(posix.join(appDir, `[${param}]`), 'not-found'))) ? { noExiste: (arch(appDir, 'not-found') ?? arch(posix.join(appDir, `[${param}]`), 'not-found'))! } : {}) }
}

/** Next con carpeta pages: cada archivo es una dirección; _app es el marco de todas. */
function paginasPages(pagesDir: string, todos: string[]): Pick<Lectura, 'paginas' | 'marcoRaiz' | 'noExiste' | 'ranuras'> {
  const paginas: Pagina[] = []
  const tiene = new Set(todos)
  const arch = (n: string) => EXT.map((e) => `${pagesDir}/${n}${e}`).find((f) => tiene.has(f))
  for (const f of todos) {
    const m = new RegExp(`^${pagesDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(.+)\\.(tsx|jsx|ts|js)$`).exec(f)
    if (!m || DE_PRUEBA.test(f) || /^api\//.test(m[1]!) || /(^|\/)(_app|_document|_error|_middleware|404|500)$/.test(m[1]!)) continue
    const segs = m[1]!.split('/')
    if (segs.at(-1) === 'index') segs.pop()
    const ruta = rutaDe(segs)
    if (ruta && !paginas.some((p) => p.ruta === ruta)) paginas.push({ ruta, archivo: f, marcos: [] })
  }
  const app = arch('_app')
  const no = arch('404')
  return { paginas: paginas.sort((a, b) => a.ruta.localeCompare(b.ruta)), ranuras: [], ...(app ? { marcoRaiz: app } : {}), ...(no ? { noExiste: no } : {}) }
}

/** `fetch('/api/x', { method: 'POST' })` (o axios, o useSWR): direcciones propias que usan las páginas. */
function llamadasDe(mods: Modulo[], tiene: Set<string>, appDir: string): Lectura['llamadas'] {
  const T = ts()
  const out = new Map<string, Set<string>>()
  const texto = (n: Node): string | null => {
    if (T.isStringLiteral(n) || T.isNoSubstitutionTemplateLiteral(n)) return n.text
    if (T.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => `:x${s.literal.text}`).join('')
    return null
  }
  for (const m of mods) {
    if (!m.codigo.includes('/api/')) continue
    const ver = (n: Node) => {
      const t = texto(n)
      if (t && /^\/api\/[\w:/.-]*/.test(t)) {
        const ruta = t.replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/:x(?=[^/])|(?<=[^/]):x/g, '')
        const metodos = out.get(ruta) ?? new Set<string>()
        const p = n.parent
        let metodo = 'GET'
        if (T.isCallExpression(p)) {
          const nombre = p.expression.getText().split('.').pop()!
          if (/^(post|put|patch|delete)$/.test(nombre)) metodo = nombre.toUpperCase()
          const x = p.arguments.map((a) => /method:\s*['"`](\w+)/.exec(a.getText())?.[1]).find(Boolean)
          if (x) metodo = x.toUpperCase()
        }
        metodos.add(metodo)
        out.set(ruta, metodos)
      }
      T.forEachChild(n, ver)
    }
    ver(parse(m.archivo, m.codigo))
  }
  const rutas = [...tiene].map((f) => [f, (new RegExp(`^${appDir}/(api/.*)/route\\.[tj]sx?$`).exec(f) ?? new RegExp(`^${appDir}/(api/.*?)(?:/index)?\\.[tj]sx?$`).exec(f))?.[1]] as const).filter((x): x is readonly [string, string] => !!x[1])
  return [...out].map(([ruta, ms]) => {
    const b = ruta.split('/')
    const r = rutas
      .map(([f, p]) => [f, (rutaDe(p.split('/')) ?? '').split('/')] as const)
      .filter(([, a]) => (a.at(-1) === '*' ? b.length >= a.length : a.length === b.length) && a.every((s, i) => s === b[i] || s.startsWith(':') || s === '*'))
      // la más exacta primero: /email-form antes que /[...all]
      .sort(([, x], [, y]) => x.filter((s) => /^[:*]/.test(s)).length - y.filter((s) => /^[:*]/.test(s)).length)[0]
    return { ruta, metodos: [...ms].sort(), archivo: r?.[0] ?? null }
  }).sort((a, b) => a.ruta.localeCompare(b.ruta))
}

/** Una carpeta propia para textos: ni la de los paquetes, ni la del servidor, ni una escondida. */
const carpetaDeTextos = (x: string) => /^[\w-]+(\/[\w-]+)*$/.test(x) && !/^(node_modules|servidor|scripts|dist|datos)(\/|$)|^(src|public)$|^src\/(base|puente)(\/|$)/.test(x)
const DE_TEXTOS = new Set(['velite', 'remark-gfm', 'remark-math', 'remark-breaks', 'remark-emoji', 'remark-directive', 'remark-smartypants', 'remark-frontmatter', 'remark-code-titles', 'remark-toc', 'remark-slug', 'rehype-slug', 'rehype-autolink-headings', 'rehype-pretty-code', 'rehype-highlight', 'rehype-katex', 'rehype-prism-plus', 'rehype-external-links', 'rehype-code-titles', 'rehype-sanitize', 'rehype-stringify', 'rehype-mathjax', 'github-slugger', 'reading-time', 'shiki', '@shikijs/rehype', '@shikijs/transformers', 'unist-util-visit', 'mdast-util-toc', 'mdast-util-to-string', 'hast-util-to-string'])
/** Nombres que nadie puede usar ni declarar: con ellos se llega al sistema o se disfraza lo que sí está permitido. */
const VEDADOS = /^(constructor|prototype|__\w+__|call|apply|bind|caller|callee|arguments|process|require|module|exports|global|globalThis|window|self|eval|Function|fetch|Buffer|Deno|Bun|Reflect|Proxy|Symbol|import|WebAssembly|Worker|setTimeout|setInterval|setImmediate|queueMicrotask|getBuiltinModule|prepare|complete|then)$/
const INOFENSIVOS = new Set(['undefined', 'String', 'Number', 'Boolean', 'Date', 'Math', 'JSON', 'Array', 'Set', 'Map', 'parseInt', 'parseFloat', 'NaN', 'Infinity', 'encodeURIComponent'])
/**
 * La configuración de velite, si es solo eso: nombra paquetes de textos, campos y transformaciones hechas con lo que ella
 * misma declara. Cualquier otra cosa (leer el sistema, traer archivos de al lado, partes que se calculan) la descarta.
 */
function leerVelite(archivo: string, codigo: string): { salida: string; raiz: string } | null {
  const T = ts()
  const f = parse(archivo, codigo)
  if ((f as unknown as { parseDiagnostics?: unknown[] }).parseDiagnostics?.length) return null
  const propios = new Set<string>()
  let bien = true
  const no = () => void (bien = false)
  const nombra = (n: Node) => {
    if ((T.isVariableDeclaration(n) || T.isParameter(n) || T.isBindingElement(n)) && T.isIdentifier(n.name)) propios.add(n.name.text)
    if ((T.isImportClause(n) || T.isFunctionDeclaration(n) || T.isFunctionExpression(n)) && n.name) propios.add(n.name.text)
    if (T.isImportSpecifier(n) || T.isNamespaceImport(n)) propios.add(n.name.text)
    T.forEachChild(n, nombra)
  }
  nombra(f)
  // ninguno de los suyos puede llamarse como algo del lenguaje o del sistema
  if ([...propios].some((x) => VEDADOS.test(x) || INOFENSIVOS.has(x) || x === 'Object' || x in globalThis)) return null
  const K = T.SyntaxKind
  // solo estas formas de escribir: lo que no está aquí, no pasa
  const VALE = new Set([K.SourceFile, K.EndOfFileToken, K.ImportDeclaration, K.ImportClause, K.NamedImports, K.ImportSpecifier, K.NamespaceImport, K.StringLiteral, K.NumericLiteral, K.NoSubstitutionTemplateLiteral, K.TemplateExpression, K.TemplateHead, K.TemplateSpan, K.TemplateMiddle, K.TemplateTail, K.RegularExpressionLiteral, K.TrueKeyword, K.FalseKeyword, K.NullKeyword, K.Identifier, K.VariableStatement, K.VariableDeclarationList, K.VariableDeclaration, K.ExportKeyword, K.DefaultKeyword, K.ExportAssignment, K.CallExpression, K.PropertyAccessExpression, K.ObjectLiteralExpression, K.PropertyAssignment, K.ShorthandPropertyAssignment, K.SpreadAssignment, K.SpreadElement, K.ArrayLiteralExpression, K.ArrowFunction, K.EqualsGreaterThanToken, K.Parameter, K.ObjectBindingPattern, K.ArrayBindingPattern, K.BindingElement, K.DotDotDotToken, K.Block, K.ReturnStatement, K.ConditionalExpression, K.QuestionToken, K.ColonToken, K.BinaryExpression, K.PlusToken, K.MinusToken, K.AsteriskToken, K.SlashToken, K.AmpersandAmpersandToken, K.BarBarToken, K.QuestionQuestionToken, K.EqualsEqualsEqualsToken, K.ExclamationEqualsEqualsToken, K.LessThanToken, K.GreaterThanToken, K.PrefixUnaryExpression, K.ParenthesizedExpression, K.QuestionDotToken, K.NewExpression, K.IfStatement, K.AsExpression, K.TypeReference, K.StringKeyword, K.NumberKeyword, K.AnyKeyword, K.BooleanKeyword, K.ArrayType])
  const nombre = (n: Node | undefined): string | null => (n && (T.isIdentifier(n) || T.isStringLiteral(n)) ? n.text : null)
  // notas/**/*.mdx o **/*.{md,mdx}: carpetas con nombre, asteriscos y la terminación. Nada que se pueda leer de dos formas
  // un solo texto: una lista se podría cambiar después de mirarla
  const patron = (v: Node) => T.isStringLiteral(v) && /^(([\w-]+|\*\*?)\/)*(\*|[\w-]+)(\.(\w+|\{\w+(,\w+)*\}))$/.test(v.text)
  const ver = (n: Node) => {
    if (!VALE.has(n.kind)) return no()
    if (T.isIdentifier(n) && VEDADOS.test(n.text)) return no()
    if (T.isImportDeclaration(n)) return (!T.isStringLiteral(n.moduleSpecifier) || !DE_TEXTOS.has(n.moduleSpecifier.text)) && no()
    if (T.isPropertyAccessExpression(n)) {
      if (VEDADOS.test(n.name.text) || n.name.text === 'pattern') return no()
      // de Object, solo lo que mira
      if (T.isIdentifier(n.expression) && n.expression.text === 'Object' && /^(keys|values|entries|fromEntries)$/.test(n.name.text)) return
      return ver(n.expression)
    }
    if (T.isPropertyAssignment(n)) {
      const k = nombre(n.name)
      if (k === null || VEDADOS.test(k)) return no()
      if (k === 'pattern' && !patron(n.initializer)) return no()
      return ver(n.initializer)
    }
    // «{ a: b }» al recibir: «a» es el nombre de un campo, y se mira igual que al pedirlo con un punto
    if (T.isBindingElement(n)) {
      if (!T.isIdentifier(n.name)) return no()
      const k = n.propertyName ? nombre(n.propertyName) : n.name.text
      if (k === null || VEDADOS.test(k)) return no()
      if (n.initializer) ver(n.initializer)
      return
    }
    // las carpetas y los archivos que mira van escritos con su valor, nunca tomados de otra parte
    if (T.isShorthandPropertyAssignment(n) && /^(root|output|data|assets|base|clean|pattern|collections|schema)$/.test(n.name.text) && n.name.text !== 'schema') return no()
    if (T.isNewExpression(n) && !(T.isIdentifier(n.expression) && /^(Date|Set|Map|GithubSlugger)$/.test(n.expression.text))) return no()
    if (T.isTypeReferenceNode(n)) return
    if (T.isIdentifier(n) && !propios.has(n.text) && !INOFENSIVOS.has(n.text)) return no()
    T.forEachChild(n, ver)
  }
  ver(f)
  if (!bien) return null
  // la configuración es lo único que se entrega: un objeto, solo o dentro del defineConfig de velite
  const salen = f.statements.filter((x) => T.isExportAssignment(x))
  if (salen.length !== 1 || f.statements.some((x) => T.isVariableStatement(x) && x.modifiers?.length)) return null
  const deVelite = (que: string) => f.statements.some((x) => T.isImportDeclaration(x) && T.isStringLiteral(x.moduleSpecifier) && x.moduleSpecifier.text === 'velite' && !!x.importClause?.namedBindings && T.isNamedImports(x.importClause.namedBindings) && x.importClause.namedBindings.elements.some((e) => e.name.text === que && !e.propertyName))
  let uno = (salen[0] as import('typescript').ExportAssignment).expression
  if (T.isCallExpression(uno)) {
    if (!deVelite('defineConfig') || !T.isIdentifier(uno.expression) || uno.expression.text !== 'defineConfig' || uno.arguments.length !== 1) return null
    uno = uno.arguments[0]!
  }
  if (!T.isObjectLiteralExpression(uno)) return null
  const campo = (o: import('typescript').ObjectLiteralExpression, k: string): { hay: boolean; v?: import('typescript').Expression } => {
    const ps = o.properties.filter((p) => p.name && (T.isIdentifier(p.name) || T.isStringLiteral(p.name)) && p.name.text === k)
    if (!ps.length) return { hay: false }
    return ps.length === 1 && T.isPropertyAssignment(ps[0]!) ? { hay: true, v: ps[0]!.initializer } : { hay: true }
  }
  const carpeta = (o: import('typescript').ObjectLiteralExpression, k: string, normal: string): string | null => {
    const c = campo(o, k)
    if (!c.hay) return normal
    return c.v && T.isStringLiteral(c.v) ? c.v.text.replace(/^\.\//, '').replace(/\/$/, '') : null
  }
  if (uno.properties.some((p) => T.isSpreadAssignment(p))) return null
  const sal = campo(uno, 'output')
  if (sal.hay && (!sal.v || !T.isObjectLiteralExpression(sal.v) || sal.v.properties.some((p) => T.isSpreadAssignment(p)))) return null
  const o = sal.v as import('typescript').ObjectLiteralExpression | undefined
  const raiz = carpeta(uno, 'root', 'content')
  const salida = o ? carpeta(o, 'data', '.velite') : '.velite'
  const fotos = o ? carpeta(o, 'assets', 'public/static') : 'public/static'
  if (!raiz || !salida || !fotos || !carpetaDeTextos(raiz) || !/^\.velite(\/[\w-]+)*$/.test(salida) || !/^public(\/[\w-]+)+$/.test(fotos)) return null
  // qué archivos mira: escritos tal cual y dentro de su carpeta
  const cs = campo(uno, 'collections')
  if (!cs.v || !T.isObjectLiteralExpression(cs.v)) return null
  // cada colección, escrita ahí o en su propia constante (defineCollection)
  const colecciones = cs.v.properties.map((p) => {
    let x: Node | undefined = T.isPropertyAssignment(p) ? p.initializer : T.isShorthandPropertyAssignment(p) ? p.name : undefined
    if (x && T.isIdentifier(x)) {
      const k = x.text
      const de = f.statements.flatMap((z) => (T.isVariableStatement(z) && z.declarationList.flags & T.NodeFlags.Const ? [...z.declarationList.declarations] : [])).filter((z) => T.isIdentifier(z.name) && z.name.text === k)
      x = de.length === 1 ? de[0]!.initializer : undefined
    }
    if (x && T.isCallExpression(x) && T.isIdentifier(x.expression) && x.expression.text === 'defineCollection' && deVelite('defineCollection') && x.arguments.length === 1) x = x.arguments[0]
    return x && T.isObjectLiteralExpression(x) && !x.properties.some((z) => T.isSpreadAssignment(z)) ? x : null
  })
  const patrones = colecciones.length > 0 && colecciones.every((c) => {
    const v = c && campo(c, 'pattern').v
    return !!v && patron(v)
  })
  return patrones ? { raiz, salida } : null
}
export function leerApp(raiz: string): Lectura {
  const pj = join(raiz, 'package.json')
  if (!existe(pj)) throw new NoPuedo('Todavía no puedo usar esta como base: no es una app web hecha con React.')
  const pkg = JSON.parse(readFileSync(pj, 'utf8')) as Lectura['pkg']
  const deps = { ...pkg.devDependencies, ...pkg.dependencies }
  if (!deps.react) throw new NoPuedo('Todavía no puedo usar esta como base: no está hecha con React.')
  if (deps['react-native'] || deps.expo) throw new NoPuedo('Todavía no puedo usar una app de celular como base.')
  if (deps.vue || deps.svelte || deps['solid-js'] || deps.preact || deps['@angular/core']) throw new NoPuedo('Todavía no puedo usar esta como base: no está hecha con React.')
  const todos = archivos(raiz)
  const alias = aliasDe(raiz)
  // los alias que una app de Vite declara solo en su vite.config («'@': path.resolve(__dirname, './src')»)
  const vc = ['vite.config.ts', 'vite.config.js', 'vite.config.mts', 'vite.config.mjs'].find((f) => existe(join(raiz, f)))
  if (vc) for (const x of readFileSync(join(raiz, vc), 'utf8').matchAll(/["']?([@~#$]?[\w/@~#-]*)["']?\s*:\s*(?:path\.)?(?:resolve|join)\(\s*__dirname\s*,\s*["']\.?\/?([\w./-]*?)\/?["']\s*\)|["']?([@~#$]?[\w/@~#-]*)["']?\s*:\s*fileURLToPath\(\s*new URL\(\s*["']\.?\/?([\w./-]*?)\/?["']\s*,\s*import\.meta\.url/g)) {
    const k = x[1] ?? x[3]
    const d = (x[2] ?? x[4] ?? '').replace(/^\.$/, '')
    if (!k || d.startsWith('..') || alias.some(([a]) => a === `${k}/` || a === k)) continue
    alias.push([`${k}/`, d ? `${d}/` : ''], [k, d])
  }
  const appDir = ['src/app', 'app'].find((d) => todos.some((f) => new RegExp(`^${d}/(.*/)?page\\.[tj]sx?$`).test(f)))
  const pagesDir = appDir ? undefined : ['src/pages', 'pages'].find((d) => todos.some((f) => new RegExp(`^${d}/(?!api/|_)[^]*\\.[tj]sx?$`).test(f)))
  const dirPaginas = appDir ?? pagesDir
  const fuente = todos.some((f) => f.startsWith('src/')) && (!dirPaginas || dirPaginas.startsWith('src/')) ? 'src' : ''
  let l: Omit<Lectura, 'conservar' | 'frontera' | 'llamadas' | 'paquetes' | 'estilos' | 'modulos' | 'faltan'>
  const partida: string[] = []
  const config = ['velite.config.ts', 'velite.config.js', 'velite.config.mjs'].find((f) => existe(join(raiz, f)))
  const tc = config && deps.velite ? readFileSync(join(raiz, config), 'utf8') : ''
  // se copia y corre (encerrada) cada vez que se arma la app: por eso solo se acepta si es nada más que una configuración
  const v = tc ? leerVelite(config!, tc) : null
  if (tc && !v) throw new NoPuedo('Todavía no puedo usar esta como base: guarda sus textos de una forma que no conozco.')
  const contenido = v ? { config: config!, ...v } : undefined
  const esquema = todos.filter((f) => /(^|\/)prisma\/.*\.prisma$|^schema\.prisma$/.test(f))
  const prisma = esquema.length ? esquema.map((f) => readFileSync(join(raiz, f), 'utf8')).join('\n') : undefined
  const dePrisma = prisma ? new Set([...prisma.matchAll(/^\s*(?:model|enum|type)\s+(\w+)\s*\{/gm)].map((m) => m[1]!)) : undefined
  // generator client { output = "../src/generated/prisma" }: dónde dejaba Prisma su cliente
  const prismaSalidas = esquema.flatMap((f) => [...readFileSync(join(raiz, f), 'utf8').matchAll(/^\s*output\s*=\s*["']([^"']+)["']/gm)].map((x) => posix.normalize(posix.join(posix.dirname(f), x[1]!)).replace(/\/$/, ''))).filter((x) => !x.startsWith('..') && !x.startsWith('/'))
  if (deps.next && appDir) {
    const n = paginasNext(raiz, appDir, todos)
    l = { tipo: 'next-app', raiz, fuente, pkg, alias, ...n, ...(contenido ? { contenido } : {}), ...(prisma ? { prisma } : {}) }
    partida.push(...n.paginas.flatMap((p) => [p.archivo, ...p.marcos, p.cargando, p.error]).filter((x): x is string => !!x), ...n.ranuras.flatMap((r) => [...(r.defecto ? [r.defecto] : []), ...r.paginas.map((p) => p.archivo)]), ...[n.marcoRaiz, n.noExiste].filter((x): x is string => !!x))
  } else if (deps.next && pagesDir) {
    const n = paginasPages(pagesDir, todos)
    l = { tipo: 'next-pages', raiz, fuente, pkg, alias, ...n, ...(contenido ? { contenido } : {}), ...(prisma ? { prisma } : {}) }
    partida.push(...n.paginas.map((p) => p.archivo), ...[n.marcoRaiz, n.noExiste].filter((x): x is string => !!x))
  } else if (deps.next) throw new NoPuedo('Todavía no puedo usar esta como base: no encontré sus páginas.')
  else if (deps.vite) {
    const html = existe(join(raiz, 'index.html')) ? readFileSync(join(raiz, 'index.html'), 'utf8') : ''
    // el primero que está en la app (antes puede venir uno de otro sitio, https://…)
    const entrada = [...html.matchAll(/<script[^>]+src=["'](?:\.?\/)?([^"':]+\.[tj]sx?)["']/g)].map((x) => x[1]!).find((x) => !x.includes('..') && existe(join(raiz, x)))
    if (!entrada || !existe(join(raiz, entrada))) throw new NoPuedo('Todavía no puedo usar esta como base: no encontré dónde parte.')
    l = { tipo: 'vite', raiz, fuente, pkg, alias, entrada, paginas: [], ranuras: [] }
    partida.push(entrada)
  } else throw new NoPuedo('Todavía no puedo usar esta como base: solo conozco las hechas con Next.js o Vite.')
  if (!partida.length) throw new NoPuedo('No encontré páginas en esta app.')
  // next-intl: los textos de cada idioma los arma su configuración (i18n/request), que Next carga solo; aquí viene con la app
  if (deps['next-intl']) {
    const cfg = todos.find((f) => /^(src\/)?i18n(\/request)?\.[tj]sx?$/.test(f) && /getRequestConfig/.test(readFileSync(join(raiz, f), 'utf8')))
    if (cfg) partida.push(cfg)
  }

  const modulos = new Map<string, Modulo>()
  const leer = (f: string): Modulo => {
    let m = modulos.get(f)
    if (m) return m
    modulos.set(f, (m = leerModulo(raiz, f, alias, { ...(contenido ? { salida: contenido.salida } : {}), ...(dePrisma ? { prisma: dePrisma } : {}), ...(prismaSalidas.length ? { prismaSalidas } : {}) })))
    // un índice que solo reexporta cosas del servidor es la frontera: se escribe uno, no los diez de atrás
    if (!m.servidor && soloReexporta(m) && m.propios.some((i) => leer(i.a).servidor)) Object.assign(m, { servidor: true, porque: 'reexporta lo del servidor' })
    // un archivo sin nada que mostrar que habla directo con la base de datos es parte del servidor, no de la página
    if (!m.servidor && !dibuja(m)) {
      const a = m.propios.find((i) => !i.tipo && leer(i.a).hondo)
      if (a) Object.assign(m, { servidor: true, hondo: true, porque: `usa ${a.a}` })
    }
    return m
  }
  // se conserva lo que alcanzan las páginas, hasta toparse con el servidor
  const conservar = new Set<string>()
  const borde = new Map<string, { nombres: Set<string>; tipos: Set<string>; usan: Set<string> }>()
  const pila = [...partida]
  while (pila.length) {
    const f = pila.pop()!
    if (conservar.has(f) || DE_PRUEBA.test(f)) continue
    const m = leer(f)
    conservar.add(f)
    for (const i of m.propios) {
      const d = leer(i.a)
      if (d.servidor) {
        const b = borde.get(i.a) ?? { nombres: new Set(), tipos: new Set(), usan: new Set() }
        for (const n of i.nombres) (i.tipo ? b.tipos : b.nombres).add(n)
        b.usan.add(f)
        borde.set(i.a, b)
      } else pila.push(i.a)
    }
  }
  // una página que es del servidor por dentro igual se conserva: lo suyo se conecta, no se bota
  for (const f of partida) borde.delete(f)
  const mods = [...conservar].map((f) => modulos.get(f)!)
  if (l.tipo === 'vite') l.paginas = rutasDeReactRouter(mods)
  const faltan = new Map<string, { a: string; nombres: Set<string>; tipos: Set<string>; usan: Set<string> }>()
  for (const m of mods) for (const x of m.faltan ?? []) {
    const y = faltan.get(x.a) ?? { a: x.a, nombres: new Set(), tipos: new Set(), usan: new Set() }
    for (const n of x.nombres) y.nombres.add(n)
    for (const n of x.tipos) y.tipos.add(n)
    y.usan.add(m.archivo)
    faltan.set(x.a, y)
  }
  const paquetes = [...new Set(mods.flatMap((m) => m.paquetes).filter((s) => !esDeServidor(s) && !/^(next|react|react-dom)(\/|$)/.test(s)))].sort()
  return {
    ...l,
    conservar: [...conservar].sort(),
    faltan: [...faltan.values()].map((x) => ({ a: x.a, nombres: [...x.nombres].sort(), tipos: [...x.tipos].filter((t) => !x.nombres.has(t)).sort(), usan: [...x.usan].sort() })),
    frontera: [...borde].map(([archivo, b]) => {
      // pedido entero («export * from» o «import * as»): se le ponen todos los nombres que entregaba
      if (b.nombres.has('*')) {
        const x = exportados(modulos.get(archivo)!, leer)
        for (const v of x.valores) b.nombres.add(v)
        for (const t of x.tipos) b.tipos.add(t)
      }
      return [archivo, b] as const
    }).map(([archivo, b]) => ({ archivo, nombres: [...b.nombres].sort(), tipos: [...b.tipos].filter((t) => !b.nombres.has(t)).sort(), usan: [...b.usan].sort() })).sort((a, b) => b.usan.length - a.usan.length),
    llamadas: llamadasDe(mods, new Set(todos), dirPaginas ?? 'app'),
    paquetes,
    estilos: [...conservar].filter((f) => /\.(css|scss|sass|less)$/.test(f)),
    modulos,
  }
}

/** <Route path="…"> y { path: '…' } de react-router o TanStack Router. */
function rutasDeReactRouter(mods: Modulo[]): Pagina[] {
  const out = new Map<string, Pagina>()
  for (const m of mods) {
    if (!/react-router|tanstack\/react-router|wouter/.test(m.paquetes.join(' '))) continue
    for (const x of m.codigo.matchAll(/(?:<Route\b[^>]*?\bpath=|\bpath:\s*)\{?["'`]([^"'`]*)["'`]/g)) {
      const r = `/${x[1]!.replace(/^\/+/, '')}`.replace(/\$(\w+)/g, ':$1')
      if (!out.has(r)) out.set(r, { ruta: r, archivo: m.archivo, marcos: [] })
    }
  }
  if (!out.size) out.set('/', { ruta: '/', archivo: '', marcos: [] })
  return [...out.values()]
}
export const nombrePaquete = paqueteDe
export const paqueteDeServidor = (s: string) => esDeServidor(s)
export const relativo = (a: string, b: string) => relative(dirname(a), b)
