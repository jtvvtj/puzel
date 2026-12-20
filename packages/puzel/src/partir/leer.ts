/**
 * Lee una app ajena (sin ejecutarla) y separa lo que se ve de lo que toca el servidor:
 * - páginas (Next.js con `app/`, o una app de Vite con React),
 * - módulos que se conservan tal cual,
 * - «frontera»: módulos del servidor que las páginas importan directo. Son los únicos que hay que volver a escribir.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { dirname, join, posix, relative } from 'node:path'
import type { Node, SourceFile } from 'typescript'
import { parse, ts } from '../ast'
import { stripJsonComments } from '../scan'

export class NoPuedo extends Error {}

export interface Modulo {
  archivo: string
  codigo: string
  /** lo que importa de la propia app: ruta resuelta → nombres (`*` si es todo) */
  propios: { a: string; nombres: string[]; tipo: boolean; texto: string }[]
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
export interface Lectura {
  tipo: 'next-app' | 'vite'
  raiz: string
  /** carpeta del código, relativa a la raíz ('' o 'src') */
  fuente: string
  paginas: Pagina[]
  marcoRaiz?: string
  noExiste?: string
  entrada?: string
  /** todo lo que alcanzan las páginas y se conserva */
  conservar: string[]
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
      const c = (JSON.parse(stripJsonComments(readFileSync(join(raiz, f), 'utf8'))) as { compilerOptions?: { paths?: Record<string, string[]>; baseUrl?: string } }).compilerOptions
      if (!c?.paths) continue
      return Object.entries(c.paths)
        .filter(([k, v]) => k.endsWith('/*') && v[0]?.endsWith('/*'))
        .map(([k, v]): [string, string] => [k.slice(0, -1), posix.normalize(posix.join(c.baseUrl ?? '.', v[0]!.slice(0, -1))).replace(/^\.\/|^\.$/, '')])
    } catch {}
  }
  return [['@/', existsSync(join(raiz, 'src')) ? 'src/' : '']]
}

