/**
 * Frameworks y su forma de servir, rutas (con línea y agrupadas por recurso), middleware y clientes.
 * Cada ruta guarda además el pedazo de código de su handler, para trazar los flujos (flujos.ts).
 */
import { dirname, posix } from 'node:path'
import { evArchivo, evidencia, lineaDe, todas, type Archivo } from './leer'
import type { Ctx } from './contexto'
import type { Modelo } from './modelo'
import type { Evidencia, Ruta } from './tipos'
import { t as tr } from '../idioma'

export interface Cuerpo { ruta: Ruta; comp: string; a: Archivo; ini: number; fin: number }
export interface Servir {
  frameworks: { nombre: string; forma: string; evidencia: Evidencia[] }[]
  cuerpos: Cuerpo[]
  /** id del componente que atiende pedidos HTTP (web o api), si hay */
  servidor: string | null
  /** la página la entrega el mismo servidor (SSR o archivos estáticos desde la API) */
  ssr: boolean
}

const PREFIJO = new Set(['api', 'tienda', 'store', 'shop', 'v1', 'v2', 'v3', 'v4', 'public', 'publico', 'publica', 'internal', 'interno', 'rest', 'trpc', 'rpc', 'app', 'server'])
/** /api/v1/pedidos/:id → pedidos */
export function recursoDe(ruta: string): string {
  // server action createTodo → todo (sin el verbo); si no se entiende, «acciones»
  if (ruta.startsWith('action:')) return /^action:(?:create|update|delete|remove|toggle|list|get|set|add|save|edit|upsert|crear|guardar|borrar)([A-Z]\w*)$/.exec(ruta)?.[1]?.toLowerCase() ?? 'acciones'
  const partes = ruta.split(/[/?]/).filter((x) => x && !x.startsWith(':') && !x.startsWith('[') && x !== '*' && !/^\{.*\}$/.test(x) && !/^<.*>$/.test(x) && !/^\(.*\)$/.test(x))
  const i = partes.findIndex((x) => !PREFIJO.has(x.toLowerCase()))
  return (i >= 0 ? partes[i]! : (partes[partes.length - 1] ?? 'inicio')).toLowerCase().replace(/\.(json|xml)$/, '')
}
const PROTEGE = /\b(auth|protect|requireAuth|requireUser|requireLogin|ensureAuth|isAuth|authenticated|verifyToken|verifyJWT|jwtGuard|guard|requireSession|withAuth|soloAdmin|requiere\w*|login_required|currentUser|getServerSession|getSession|auth\(\)|currentUser\(\)|getUser\(|Depends\(\s*get_current|UseGuards|middleware\(\s*['"]auth|before_action\s+:authenticate)/

// ---------------------------------------------------------------- utilidades de rutas por archivo
const quitarExt = (r: string) => r.replace(/\.(t|j)sx?$|\.m?[jt]s$|\.(svelte|vue|astro)$/, '')
const segNext = (s: string) => s.replace(/^\[\[\.{3}(\w+)\]\]$/, '*').replace(/^\[\.{3}(\w+)\]$/, '*').replace(/^\[(\w+)\]$/, ':$1')
const limpia = (r: string) => (`/${r.split('/').filter(Boolean).join('/')}`).replace(/\/+/g, '/') || '/'
const METODOS_EXPORT = /export\s+(?:async\s+)?(?:function\s+|const\s+|let\s+)(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b|export\s*\{([^}]*\b(?:GET|POST|PUT|PATCH|DELETE)\b[^}]*)\}/g
/** GET, POST… exportados (también «export { handler as GET, handler as POST }»), con su posición */
const metodosExport = (a: Archivo) => todas(a, METODOS_EXPORT).flatMap((x) => (x[1] ? [{ metodo: x[1], i: x.index! }] : [...x[2]!.matchAll(/\b(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g)].map((y) => ({ metodo: y[1]!, i: x.index! }))))

/** Divide un archivo en tramos desde cada posición hasta la siguiente (o +6000 caracteres). */
const tramo = (a: Archivo, pos: number[], i: number) => ({ ini: pos[i]!, fin: Math.min(pos[i + 1] ?? a.texto.length, pos[i]! + 6000) })

export function servir(ctx: Ctx, m: Modelo): Servir {
  const frameworks: Servir['frameworks'] = []
  const cuerpos: Cuerpo[] = []
  const fw = (nombre: string, forma: string, ev: Evidencia[]) => frameworks.push({ nombre, forma, evidencia: ev.slice(0, 4) })
  const dep = (re: RegExp) => ctx.tieneDep(re)
  const add = (comp: string, a: Archivo, ruta: Omit<Ruta, 'recurso' | 'archivo' | 'linea'>, pos: number, fin: number) => {
    while (pos < fin - 1 && /\s/.test(a.texto[pos]!)) pos++
    const r: Ruta = { ...ruta, recurso: recursoDe(ruta.ruta), archivo: a.ruta, linea: lineaDe(a, pos) }
    const cuerpo = a.texto.slice(pos, fin)
    if (r.protegida === undefined && PROTEGE.test(cuerpo.slice(0, 1500))) r.protegida = true
    cuerpos.push({ ruta: r, comp, a, ini: pos, fin })
  }
  const codigo = ctx.codigo
  let ssr = false
  const raiz = (a: Archivo) => a.ruta.replace(/^((?:apps|packages|services|frontend|web|client|src)\/[^/]+\/)?.*$/, '$1')
  const en = (a: Archivo, re: RegExp) => re.test(a.ruta.slice(raiz(a).length))

  // ---------------- Next.js
  const next = dep(/^next$/)
  if (next) {
    const appR = codigo.filter((a) => en(a, /^(src\/)?app\/.*\/?(page|layout|route)\.(t|j)sx?$/))
    const pagesR = codigo.filter((a) => en(a, /^(src\/)?pages\/.*\.(t|j)sx?$/) && !/\/_(app|document)\./.test(a.ruta))
    const formas = [appR.length ? 'app router' : '', pagesR.length ? 'pages router' : ''].filter(Boolean)
    fw('Next.js', formas.join(' + ') || 'next', [next.ev, ...(appR[0] ? [evArchivo(appR[0].ruta)] : []), ...(pagesR[0] ? [evArchivo(pagesR[0].ruta)] : [])])
    ssr = true
    m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'Next.js', tecnologia: `Next.js ${next.version.replace(/^[\^~]/, '')}${formas.length ? ` · ${formas.join(' + ')}` : ''}`.trim(), evidencia: [next.ev], confianza: 'alta' })
    for (const a of codigo) {
      const rel = a.ruta.slice(raiz(a).length)
      const r = /^(?:src\/)?app\/(.*?)\/?route\.(?:t|j)sx?$/.exec(rel)
      if (r) {
        const ruta = limpia(r[1]!.split('/').filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith('@')).map(segNext).join('/'))
        const ms = metodosExport(a)
        const pos = [...new Set(ms.map((x) => x.i))]
        ms.forEach((x) => { const t = tramo(a, pos, pos.indexOf(x.i)); add('servidor:web', a, { metodo: x.metodo, ruta, handler: x.metodo }, t.ini, ms.length > 1 && ms.every((y) => y.i === x.i) ? a.texto.length : t.fin) })
        continue
      }
      const p = /^(?:src\/)?app\/(.*?)\/?page\.(?:t|j)sx?$/.exec(rel)
      if (p) {
        add('servidor:web', a, { metodo: 'PAGE', ruta: limpia(p[1]!.split('/').filter((s) => !/^\(.*\)$/.test(s) && !s.startsWith('@')).map(segNext).join('/')) }, 0, Math.min(a.texto.length, 6000))
        continue
      }
      const api = /^(?:src\/)?pages\/(api\/.*)\.(?:t|j)sx?$/.exec(rel)
      if (api) {
        const ruta = limpia(api[1]!.replace(/\/index$/, '').split('/').map(segNext).join('/'))
        const ms = [...new Set(todas(a, /req\.method\s*===?\s*['"](GET|POST|PUT|PATCH|DELETE)['"]|case\s+['"](GET|POST|PUT|PATCH|DELETE)['"]/).map((x) => (x[1] ?? x[2])!))]
        const ini = Math.max(0, a.texto.search(/export\s+default/))
        for (const metodo of ms.length ? ms : ['ANY']) add('servidor:web', a, { metodo, ruta }, ini, a.texto.length)
        continue
      }
      const pg = /^(?:src\/)?pages\/(.*)\.(?:t|j)sx?$/.exec(rel)
      if (pg && !/^_/.test(pg[1]!.split('/').pop()!)) {
        const gssp = a.texto.search(/export\s+(?:async\s+)?(?:function|const)\s+(getServerSideProps|getStaticProps)/)
        add('servidor:web', a, { metodo: 'PAGE', ruta: limpia(pg[1]!.replace(/(^|\/)index$/, '').split('/').map(segNext).join('/')) }, Math.max(0, gssp), a.texto.length)
      }
    }
    // server actions: archivos con 'use server' arriba, o funciones con 'use server' adentro
    for (const a of codigo.filter((x) => /['"]use server['"]/.test(x.texto))) {
      const arriba = /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use server['"]/.test(a.texto)
      const ms = arriba ? todas(a, /export\s+(?:async\s+)?(?:function\s+(\w+)|const\s+(\w+)\s*=\s*async)/) : todas(a, /(?:async\s+function\s+(\w+)|const\s+(\w+)\s*=\s*async\s*\([^)]*\)\s*=>)\s*\{\s*['"]use server['"]/)
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:web', a, { metodo: 'ACTION', ruta: `action:${x[1] ?? x[2]}`, handler: x[1] ?? x[2] }, t.ini, t.fin) })
    }
  }

  // ---------------- Remix / React Router (modo framework)
  const remix = dep(/^@remix-run\/(node|react|cloudflare|deno|express)$|^@react-router\/(node|dev|serve)$/)
  if (remix) {
    fw(remix.nombre.startsWith('@remix') ? 'Remix' : 'React Router', 'loaders/actions', [remix.ev])
    ssr = true
    m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: remix.nombre.startsWith('@remix') ? 'Remix' : 'React Router', tecnologia: `${remix.nombre.startsWith('@remix') ? 'Remix' : 'React Router'} · SSR`, evidencia: [remix.ev], confianza: 'alta' })
    for (const a of codigo) {
      const r = /(?:^|\/)app\/routes\/(.+?)(?:\/route)?\.(?:t|j)sx?$/.exec(a.ruta)
      if (!r) continue
      const ruta = limpia(r[1]!.replace(/\._index$|^_index$/, '').split(/[./]/).filter((s) => s && !s.startsWith('_')).map((s) => (s === '$' ? '*' : s.startsWith('$') ? `:${s.slice(1)}` : s.replace(/_$/, ''))).join('/'))
      const ms = todas(a, /export\s+(?:async\s+)?(?:function|const)\s+(loader|action)\b/)
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:web', a, { metodo: x[1] === 'loader' ? 'GET' : 'POST', ruta, handler: x[1] }, t.ini, t.fin) })
    }
  }

  // ---------------- SvelteKit
  const kit = dep(/^@sveltejs\/kit$/)
  if (kit) {
    const adapter = ctx.tieneDep(/^@sveltejs\/adapter-/)
    fw('SvelteKit', adapter ? adapter.nombre.replace('@sveltejs/', '') : 'SSR', [kit.ev, ...(adapter ? [adapter.ev] : [])])
    ssr = adapter?.nombre !== '@sveltejs/adapter-static'
    m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'SvelteKit', tecnologia: `SvelteKit${adapter ? ` · ${adapter.nombre.replace('@sveltejs/', '')}` : ''}`, evidencia: [kit.ev], confianza: 'alta' })
    for (const a of codigo) {
      const r = /(?:^|\/)src\/routes\/(?:(.*)\/)?\+(server|page\.server|layout\.server)\.(?:t|j)s$/.exec(a.ruta)
      if (!r) continue
      const ruta = limpia((r[1] ?? '').split('/').filter((x) => x && !/^\(.*\)$/.test(x)).map((x) => x.replace(/^\[\.{3}[\w=]+\]$/, '*').replace(/^\[\[(\w+)(?:=\w+)?\]\]$/, ':$1').replace(/^\[(\w+)(?:=\w+)?\]$/, ':$1')).join('/'))
      if (r[2] === 'server') {
        const ms = todas(a, /export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|fallback)\b/)
        const pos = ms.map((x) => x.index!)
        ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:web', a, { metodo: x[1] === 'fallback' ? 'ANY' : x[1]!, ruta, handler: x[1] }, t.ini, t.fin) })
      } else {
        const load = a.texto.search(/export\s+(?:async\s+)?(?:function|const)\s+load\b/)
        if (load >= 0) add('servidor:web', a, { metodo: 'PAGE', ruta, handler: 'load' }, load, a.texto.length)
        const actions = /export\s+const\s+actions\b/.exec(a.texto)
        if (actions) {
          const nombres = todas({ ruta: a.ruta, texto: a.texto.slice(actions.index) }, /^\s{2,}(\w+)\s*:\s*async/m).map((x) => x[1]!)
          for (const n of nombres.length ? nombres : ['default']) add('servidor:web', a, { metodo: 'POST', ruta: n === 'default' ? ruta : `${ruta}?/${n}`, handler: `actions.${n}` }, actions.index, a.texto.length)
        }
      }
    }
    const hooks = codigo.find((a) => /(^|\/)src\/hooks\.server\.(t|j)s$/.test(a.ruta))
    if (hooks) m.comp({ id: 'borde:middleware', capa: 'borde', tipo: 'middleware', nombre: 'hooks.server', tecnologia: 'SvelteKit handle', evidencia: [evidencia(hooks, Math.max(0, hooks.texto.search(/export\s+(const|async function|function)\s+handle/)))], confianza: 'alta' })
  }

  // ---------------- Nuxt
  const nuxt = dep(/^nuxt$/)
  if (nuxt) {
    fw('Nuxt', 'Nitro', [nuxt.ev])
    ssr = true
    m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'Nuxt', tecnologia: 'Nuxt · Nitro', evidencia: [nuxt.ev], confianza: 'alta' })
    for (const a of codigo) {
      const r = /(?:^|\/)server\/(api|routes)\/(.+?)(?:\.(get|post|put|patch|delete))?\.(?:t|j)s$/.exec(a.ruta)
      if (!r) continue
      const ruta = limpia(`${r[1] === 'api' ? 'api/' : ''}${r[2]!.replace(/(^|\/)index$/, '').split('/').map(segNext).join('/')}`)
      add('servidor:web', a, { metodo: r[3]?.toUpperCase() ?? 'ANY' , ruta }, 0, a.texto.length)
    }
    // funciones del servidor de Nuxt (server/functions): export const x = defineQuery|defineForm|defineAction(…)
    for (const a of codigo.filter((x) => /(?:^|\/)server\/functions\/.+\.(?:t|j)s$/.test(x.ruta))) {
      const ms = todas(a, /export\s+const\s+(\w+)\s*=\s*define(Query|Form|Action|Mutation)\s*\(/)
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:web', a, { metodo: x[2] === 'Query' ? 'GET' : 'ACTION', ruta: `action:${x[1]}`, handler: x[1] }, t.ini, t.fin) })
    }
    const mw = codigo.find((a) => /(^|\/)server\/middleware\//.test(a.ruta))
    if (mw) m.comp({ id: 'borde:middleware', capa: 'borde', tipo: 'middleware', nombre: 'server/middleware', tecnologia: 'Nitro', evidencia: [evArchivo(mw.ruta)], confianza: 'alta' })
  }

  // ---------------- Astro
  const astro = dep(/^astro$/)
  if (astro) {
    const adapter = ctx.tieneDep(/^@astrojs\/(node|vercel|netlify|cloudflare|deno)$/)
    fw('Astro', adapter ? `SSR (${adapter.nombre.replace('@astrojs/', '')})` : tr('motor-arquitectura.estatico'), [astro.ev, ...(adapter ? [adapter.ev] : [])])
    if (adapter) {
      ssr = true
      m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'Astro', tecnologia: `Astro · ${adapter.nombre.replace('@astrojs/', '')}`, evidencia: [astro.ev, adapter.ev], confianza: 'alta' })
    }
    for (const a of codigo) {
      const r = /(?:^|\/)src\/pages\/(.+)\.(?:t|j)s$/.exec(a.ruta)
      if (!r) continue
      const ms = todas(a, /export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|ALL)\b/)
      if (!ms.length) continue
      m.comp({ id: 'servidor:web', capa: 'servidor', tipo: 'web', nombre: 'Astro', tecnologia: 'Astro · endpoints', evidencia: [astro.ev], confianza: 'alta' })
      const ruta = limpia(r[1]!.replace(/(^|\/)index$/, '').split('/').map(segNext).join('/'))
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:web', a, { metodo: x[1] === 'ALL' ? 'ANY' : x[1]!, ruta, handler: x[1] }, t.ini, t.fin) })
    }
  }

  // ---------------- middleware de borde (Next, Astro)
  const mw = codigo.find((a) => /^(?:(?:apps|packages)\/[^/]+\/)?(?:src\/)?(middleware|proxy)\.(t|j)s$/.test(a.ruta) && /export\s+(?:default|async\s+function\s+middleware|function\s+middleware|const\s+(?:middleware|onRequest|config)|function\s+proxy|\{)/.test(a.texto))
  if (mw && (next || astro)) {
    const matcher = /matcher\s*:\s*(\[[^\]]*\]|['"][^'"]+['"])/.exec(mw.texto)
    m.comp({ id: 'borde:middleware', capa: 'borde', tipo: 'middleware', nombre: 'middleware', tecnologia: `${next ? 'Next.js' : 'Astro'} middleware${matcher ? ` · ${matcher[1]!.replace(/\s+/g, ' ').slice(0, 60)}` : ''}`, evidencia: [evidencia(mw, Math.max(0, mw.texto.search(/export/)))], confianza: 'alta' })
  }

  // ---------------- servidores JS: Express, Hono, Fastify, Koa, Elysia, Nest
  const JS_FW: [RegExp, string][] = [[/^express$/, 'Express'], [/^hono$/, 'Hono'], [/^fastify$/, 'Fastify'], [/^koa$|^@koa\/router$|^koa-router$/, 'Koa'], [/^elysia$/, 'Elysia'], [/^@nestjs\/core$/, 'NestJS'], [/^@trpc\/server$/, 'tRPC']]
  const conApi: string[] = []
  const ARCHIVO_SERVIDOR = /from\s+['"](express|hono|hono\/[\w-]+|fastify|koa|@koa\/router|koa-router|elysia|@hono\/node-server)['"]|require\(\s*['"](express|fastify|koa|@koa\/router|koa-router)['"]\s*\)|:\s*(Hono|Router|Express|Application|FastifyInstance|Elysia)\b/
  const prefijos = new Map<string, string>()
  for (const a of codigo.filter((x) => /\.(m?[jt]s|cjs|mts)$/.test(x.ruta))) {
    // app.use('/api', rutas) / app.route('/api', rutas) / fastify.register(x, { prefix: '/api' })
    for (const x of todas(a, /\.\s*(?:use|route)\(\s*['"`](\/[^'"`]*)['"`]\s*,\s*(\w+)\s*\)|\.register\(\s*(\w+)\s*,\s*\{[^}]*prefix\s*:\s*['"`](\/[^'"`]*)['"`]/)) {
      const pre = x[1] ?? x[4]!
      const nombre = x[2] ?? x[3]!
      const imp = new RegExp(`import\\s+(?:${nombre}|\\{[^}]*\\b${nombre}\\b[^}]*\\})\\s+from\\s+['"](\\.[^'"]+)['"]|(?:const|let)\\s+${nombre}\\s*=\\s*require\\(\\s*['"](\\.[^'"]+)['"]`).exec(a.texto)
      if (imp) {
        const destino = resolver(ctx, a.ruta, (imp[1] ?? imp[2])!)
        if (destino && pre !== '/') prefijos.set(destino, pre)
      }
    }
  }
  for (const [re, nombre] of JS_FW) {
    const d = dep(re)
    if (!d || nombre === 'tRPC') continue
    const archivosFw = codigo.filter((a) => /\.(m?[jt]s|cjs|mts)$/.test(a.ruta) && ARCHIVO_SERVIDOR.test(a.texto))
    if (nombre === 'NestJS') {
      for (const a of codigo.filter((x) => /@Controller\(/.test(x.texto))) {
        const base = /@Controller\(\s*(?:['"`]([^'"`]*)['"`]|\{\s*path\s*:\s*['"`]([^'"`]*)['"`])?/.exec(a.texto)
        const pre = base?.[1] ?? base?.[2] ?? ''
        const ms = todas(a, /@(Get|Post|Put|Patch|Delete|All)\(\s*(?:['"`]([^'"`]*)['"`])?\s*\)/)
        const pos = ms.map((x) => x.index!)
        const guard = /@UseGuards\(/.test(a.texto.slice(0, base?.index ?? 0 + 200))
        ms.forEach((x, i) => { const t = tramo(a, pos, i); add('servidor:api', a, { metodo: x[1]!.toUpperCase() === 'ALL' ? 'ANY' : x[1]!.toUpperCase(), ruta: limpia(`${globalPrefix(ctx)}/${pre}/${x[2] ?? ''}`.replace(/:(\w+)/g, ':$1')), handler: /\s*(?:async\s+)?(\w+)\s*\(/.exec(a.texto.slice(x.index! + x[0].length).replace(/^\s*@\w+\([^)]*\)\s*/g, ''))?.[1], ...(guard || /@UseGuards\(/.test(a.texto.slice(x.index! - 200, x.index!)) ? { protegida: true } : {}) }, t.ini, t.fin) })
      }
    } else {
      for (const a of archivosFw) {
        const pre = prefijos.get(a.ruta) ?? ''
        // variables que son routers en este archivo: x = express() / Router() / new Hono() / Fastify() / parámetros tipados
        const vars = [...a.texto.matchAll(/(?:const|let|var)\s+(\w+)\s*(?::\s*\w+)?\s*=\s*(?:express\s*\(|express\.Router\s*\(|Router\s*\(|new\s+(?:Hono|Router|Elysia|KoaRouter|OpenAPIHono)\b|(?:Fastify|fastify)\s*\()|\(\s*(\w+)\s*:\s*(?:Hono|Router|Express|Application|FastifyInstance|Elysia)\b|(?:async\s+)?function\s*\w*\s*\(\s*(fastify|app|server|instance)\s*[,)]/g)].map((x) => (x[1] ?? x[2] ?? x[3])!)
        const RECEPTOR = `(?:${[...new Set(['app', 'router', 'r', 'api', 'rutas', 'routes', 'server', 'servidor', 'route', 'fastify', 'instance', ...vars])].join('|')}|\\w*[Rr]outer|\\w*[Rr]outes|\\w*[Rr]utas)`
        const re1 = new RegExp(`\\b${RECEPTOR}\\s*\\.\\s*(get|post|put|patch|delete|all|options|head)\\s*\\(\\s*(['"\`])(\\/[^'"\`]*)\\2`, 'gi')
        const re2 = new RegExp(`\\.route\\(\\s*(['"\`])(\\/[^'"\`]*)\\1\\s*\\)\\s*\\.\\s*(get|post|put|patch|delete|all)\\b`, 'gi')
        const re3 = /\.route\(\s*\{[^}]*?method\s*:\s*\[?\s*['"](\w+)['"][^}]*?url\s*:\s*['"](\/[^'"]*)['"]/gi
        const ms = [...a.texto.matchAll(re1)].map((x) => ({ i: x.index!, metodo: x[1]!.toUpperCase(), ruta: x[3]!, resto: a.texto.slice(x.index! + x[0].length, x.index! + x[0].length + 200) }))
          .concat([...a.texto.matchAll(re2)].map((x) => ({ i: x.index!, metodo: x[3]!.toUpperCase(), ruta: x[2]!, resto: '' })))
          .concat([...a.texto.matchAll(re3)].map((x) => ({ i: x.index!, metodo: x[1]!.toUpperCase(), ruta: x[2]!, resto: '' })))
          .filter((x) => !/^\/(@|assets\/|node_modules)/.test(x.ruta))
          .sort((x, y) => x.i - y.i)
        if (!ms.length) continue
        conApi.push(nombre)
        const pos = ms.map((x) => x.i)
        ms.forEach((x, i) => {
          const t = tramo(a, pos, i)
          const args = /^\s*,([^)]*?)(?:,\s*(?:async\s*)?\(|\)\s*;?$)/.exec(x.resto)?.[1] ?? ''
          const ids = [...args.matchAll(/\b([A-Za-z_$][\w$.]*)\b/g)].map((y) => y[1]!)
          add('servidor:api', a, { metodo: x.metodo === 'ALL' ? 'ANY' : x.metodo, ruta: limpia(`${pre}${x.ruta}`), ...(ids.length ? { handler: ids[ids.length - 1] } : {}), ...(ids.some((y) => PROTEGE.test(y)) ? { protegida: true } : {}) }, t.ini, t.fin)
        })
      }
    }
    // NestJS: @Cron/@Interval de @nestjs/schedule corren dentro del mismo proceso
    if (nombre === 'NestJS') for (const a of codigo.filter((x) => /@(Cron|Interval|Timeout)\(/.test(x.texto))) {
      const xs = todas(a, /@(Cron|Interval)\(\s*([^)]*)\)/)
      if (!xs.length) continue
      m.comp({ id: 'servidor:cron', capa: 'servidor', tipo: 'cron', nombre: tr('motor-arquitectura.tareas'), tecnologia: '@nestjs/schedule', padre: 'servidor:api', evidencia: xs.slice(0, 3).map((x) => evidencia(a, x.index!)), confianza: 'alta', detalle: { tareas: xs.slice(0, 20).map((x) => ({ nombre: /(?:async\s+)?(\w+)\s*\(/.exec(a.texto.slice(x.index! + x[0].length, x.index! + x[0].length + 200))?.[1] ?? a.ruta.split('/').pop()!, cada: x[2]!.replace(/CronExpression\./, '').slice(0, 40) })) } })
    }
    const usados = archivosFw.filter((a) => new RegExp(`['"]${d.nombre.replace(/[/@]/g, (c) => `\\${c}`)}['"]`).test(a.texto))
    if (cuerpos.some((c) => c.comp === 'servidor:api') || usados.length) {
      fw(nombre, nombre === 'NestJS' ? 'controladores' : 'rutas', [d.ev, ...usados.slice(0, 2).map((a) => evidencia(a, Math.max(0, a.texto.indexOf(d.nombre))))])
      m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'api', nombre: `API ${nombre}`, tecnologia: `${nombre} ${d.version.replace(/^[\^~]/, '')}`.trim(), evidencia: [d.ev, ...usados.slice(0, 2).map((a) => evidencia(a, Math.max(0, a.texto.indexOf(d.nombre))))], confianza: 'alta' })
    }
  }
  const trpc = dep(/^@trpc\/server$/)
  if (trpc) {
    for (const a of codigo.filter((x) => /\b(publicProcedure|protectedProcedure|\w+Procedure)\b/.test(x.texto) && /router\(\s*\{/.test(x.texto))) {
      const ms = todas(a, /^\s*(\w+)\s*:\s*(publicProcedure|protectedProcedure|\w+Procedure)[\s\S]{0,400}?\.(query|mutation|subscription)\(/m)
      const pos = ms.map((x) => x.index!)
      const comp = m.hay('servidor:web') ? 'servidor:web' : 'servidor:api'
      if (!m.hay(comp)) m.comp({ id: comp, capa: 'servidor', tipo: 'api', nombre: 'API tRPC', tecnologia: 'tRPC', evidencia: [trpc.ev], confianza: 'alta' })
      ms.forEach((x, i) => { const t = tramo(a, pos, i); add(comp, a, { metodo: x[3] === 'query' ? 'GET' : x[3] === 'mutation' ? 'POST' : 'WS', ruta: `/trpc/${x[1]}`, handler: x[1], ...(x[2] === 'protectedProcedure' ? { protegida: true } : {}) }, t.ini, t.fin) })
    }
    if (ms(cuerpos, 'trpc')) fw('tRPC', 'procedimientos', [trpc.ev])
  }
  if (dep(/^(graphql-yoga|@apollo\/server|apollo-server(-express)?|mercurius|type-graphql|@nestjs\/graphql|graphql-http)$/)) {
    const g = dep(/^(graphql-yoga|@apollo\/server|apollo-server(-express)?|mercurius|type-graphql|@nestjs\/graphql|graphql-http)$/)!
    fw('GraphQL', g.nombre, [g.ev])
    const comp = m.hay('servidor:api') ? 'servidor:api' : m.hay('servidor:web') ? 'servidor:web' : 'servidor:api'
    m.comp({ id: comp, capa: 'servidor', tipo: comp === 'servidor:web' ? 'web' : 'api', nombre: 'API GraphQL', tecnologia: `GraphQL · ${g.nombre}`, evidencia: [g.ev], confianza: 'alta' })
    for (const a of ctx.archivos.filter((x) => /\.(graphql|gql)$/.test(x.ruta) || /gql`|buildSchema\(|typeDefs/.test(x.texto))) {
      for (const x of todas(a, /type\s+(Query|Mutation|Subscription)\s*\{([^}]*)\}/)) {
        for (const f of x[2]!.matchAll(/^\s*(\w+)\s*[(:]/gm)) add(comp, a, { metodo: x[1] === 'Query' ? 'GET' : x[1] === 'Mutation' ? 'POST' : 'WS', ruta: `/graphql#${f[1]}`, handler: f[1] }, x.index!, x.index! + x[0].length)
      }
    }
  }

  // ---------------- Python: FastAPI, Flask, Django
  const py = codigo.filter((a) => a.ruta.endsWith('.py'))
  const fastapi = dep(/^fastapi$/) ?? (py.some((a) => /from\s+fastapi\s+import/.test(a.texto)) ? { ev: evArchivo(py.find((a) => /from\s+fastapi\s+import/.test(a.texto))!.ruta), version: '' } : undefined)
  const flask = dep(/^flask$/) ?? (py.some((a) => /from\s+flask\s+import/.test(a.texto)) ? { ev: evArchivo(py.find((a) => /from\s+flask\s+import/.test(a.texto))!.ruta), version: '' } : undefined)
  const django = dep(/^django$/) ?? (py.some((a) => /from\s+django\b/.test(a.texto)) ? { ev: evArchivo(py.find((a) => /from\s+django\b/.test(a.texto))!.ruta), version: '' } : undefined)
  if (fastapi || flask) {
    const nombre = fastapi ? 'FastAPI' : 'Flask'
    // prefijos: APIRouter(prefix="/x") en el archivo + include_router(mod.router, prefix="/y") / Blueprint(url_prefix=)
    const preInclude = new Map<string, string>()
    for (const a of py) for (const x of todas(a, /include_router\(\s*([\w.]+?)(?:\.router)?\s*,\s*prefix\s*=\s*['"]([^'"]*)['"]|register_blueprint\(\s*([\w.]+)\s*,\s*url_prefix\s*=\s*['"]([^'"]*)['"]/)) preInclude.set((x[1] ?? x[3])!.split('.').pop()!, (x[2] ?? x[4])!)
    for (const a of py) {
      const preArchivo = /APIRouter\([^)]*prefix\s*=\s*['"]([^'"]*)['"]|Blueprint\([^)]*url_prefix\s*=\s*['"]([^'"]*)['"]/.exec(a.texto)
      const modulo = a.ruta.split('/').pop()!.replace(/\.py$/, '')
      const pre = `${preInclude.get(modulo) ?? ''}${preArchivo?.[1] ?? preArchivo?.[2] ?? ''}`
      const ms = todas(a, /^\s*@(\w+)\.(get|post|put|patch|delete|websocket|api_route|route)\(\s*['"]([^'"]*)['"]([^\n]*)/m)
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => {
        const t = tramo(a, pos, i)
        const metodos = x[2] === 'route' || x[2] === 'api_route' ? ([.../methods\s*=\s*\[([^\]]*)\]/.exec(x[4]!)?.[1]?.matchAll(/['"](\w+)['"]/g) ?? []].map((y) => y[1]!.toUpperCase())) : [x[2] === 'websocket' ? 'WS' : x[2]!.toUpperCase()]
        const handler = /def\s+(\w+)\s*\(/.exec(a.texto.slice(x.index!, t.fin))?.[1]
        const cuerpo = a.texto.slice(x.index!, t.fin)
        for (const metodo of metodos.length ? metodos : ['GET']) add('servidor:api', a, { metodo, ruta: limpia(`${pre}${x[3]}`.replace(/\{(\w+)(?::\w+)?\}/g, ':$1').replace(/<(?:\w+:)?(\w+)>/g, ':$1')), ...(handler ? { handler } : {}), ...(/Depends\(\s*(get_current|current_user|require|auth)|login_required|jwt_required/.test(cuerpo.slice(0, 800)) ? { protegida: true } : {}) }, t.ini, t.fin)
      })
    }
    const ev = fastapi?.ev ?? flask!.ev
    fw(nombre, 'rutas', [ev])
    m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'api', nombre: `API ${nombre}`, tecnologia: `${nombre}${dep(/^uvicorn$/) ? ' · uvicorn' : dep(/^gunicorn$/) ? ' · gunicorn' : ''}`, evidencia: [ev], confianza: 'alta' })
  }
  if (django) {
    fw('Django', 'urls + vistas', [django.ev])
    ssr = true
    m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'web', nombre: 'Django', tecnologia: `Django${dep(/^djangorestframework$/) ? ' · REST framework' : ''}`, evidencia: [django.ev], confianza: 'alta' })
    const urls = py.filter((a) => /(^|\/)urls\.py$/.test(a.ruta))
    const preDe = new Map<string, string>()
    for (const a of urls) for (const x of todas(a, /path\(\s*['"]([^'"]*)['"]\s*,\s*include\(\s*['"]([\w.]+)['"]/)) preDe.set(x[2]!.replace(/\./g, '/') + '.py', x[1]!)
    for (const a of urls) {
      const pre = [...preDe].find(([f]) => a.ruta.endsWith(f))?.[1] ?? ''
      for (const x of todas(a, /\b(?:re_)?path\(\s*r?['"]([^'"]*)['"]\s*,\s*(?!include)([\w.]+)/)) add('servidor:api', a, { metodo: 'ANY', ruta: limpia(`${pre}${x[1]}`.replace(/<(?:\w+:)?(\w+)>/g, ':$1').replace(/[\^$]/g, '')), handler: x[2]!.replace(/\.as_view$/, '') }, x.index!, x.index! + x[0].length)
      for (const x of todas(a, /router\.register\(\s*r?['"]([^'"]*)['"]\s*,\s*(\w+)/)) add('servidor:api', a, { metodo: 'ANY', ruta: limpia(`${pre}${x[1]}`), handler: x[2] }, x.index!, x.index! + x[0].length)
    }
  }

  // ---------------- Go
  const go = codigo.filter((a) => a.ruta.endsWith('.go'))
  if (go.length) {
    const lib = dep(/^github\.com\/(gin-gonic\/gin|labstack\/echo|gofiber\/fiber|go-chi\/chi|gorilla\/mux)/)
    const nombre = lib ? ({ 'gin-gonic/gin': 'Gin', 'labstack/echo': 'Echo', 'gofiber/fiber': 'Fiber', 'go-chi/chi': 'chi', 'gorilla/mux': 'gorilla/mux' } as Record<string, string>)[/^github\.com\/([\w-]+\/[\w-]+)/.exec(lib.nombre)![1]!] ?? 'Go' : 'net/http'
    let n = 0
    // grupos de rutas: v1 := r.Group("/api") · articles.ArticlesRegister(v1.Group("/articles")) → las rutas de
    // func ArticlesRegister(router *gin.RouterGroup) van bajo /api/articles
    const grupos = new Map<string, string>()
    for (const a of go) {
      const vars = new Map<string, string>()
      for (const x of todas(a, /\b(\w+)\s*:?=\s*(\w+)\.Group\(\s*"([^"]*)"/)) vars.set(x[1]!, `${vars.get(x[2]!) ?? ''}${x[3]}`)
      for (const x of todas(a, /\b(?:\w+\.)?(\w+)\(\s*(\w+)\.Group\(\s*"([^"]*)"\s*\)\s*\)/)) if (!grupos.has(x[1]!)) grupos.set(x[1]!, `${vars.get(x[2]!) ?? ''}${x[3]}`)
    }
    for (const a of go) {
      const funcs = todas(a, /(?:^|\n)func\s+(\w+)\s*\(/).map((x) => ({ i: x.index!, n: x[1]! }))
      const preDe = (i: number) => grupos.get([...funcs].reverse().find((f) => f.i < i)?.n ?? '') ?? ''
      const ms = todas(a, /\.\s*(HandleFunc|Handle|GET|POST|PUT|PATCH|DELETE|Get|Post|Put|Patch|Delete|Any)\(\s*"([^"]*)"/)
      const pos = ms.map((x) => x.index!)
      ms.forEach((x, i) => {
        const t = tramo(a, pos, i)
        const [met, ruta0] = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/.*)$/.exec(x[2]!)?.slice(1) ?? [/Handle/.test(x[1]!) ? 'ANY' : x[1]!.toUpperCase(), x[2]!]
        const pre = preDe(x.index!)
        // router.POST("", h) dentro de un grupo es la raíz del grupo; si repite «/» del mismo grupo, se cuenta una vez
        if (!ruta0!.startsWith('/') && !(ruta0 === '' && pre)) return
        const ruta = limpia(`${pre}${ruta0}`).replace(/\{(\w+)\}/g, ':$1')
        if (cuerpos.some((c) => c.a === a && c.ruta.metodo === met && c.ruta.ruta === ruta)) return
        n++
        add('servidor:api', a, { metodo: met!, ruta, ...(/,\s*(\w+)\s*\)\s*$/.test(a.texto.slice(x.index!, a.texto.indexOf('\n', x.index!))) ? { handler: /,\s*(\w+)\s*\)\s*$/.exec(a.texto.slice(x.index!, a.texto.indexOf('\n', x.index!)))![1] } : {}) }, t.ini, t.fin)
      })
    }
    if (n || go.some((a) => /http\.ListenAndServe|\.Run\(|\.Listen\(|\b(?!lambda\.)\w+\.Start\(/.test(a.texto) && !/\blambda\.Start\(/.test(a.texto))) {
      const ev = lib?.ev ?? evArchivo(go.find((a) => /ListenAndServe|\.Run\(|\.Listen\(/.test(a.texto))?.ruta ?? go[0]!.ruta)
      fw(`Go · ${nombre}`, 'rutas', [ev])
      m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'api', nombre: `API Go`, tecnologia: `Go · ${nombre}`, evidencia: [ev], confianza: 'alta' })
    }
  }

  // ---------------- Rails
  const rails = dep(/^rails$/)
  const rutasRb = ctx.porRuta.get('config/routes.rb')
  if (rails || rutasRb) {
    fw('Ruby on Rails', 'MVC', [rails?.ev ?? evArchivo('config/routes.rb')])
    ssr = true
    m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'web', nombre: 'Rails', tecnologia: 'Ruby on Rails', evidencia: [rails?.ev ?? evArchivo('config/routes.rb')], confianza: 'alta' })
    if (rutasRb) {
      const pila: string[] = []
      // root "pages#home" · root to: "pages#home"
      const raizRb = /^\s*root\s+(?:to:\s*)?['"](\w+#\w+)['"]/m.exec(rutasRb.texto)
      if (raizRb) add('servidor:api', rutasRb, { metodo: 'GET', ruta: '/', handler: raizRb[1] }, raizRb.index, raizRb.index + raizRb[0].length)
      for (const x of todas(rutasRb, /^\s*(namespace|scope)\s+(?::(\w+)|['"]\/?([\w/]+)['"])[^\n]*\bdo\b|^\s*end\b|^\s*(resources?)\s+:(\w+)([^\n]*)|^\s*(get|post|put|patch|delete)\s+['"]([^'"]+)['"]/m)) {
        if (x[1]) pila.push(x[2] ?? x[3]!)
        else if (/^\s*end\b/.test(x[0])) pila.pop()
        else if (x[4]) {
          const base = limpia(`${pila.join('/')}/${x[5]}`)
          const solo = /only:\s*\[([^\]]*)\]/.exec(x[6] ?? '')?.[1]
          const acciones = solo ? [...solo.matchAll(/:(\w+)/g)].map((y) => y[1]!) : ['index', 'show', 'create', 'update', 'destroy']
          const MAP: Record<string, [string, string]> = { index: ['GET', base], show: ['GET', `${base}/:id`], create: ['POST', base], update: ['PATCH', `${base}/:id`], destroy: ['DELETE', `${base}/:id`], new: ['GET', `${base}/new`], edit: ['GET', `${base}/:id/edit`] }
          for (const ac of acciones) if (MAP[ac]) add('servidor:api', rutasRb, { metodo: MAP[ac][0], ruta: x[4] === 'resource' ? MAP[ac][1].replace('/:id', '') : MAP[ac][1], handler: `${x[5]}#${ac}` }, x.index!, x.index! + x[0].length)
        } else if (x[7]) add('servidor:api', rutasRb, { metodo: x[7].toUpperCase(), ruta: limpia(`${pila.join('/')}/${x[8]}`) }, x.index!, x.index! + x[0].length)
      }
    }
  }

  // ---------------- Laravel
  const laravel = dep(/^laravel\/framework$/)
  if (laravel || ctx.archivos.some((a) => /^routes\/(web|api)\.php$/.test(a.ruta))) {
    const ev = laravel?.ev ?? evArchivo('routes/web.php')
    fw('Laravel', 'MVC', [ev])
    ssr = true
    m.comp({ id: 'servidor:api', capa: 'servidor', tipo: 'web', nombre: 'Laravel', tecnologia: 'Laravel', evidencia: [ev], confianza: 'alta' })
    for (const a of ctx.archivos.filter((x) => /^routes\/[\w.-]+\.php$/.test(x.ruta) && !/^routes\/(console|channels)\.php$/.test(x.ruta))) {
      const pre = /^routes\/api[\w.-]*\.php$/.test(a.ruta) ? '/api' : ''
      for (const x of todas(a, /Route::(get|post|put|patch|delete|any|match)\(\s*['"]([^'"]*)['"]|Route::(api)?[Rr]esource\(\s*['"]([^'"]+)['"]/)) {
        if (x[4]) {
          // Route::apiResource('albums.songs', AlbumSongController::class)->only(['index']) → /albums/:album/songs (solo index)
          const resto = a.texto.slice(x.index! + x[0].length, a.texto.indexOf(';', x.index!) + 1)
          const cls = /^\s*,\s*([A-Z]\w*)::class/.exec(resto)?.[1]
          const partes = x[4].split('.')
          const base = partes.map((p, i) => (i < partes.length - 1 ? `${p}/:${p.replace(/s$/, '')}` : p)).join('/')
          const solo = /->only\(\s*\[([^\]]*)\]/.exec(resto)?.[1]
          const menos = /->except\(\s*\[([^\]]*)\]/.exec(resto)?.[1]
          const lista = (t?: string) => [...(t ?? '').matchAll(/['"](\w+)['"]/g)].map((y) => y[1]!)
          const ACC: [string, string, string][] = [['index', 'GET', ''], ['store', 'POST', ''], ['show', 'GET', '/:id'], ['update', 'PUT', '/:id'], ['destroy', 'DELETE', '/:id']]
          for (const [ac, met, suf] of ACC) {
            if (solo && !lista(solo).includes(ac)) continue
            if (menos && lista(menos).includes(ac)) continue
            add('servidor:api', a, { metodo: met, ruta: limpia(`${pre}/${base}${suf}`), ...(cls ? { handler: `${cls}@${ac}` } : {}), ...(/middleware\(\s*['"\[]*auth/.test(a.texto) ? { protegida: true } : {}) }, x.index!, x.index! + x[0].length + resto.length)
          }
        }
        else {
          // el controlador: Route::post('upload', UploadSongController::class) · [SongController::class, 'store']
          const h = /^\s*,\s*\[?\s*([A-Z]\w*)::class(?:\s*,\s*['"](\w+)['"])?/.exec(a.texto.slice(x.index! + x[0].length, x.index! + x[0].length + 160))
          add('servidor:api', a, { metodo: x[1] === 'any' || x[1] === 'match' ? 'ANY' : x[1]!.toUpperCase(), ruta: limpia(`${pre}/${x[2]}`.replace(/\{(\w+)\??\}/g, ':$1')), ...(h ? { handler: h[2] ? `${h[1]}@${h[2]}` : h[1] } : {}) }, x.index!, x.index! + x[0].length + (h ? h.index + h[0].length : 0))
        }
      }
    }
  }

  // ---------------- rutas en los componentes
  for (const id of ['servidor:web', 'servidor:api']) {
    const rs = cuerpos.filter((c) => c.comp === id).map((c) => c.ruta)
    if (rs.length && m.hay(id)) m.comp({ id, capa: 'servidor', tipo: m.get(id)!.tipo, nombre: m.get(id)!.nombre, detalle: { rutas: rs.slice(0, 200) } })
  }
  // la API sirve también la página (express.static, serveStatic, sendFile index.html)
  const sirveEstatico = codigo.some((a) => /express\.static\(|serveStatic\(|@fastify\/static|StaticFiles\(|http\.FileServer|send_from_directory|sendFile\([^)]*index\.html/.test(a.texto))

  // ---------------- clientes
  const vite = dep(/^vite$/)
  const spaLib = dep(/^(react|vue|svelte|solid-js|preact|@angular\/core)$/)
  const movil = dep(/^(expo|react-native|@capacitor\/core|@ionic\/react|@ionic\/angular|nativescript)$/)
  const tieneHtml = ctx.archivos.some((a) => /^(?:(?:apps|packages)\/[^/]+\/|client\/|frontend\/|web\/)?index\.html$/.test(a.ruta)) || !!vite
  // .tsx de plantillas de correo (react-email) no son páginas
  const paginas = codigo.filter((a) => /\.(tsx|jsx|vue|svelte|astro)$/.test(a.ruta) && !/(^|\/)(e?mails?|correos?|templates?|plantillas?)\//i.test(a.ruta)).length
  // plantillas del servidor (res.render, Jinja, ERB…) o archivos estáticos (public/): la API entrega HTML a la gente
  const renderiza = codigo.find((a) => /\bres\.render\(|app\.set\(\s*['"]view engine['"]|render_template\(|TemplateResponse\(|c\.HTML\(|\.ExecuteTemplate\(|reply\.view\(|@fastify\/view|c\.html\(/.test(a.texto))
  const estatico = codigo.find((a) => /express\.static\(|serveStatic\(|@fastify\/static|StaticFiles\(|http\.FileServer|send_from_directory|sendFile\(/.test(a.texto))
  if (ssr || vite || (spaLib && paginas) || tieneHtml || paginas || django || rails || renderiza || estatico) {
    const forma = ssr || renderiza ? 'SSR' : vite || spaLib ? 'SPA' : 'HTML'
    const lib = spaLib ? ({ react: 'React', vue: 'Vue', svelte: 'Svelte', 'solid-js': 'Solid', preact: 'Preact', '@angular/core': 'Angular' } as Record<string, string>)[spaLib.nombre] : undefined
    if (vite && !ssr) fw('Vite', `SPA${lib ? ` · ${lib}` : ''}`, [vite.ev])
    m.comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: tr('motor-arquitectura.navegador'), tecnologia: [(renderiza || estatico) && (!lib || !paginas) ? 'HTML' : lib, (renderiza || estatico) && !paginas && !ssr && !vite ? 'SSR' : forma].filter(Boolean).join(' · '), evidencia: [...(spaLib ? [spaLib.ev] : []), ...(vite ? [vite.ev] : []), ...(renderiza ? [buscarEn(renderiza, /res\.render\(|view engine|render_template\(|TemplateResponse\(|c\.HTML\(|ExecuteTemplate\(|reply\.view\(|@fastify\/view|c\.html\(/)] : []), ...(estatico && !renderiza ? [buscarEn(estatico, /express\.static\(|serveStatic\(|@fastify\/static|StaticFiles\(|http\.FileServer|send_from_directory|sendFile\(/)] : [])].concat(!spaLib && !vite && !renderiza && !estatico ? frameworks.flatMap((f) => f.evidencia).slice(0, 1) : []), confianza: 'alta' })
  }
  // una API HTTP sin cliente en el repo (backend de una SPA o app de otro repo): «Clientes de la API», como con API Gateway
  if (!m.hay('cliente:navegador') && !movil && m.hay('servidor:api') && m.get('servidor:api')!.tipo === 'api' && cuerpos.filter((c) => c.comp === 'servidor:api').length >= 2) {
    const c0 = cuerpos.find((c) => c.comp === 'servidor:api')!
    m.comp({ id: 'cliente:navegador', capa: 'cliente', tipo: 'navegador', nombre: tr('motor-arquitectura.clientes_api'), tecnologia: 'HTTP', evidencia: [evidencia(c0.a, c0.ini)], origen: 'config', confianza: 'media' })
  }
  if (movil) m.comp({ id: 'cliente:movil', capa: 'cliente', tipo: 'movil', nombre: tr('motor-arquitectura.app_movil'), tecnologia: ({ expo: 'Expo · React Native', 'react-native': 'React Native', '@capacitor/core': 'Capacitor', '@ionic/react': 'Ionic', '@ionic/angular': 'Ionic', nativescript: 'NativeScript' } as Record<string, string>)[movil.nombre], evidencia: [movil.ev], confianza: 'alta' })
  const admin = cuerpos.filter((c) => /(^|\/)admin(\/|$)/.test(c.ruta.ruta))
  const adminPag = codigo.find((a) => /(^|\/)(admin|dashboard\/admin)\//i.test(a.ruta) && /\.(tsx|jsx|vue|svelte|astro)$/.test(a.ruta))
  if (admin.length || adminPag) m.comp({ id: 'cliente:admin', capa: 'cliente', tipo: 'admin', nombre: tr('motor-arquitectura.administracion'), tecnologia: admin.length ? tr('motor-arquitectura.rutas_admin', { n: admin.length }) : undefined, evidencia: [...(adminPag ? [evArchivo(adminPag.ruta)] : []), ...admin.slice(0, 2).map((c) => evidencia(c.a, c.ini))], confianza: 'media' })

  // funciones Lambda escritas como handlers (lambda.Start en Go, lambda_handler en Python, handler(event) en JS)
  if (!m.hay('servidor:web') && !m.hay('servidor:api')) {
    const handlers = codigo.filter((a) => /\blambda\.Start\(|^def\s+(lambda_handler|handler)\s*\(\s*event\s*,\s*context/m.test(a.texto) || (/export\s+(?:const|async function)\s+handler\b/.test(a.texto) && /aws-lambda|APIGatewayProxy|SQSEvent|ScheduledEvent|Handler\b/.test(a.texto)))
    if (handlers.length) {
      const dep = ctx.tieneDep(/^(github\.com\/aws\/aws-lambda-go|@types\/aws-lambda|aws-lambda-powertools|@aws-lambda-powertools\/[\w-]+)$/)
      m.comp({ id: 'aws:lambda', capa: 'servidor', tipo: 'funcion', nombre: 'Lambda', tecnologia: `${handlers.length} ${handlers.length === 1 ? 'handler' : 'handlers'}`, proveedor: { id: 'aws', nombre: 'AWS', servicio: 'AWS Lambda', logo: null, aws: { servicio: 'AWS Lambda', archivo: 'Arch_Compute/64/Arch_AWS-Lambda_64.svg' } }, evidencia: [...handlers.slice(0, 4).map((a) => buscarEn(a, /lambda\.Start\(|def\s+(lambda_handler|handler)|export\s+(?:const|async function)\s+handler/)), ...(dep ? [dep.ev] : [])], confianza: 'alta' })
      fw('AWS Lambda', 'handlers', m.get('aws:lambda')!.evidencia)
    }
  }
  const servidor = m.hay('servidor:web') ? 'servidor:web' : m.hay('servidor:api') ? 'servidor:api' : m.hay('aws:lambda') ? 'aws:lambda' : null
  // interacciones básicas: navegador → servidor (o la API), servidor web → API propia
  const evFetch = (re: RegExp) => codigo.filter((a) => /\.(tsx|jsx|vue|svelte|astro|ts|js)$/.test(a.ruta)).flatMap((a) => { const x = re.exec(a.texto); return x ? [evidencia(a, x.index)] : [] }).slice(0, 3)
  if (m.hay('cliente:navegador')) {
    if (m.hay('servidor:web')) m.unir({ de: 'cliente:navegador', a: 'servidor:web', protocolo: next && cuerpos.some((c) => c.ruta.metodo === 'ACTION') ? 'rsc' : 'https', modo: 'sincrona', acceso: 'ambas', evidencia: m.get('servidor:web')!.evidencia.slice(0, 1), confianza: 'alta', nota: ssr ? 'HTML (SSR) + API' : undefined })
    if (m.hay('servidor:api')) {
      const ev = evFetch(/\b(fetch|axios(?:\.\w+)?|ky(?:\.\w+)?|\$fetch|useFetch|ofetch|api\.\w+)\(\s*[`'"](?:\$\{[^}]+\})?\/(api|graphql|trpc)?/)
      const trpcCli = ctx.tieneDep(/^@trpc\/(client|react-query|next)$/)
      const gql = ctx.tieneDep(/^(@apollo\/client|urql|graphql-request|@urql\/\w+)$/)
      m.unir({ de: 'cliente:navegador', a: 'servidor:api', protocolo: trpcCli ? 'trpc' : gql ? 'graphql' : (renderiza || django || rails || laravel) && !ev.length ? 'https' : 'rest', modo: 'sincrona', acceso: 'ambas', evidencia: [...ev, ...(trpcCli ? [trpcCli.ev] : gql ? [gql.ev] : []), ...m.get('cliente:navegador')!.evidencia.filter(() => !ev.length).slice(0, 1)], confianza: ev.length || trpcCli || gql || renderiza || estatico ? 'alta' : 'media', nota: renderiza ? tr('motor-arquitectura.nota.plantillas') : sirveEstatico ? tr('motor-arquitectura.nota.entrega_pagina') : undefined })
    }
  }
  if (m.hay('cliente:movil') && servidor) m.unir({ de: 'cliente:movil', a: servidor, protocolo: 'rest', modo: 'sincrona', acceso: 'ambas', evidencia: evFetch(/\bfetch\(\s*[`'"]https?:\/\//), confianza: 'media' })
  if (m.hay('cliente:admin') && servidor) m.unir({ de: 'cliente:admin', a: servidor, protocolo: 'https', modo: 'sincrona', acceso: 'ambas', evidencia: m.get('cliente:admin')!.evidencia.slice(0, 2), confianza: 'media' })
  if (m.hay('servidor:web') && m.hay('servidor:api')) m.unir({ de: 'servidor:web', a: 'servidor:api', protocolo: 'rest', modo: 'sincrona', acceso: 'ambas', evidencia: evFetch(/\bfetch\(\s*[`'"]?\$?\{?(?:process\.env\.\w*API\w*|API_URL|BACKEND)/), confianza: 'baja' })
  if (m.hay('borde:middleware')) {
    if (m.hay('cliente:navegador')) m.unir({ de: 'cliente:navegador', a: 'borde:middleware', protocolo: 'https', modo: 'sincrona', acceso: 'lectura', evidencia: m.get('borde:middleware')!.evidencia, confianza: 'alta' })
    if (servidor) m.unir({ de: 'borde:middleware', a: servidor, protocolo: 'interno', modo: 'sincrona', acceso: 'lectura', evidencia: m.get('borde:middleware')!.evidencia, confianza: 'alta' })
  }
  return { frameworks, cuerpos, servidor, ssr: ssr || sirveEstatico }
}

const buscarEn = (a: Archivo, re: RegExp) => evidencia(a, Math.max(0, a.texto.search(re)))
const ms = (c: Cuerpo[], q: string) => c.some((x) => x.ruta.ruta.includes(q))
function globalPrefix(ctx: Ctx): string {
  for (const a of ctx.codigo) {
    const x = /setGlobalPrefix\(\s*['"`]([^'"`]+)['"`]/.exec(a.texto)
    if (x) return x[1]!
  }
  return ''
}

/** Resuelve un import relativo o con alias (@/, ~/, src/) a un archivo leído de la app. */
export function resolver(ctx: Ctx, desde: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('.')) base = posix.normalize(posix.join(dirname(desde), spec))
  else if (/^[@~]\//.test(spec)) {
    const raiz = /^((?:apps|packages)\/[^/]+\/)/.exec(desde)?.[1] ?? ''
    const cands = [`${raiz}src/${spec.slice(2)}`, `${raiz}${spec.slice(2)}`]
    for (const c of cands) { const r = resolver(ctx, '', `./${c}`); if (r) return r }
    return null
  } else if (/^#[\w-]+\//.test(spec)) {
    // subpath imports de package.json («#app/utils/x» → app/utils/x, como en Epic Stack)
    const raiz = /^((?:apps|packages)\/[^/]+\/)/.exec(desde)?.[1] ?? ''
    base = `${raiz}${spec.slice(1)}`
  } else if (spec.startsWith('$lib/')) {
    // SvelteKit: $lib → src/lib
    const raiz = /^((?:apps|packages)\/[^/]+\/)/.exec(desde)?.[1] ?? ''
    base = `${raiz}src/lib/${spec.slice(5)}`
  } else if (/^(src|app|lib|server|servidor)\//.test(spec)) base = spec
  else return null
  if (ctx.porRuta.has(base)) return base
  base = base.replace(/\.(js|mjs|cjs)$/, '')
  for (const s of ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.py', '/index.ts', '/index.tsx', '/index.js', '/index.mjs', '/__init__.py']) if (ctx.porRuta.has(`${base}${s}`)) return `${base}${s}`
  return null
}