/** Dirección de un import de la propia app → archivo, o null si es un paquete. */
export function resolver(raiz: string, desde: string, spec: string, alias: [string, string][]): string | null {
  let base: string | null = null
  if (spec.startsWith('.')) base = posix.join(posix.dirname(desde), spec)
  else for (const [a, d] of alias) if (spec.startsWith(a)) base = posix.join(d, spec.slice(a.length))
  if (base === null || base.startsWith('..')) return null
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

export function leerModulo(raiz: string, archivo: string, alias: [string, string][]): Modulo {
  const T = ts()
  const codigo = readFileSync(join(raiz, archivo), 'utf8')
  const m: Modulo = { archivo, codigo, propios: [], paquetes: [], servidor: false }
  if (!/\.(tsx?|jsx?|mjs)$/.test(archivo)) return m
  const f = parse(archivo, codigo)
  const del = (porque: string) => {
    if (!m.servidor) Object.assign(m, { servidor: true, porque })
  }
  if (directiva(f, 'use server')) del('"use server"')
  const entra = (spec: string, nombres: string[], tipo: boolean) => {
    const a = resolver(raiz, archivo, spec, alias)
    if (a) return void m.propios.push({ a, nombres, tipo, texto: spec })
    if (spec.startsWith('.') || alias.some(([k]) => spec.startsWith(k))) return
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
    } else if (T.isCallExpression(n) && n.expression.kind === T.SyntaxKind.ImportKeyword && n.arguments[0] && T.isStringLiteral(n.arguments[0])) entra(n.arguments[0].text, ['*'], false)
    T.forEachChild(n, ver)
  }
  ver(f)
  return m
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

function paginasNext(raiz: string, appDir: string, todos: string[]): Pick<Lectura, 'paginas' | 'marcoRaiz' | 'noExiste'> {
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
  return { paginas: paginas.sort((a, b) => a.ruta.localeCompare(b.ruta)), ...(arch(appDir, 'layout') ? { marcoRaiz: arch(appDir, 'layout')! } : {}), ...(arch(appDir, 'not-found') ? { noExiste: arch(appDir, 'not-found')! } : {}) }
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
  const rutas = [...tiene].map((f) => [f, new RegExp(`^${appDir}/(api/.*)/route\\.[tj]sx?$`).exec(f)?.[1]] as const).filter((x): x is readonly [string, string] => !!x[1])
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

export function leerApp(raiz: string): Lectura {
  const pj = join(raiz, 'package.json')
  if (!existe(pj)) throw new NoPuedo('Todavía no puedo usar esta como base: no es una app web hecha con React.')
  const pkg = JSON.parse(readFileSync(pj, 'utf8')) as Lectura['pkg']
  const deps = { ...pkg.devDependencies, ...pkg.dependencies }
  if (!deps.react) throw new NoPuedo('Todavía no puedo usar esta como base: no está hecha con React.')
  if (deps['react-native'] || deps.expo) throw new NoPuedo('Todavía no puedo usar una app de celular como base.')
  const todos = archivos(raiz)
  const alias = aliasDe(raiz)
  const appDir = ['src/app', 'app'].find((d) => todos.some((f) => new RegExp(`^${d}/(.*/)?page\\.[tj]sx?$`).test(f)))
  const fuente = todos.some((f) => f.startsWith('src/')) && (!appDir || appDir.startsWith('src/')) ? 'src' : ''
  let l: Omit<Lectura, 'conservar' | 'frontera' | 'llamadas' | 'paquetes' | 'estilos' | 'modulos'>
  const partida: string[] = []
  if (deps.next && appDir) {
    const n = paginasNext(raiz, appDir, todos)
    l = { tipo: 'next-app', raiz, fuente, pkg, alias, ...n }
    partida.push(...n.paginas.flatMap((p) => [p.archivo, ...p.marcos, p.cargando, p.error]).filter((x): x is string => !!x), ...[n.marcoRaiz, n.noExiste].filter((x): x is string => !!x))
  } else if (deps.next) throw new NoPuedo('Todavía no puedo usar esta como base: usa una forma antigua de Next.js (carpeta pages).')
  else if (deps.vite) {
    const html = existe(join(raiz, 'index.html')) ? readFileSync(join(raiz, 'index.html'), 'utf8') : ''
    const entrada = /<script[^>]+src=["']\/?([^"']+\.[tj]sx?)["']/.exec(html)?.[1]
    if (!entrada || !existe(join(raiz, entrada))) throw new NoPuedo('Todavía no puedo usar esta como base: no encontré dónde parte.')
    l = { tipo: 'vite', raiz, fuente, pkg, alias, entrada, paginas: [] }
    partida.push(entrada)
  } else throw new NoPuedo('Todavía no puedo usar esta como base: solo conozco las hechas con Next.js o Vite.')
  if (!partida.length) throw new NoPuedo('No encontré páginas en esta app.')

  const modulos = new Map<string, Modulo>()
  const leer = (f: string): Modulo => {
    let m = modulos.get(f)
    if (m) return m
    modulos.set(f, (m = leerModulo(raiz, f, alias)))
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
  const paquetes = [...new Set(mods.flatMap((m) => m.paquetes).filter((s) => !esDeServidor(s) && !/^(next|react|react-dom)(\/|$)/.test(s)))].sort()
  return {
    ...l,
    conservar: [...conservar].sort(),
    frontera: [...borde].map(([archivo, b]) => ({ archivo, nombres: [...b.nombres].sort(), tipos: [...b.tipos].filter((t) => !b.nombres.has(t)).sort(), usan: [...b.usan].sort() })).sort((a, b) => b.usan.length - a.usan.length),
    llamadas: llamadasDe(mods, new Set(todos), appDir ?? 'app'),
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
export const relativo = (a: string, b: string) => relative(dirname(a), b)
