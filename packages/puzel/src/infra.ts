/**
 * `puzel infra`: dónde publicar TU app, personalizado. Determinista (0 tokens del modelo):
 * 1. Rasgos del proyecto con la misma extracción que el catálogo (`infra-features.ts`): su package.json,
 *    .env.example, docker-compose, wrangler, vercel.json… → hosting que ya usa, framework y servicios que necesita.
 * 2. Los arquetipos más parecidos (`data/infra/arquetipos.json`: infra de las apps del catálogo agrupada).
 * 3. Precio con los servicios reales de tu app (`infra-price.ts` + `data/infra/precios.yml`), en 2 variantes
 *    (administrada / un VPS) y 3 escalas.
 * 4. Cómo conectar a tu agente el MCP de cada pieza (`data/infra/mcp.yml`).
 * 5. Consejos y trampas de las recetas curadas (`data/infra/recetas.yml`); la de contenido estático nunca para
 *    tiempo real ni escritura intensa.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { CORE, FAMILY, HOST_LABEL, SVC_LABEL, type Arquetipo } from '../../catalog/src/infra-cluster'
import { CONFIG_FILE } from '../../catalog/src/infra-fetch'
import { envFeatureVars, extractFeatures } from '../../catalog/src/infra-features'
import { loadPrecios, priceOf, type Precios, type Price } from '../../catalog/src/infra-price'
import { safeTarget } from './add'
import { clip } from './format'
import { mergeJson } from './open'
import { TGH_ROOT } from './paths'
import { scan, walk } from './scan'

const INFRA_DIR = join(TGH_ROOT, 'data', 'infra')

export interface Receta {
  id: string
  nombre: string
  servicios: string[]
  para: string[]
  evitar_si: string[]
  sirve_para: string
  precio: { prototipo: number; medio: number; alto: number }
  trampas?: string[]
  catalogo: string[]
  fuentes: string[]
}

/** Lo que una receta supone que la app tiene: sus consejos no sirven a una app sin eso. */
const NEEDS = ['servidor', 'db', 'muchos-archivos']
export const recetaCalza = (r: Receta, traits: Set<string>) => !r.evitar_si.some((t) => traits.has(t)) && r.para.filter((t) => NEEDS.includes(t)).every((t) => traits.has(t))
export interface McpServer {
  nombre: string
  tipo: 'remote' | 'local'
  url?: string
  comando?: string[]
  env?: string[]
  header?: Record<string, string>
  auth: string
  verificado: boolean
  extra?: string
  fuente: string
}
export interface InfraData {
  arquetipos: Arquetipo[]
  precios: Precios
  recetas: Receta[]
  mcp: Record<string, McpServer>
  porPieza: Record<string, string[]>
  revisado: string
}

export function loadInfraData(dir = INFRA_DIR): InfraData {
  const arq = existsSync(join(dir, 'arquetipos.json')) ? (JSON.parse(readFileSync(join(dir, 'arquetipos.json'), 'utf8')) as { arquetipos: Arquetipo[] }).arquetipos : []
  const precios = loadPrecios(join(dir, 'precios.yml'))
  const recetas = (parse(readFileSync(join(dir, 'recetas.yml'), 'utf8')) as { recetas: Receta[] }).recetas
  const m = parse(readFileSync(join(dir, 'mcp.yml'), 'utf8')) as { mcp: Record<string, McpServer>; por_pieza: Record<string, string[]>; revisado: string }
  return { arquetipos: arq, precios, recetas, mcp: m.mcp, porPieza: m.por_pieza, revisado: precios.revisado }
}

const FW_OF: Record<string, string> = { next: 'nextjs', vite: 'vite', astro: 'astro', remix: 'remix', expo: 'expo', 'react-native': 'react-native' }
const SERVER_DEPS: Record<string, string> = { express: 'express', hono: 'hono', fastify: 'fastify', '@nestjs/core': 'nestjs' }

export interface ProjectInfra {
  features: string[]
  /** declarados en .env.example pero que el código no usa: no se cuentan (rasgo → variables) */
  sinUsar: Record<string, string[]>
  evidence: Record<string, string>
  family: string
  /** rasgos al estilo de las recetas curadas (estatica, servidor, db, docker, tiempo-real) */
  traits: Set<string>
}

/** Rasgos de infra del proyecto, con la misma extracción que se usó en el catálogo. */
export function projectInfra(dir: string): ProjectInfra {
  const fp = scan(dir)
  let rootFiles: string[] = []
  try {
    rootFiles = readdirSync(dir)
  } catch {
    /* carpeta inexistente */
  }
  const files: Record<string, string> = {}
  for (const f of rootFiles.filter((f) => CONFIG_FILE.test(f))) {
    try {
      files[f] = readFileSync(join(dir, f), 'utf8').slice(0, 20_000)
    } catch {
      /* ilegible */
    }
  }
  const stack = [FW_OF[fp.framework], ...fp.deps.map((d) => SERVER_DEPS[d])].filter((x): x is string => !!x)
  const all = extractFeatures({ rootFiles, deps: fp.deps, stack, files })
  // .env.example es una plantilla: suele declarar opciones que nadie activó (p. ej. «Donaciones (opcional)»).
  // Un rasgo que SOLO sale de ahí se cuenta si el código usa alguna de sus variables.
  const envFiles = Object.keys(files).filter((f) => /\.env|env\./i.test(f))
  const sinEnv = new Set(extractFeatures({ rootFiles, deps: fp.deps, stack, files: Object.fromEntries(Object.entries(files).filter(([f]) => !envFiles.includes(f))) }).features)
  const sinUsar: Record<string, string[]> = {}
  const envOnly = all.features.filter((f) => !sinEnv.has(f) && /\.env|env\./i.test(all.evidence[f] ?? ''))
  if (envOnly.length) {
    const vars = new Map<string, string[]>()
    for (const f of envFiles) for (const [feat, ks] of envFeatureVars(files[f]!)) vars.set(feat, [...new Set([...(vars.get(feat) ?? []), ...ks])])
    const code = codeText(dir)
    for (const f of envOnly) {
      const ks = vars.get(f) ?? []
      const used = ks.filter((k) => code.includes(k))
      if (ks.length && !used.length) sinUsar[f] = ks
      // la explicación nombra la variable que el código usa de verdad, no la primera del archivo
      else if (used.length) all.evidence[f] = `${envFiles[0]}: ${used[0]} (usada en el código)`
    }
  }
  // Supabase trae Postgres y login: si Supabase no se usa, tampoco lo que vino con él
  if (sinUsar['svc:supabase']) for (const f of ['svc:postgres', 'svc:auth']) if (all.evidence[f] === all.evidence['svc:supabase']) sinUsar[f] = sinUsar['svc:supabase']!
  const features = all.features.filter((f) => !sinUsar[f])
  const evidence = Object.fromEntries(Object.entries(all.evidence).filter(([f]) => !sinUsar[f]))
  const fw = features.find((f) => f.startsWith('fw:'))?.slice(3)
  const family = (fw && FAMILY[fw]) || 'otro'
  const svc = (s: string) => features.includes(`svc:${s}`)
  const traits = new Set<string>()
  const server = family === 'nextjs' || family === 'node-api' || family === 'js-ssr' || stack.some((s) => Object.values(SERVER_DEPS).includes(s)) || rootFiles.some((f) => /^(server|backend|api)$/.test(f))
  if (server) traits.add('servidor')
  if (['postgres', 'mysql', 'mongodb', 'sqlite', 'supabase'].some(svc)) traits.add('db')
  if (features.includes('host:vps')) traits.add('docker')
  if (svc('realtime')) traits.add('tiempo-real')
  if (svc('s3')) traits.add('muchos-archivos')
  if (fw) traits.add(fw === 'nextjs' ? 'nextjs' : fw)
  if (!server && !traits.has('docker') && family === 'js-static') traits.add('estatica')
  return { features, evidence, sinUsar, family, traits }
}

const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|astro|py|rs|go|rb|php|java|kt|cs|ex|exs|toml|ya?ml)$/

/** Texto del código del proyecto (sin node_modules, salidas de build ni .env*), para ver qué variables usa. */
function codeText(dir: string): string {
  const parts: string[] = []
  let size = 0
  for (const f of walk(dir, 6000)) {
    // sin pruebas ni código archivado (`_apartado/`, `legacy/`, `archive/`…): lo que cuenta es lo que corre
    const rel = f.slice(dir.length)
    if (!CODE_EXT.test(f) || /(^|\/)\.env/.test(rel) || /\.(test|spec)\.\w+$/.test(rel) || /\/(_[^/]+|legacy|archive|archived|deprecated|old)\//i.test(rel)) continue
    try {
      const t = readFileSync(f, 'utf8')
      if (t.length > 400_000) continue
      parts.push(t)
      size += t.length
      if (size > 60_000_000) break
    } catch {
      /* ilegible */
    }
  }
  return parts.join('\n')
}

export interface InfraPick {
  arquetipo: Arquetipo
  score: number
  /** servicios que tu app necesita (núcleo) y que el arquetipo no trae: igual se suman al precio */
  faltan: string[]
  precio: Price
  mcp: string[]
  consejos: string[]
}

const jaccard = (a: string[], b: string[]) => {
  const u = new Set([...a, ...b])
  return u.size ? a.filter((x) => b.includes(x)).length / u.size : 1
}

export function recommend(dir: string, data: InfraData, o: { limit?: number } = {}): { project: ProjectInfra; picks: InfraPick[]; probadas: { receta: Receta; calza: string[] }[] } {
  const project = projectInfra(dir)
  const core = project.features.filter((f) => CORE.has(f))
  const hosts = project.features.filter((f) => f.startsWith('host:')).map((f) => f.slice(5))
  // arquetipos chicos (3–4 apps, de hostings poco usados) solo si el proyecto ya usa ese hosting
  const scored = data.arquetipos.filter((a) => a.apps >= 5 || hosts.includes(a.host)).map((a) => {
    let s = jaccard(core, a.servicios) * 50
    const faltan = core.filter((c) => !a.servicios.includes(c))
    s -= faltan.length * 15
    s -= a.servicios.filter((c) => !core.includes(c)).length * 6
    if (a.familia === project.family) s += 20
    // otro lenguaje de backend (PHP para una app en Node): mismo hosting quizá, pero no es «como tu app»
    else if (a.familia !== 'otro' && project.family !== 'otro') s -= 12
    if (hosts.includes(a.host)) s += 25
    if (project.traits.has('estatica') && (a.host === 'vps' || a.host === 'k8s')) s -= 15
    if (project.traits.has('tiempo-real') && ['vercel', 'netlify'].includes(a.host)) s -= 10
    s += Math.log10(a.apps + 1) * 3
    const feats = [...new Set([...project.features.filter((f) => f.startsWith('svc:') || f.startsWith('cf:')), ...a.servicios])]
    const precio = priceOf(a.host, feats, data.precios)
    // a igualdad de calce, la más barata (escala media de la variante administrada)
    s -= precio.administrada.total[1] / 4
    return { a, s, faltan, feats, precio }
  })
  scored.sort((x, y) => y.s - x.s || y.a.apps - x.a.apps)
  // un arquetipo por hosting: 3 opciones distintas de verdad
  const seen = new Set<string>()
  const picks: InfraPick[] = []
  for (const { a, s, faltan, feats, precio } of scored) {
    if (seen.has(a.host)) continue
    seen.add(a.host)
    const pieces = [`host:${a.host}`, ...feats]
    const mcp = [...new Set(pieces.flatMap((p) => data.porPieza[p] ?? []))].filter((id) => data.mcp[id])
    const consejos = data.recetas
      .filter((r) => r.catalogo.includes(a.host === 'vps' ? 'docker' : a.host) && recetaCalza(r, project.traits) && r.para.some((t) => project.traits.has(t)))
      .flatMap((r) => r.trampas ?? [])
      .slice(0, 2)
    picks.push({ arquetipo: a, score: s, faltan, precio, mcp, consejos })
    if (picks.length >= (o.limit ?? 3)) break
  }
  // recetas probadas (curadas a mano, como la de contenido) que calzan de verdad: 3+ rasgos y nada de lo que evitan
  const probadas = data.recetas
    .filter((r) => recetaCalza(r, project.traits) && r.para.filter((t) => project.traits.has(t)).length >= 3)
    .map((r) => ({ receta: r, calza: r.para.filter((t) => project.traits.has(t)) }))
    .sort((a, b) => b.calza.length - a.calza.length)
    .slice(0, 1)
  return { project, picks, probadas }
}

const money = (t: [number, number, number]) => `US$ ${t.join(' / ')}`
const label = (f: string) => SVC_LABEL[f] ?? f.replace(/^(svc|cf):/, '')

export function formatInfra(dir: string, data: InfraData, res: ReturnType<typeof recommend>): string {
  const p = res.project
  const needs = p.features.filter((f) => f.startsWith('svc:') || f.startsWith('cf:'))
  const unused = Object.entries(p.sinUsar)
  const lines = [`Infra para ${dir}`, ...(unused.length ? [`En .env.example pero sin usar en el código (no se cuentan): ${unused.map(([f, ks]) => `${label(f)} (${ks.slice(0, 2).join(', ')})`).join('; ')}`] : []), needs.length ? `Tu app usa: ${needs.map((f) => `${label(f)} (${p.evidence[f]})`).join('; ')}` : 'No encontré servicios (base de datos, colas, archivos…): se trata como app sin backend propio.']
  if (!res.picks.length) lines.push('No hay arquetipos cargados: corre «pnpm --filter @tgh/catalog exec tsx src/infra-cluster.ts».')
  res.picks.forEach((pk, k) => {
    const a = pk.arquetipo
    lines.push('', `${k + 1}. ${a.nombre} — como ${a.apps} apps del catálogo (p. ej. ${a.ejemplos.slice(0, 3).map((e) => e.repo).join(', ')})`)
    if (pk.faltan.length) lines.push(`   Además necesitas: ${pk.faltan.map(label).join(', ')} (ya sumado al precio)`)
    const admin = pk.precio.administrada
    lines.push(`   Administrada: ${money(admin.total)} al mes (${admin.lineas.map((l) => l.pieza).join(' + ')})${pk.precio.estimado ? ' · parte estimada' : ''}`)
    lines.push(`   En un VPS:    ${money(pk.precio.vps.total)} al mes (${pk.precio.vps.lineas.map((l) => l.pieza).join(' + ')})`)
    if (pk.mcp.length) lines.push(`   MCP: ${pk.mcp.map((id) => `${data.mcp[id]!.nombre} (${data.mcp[id]!.tipo === 'remote' ? 'remoto' : 'local'}${data.mcp[id]!.verificado ? '' : ', sin verificar'})`).join(', ')}`)
    for (const c of pk.consejos) lines.push(`   Ojo: ${c}`)
  })
  for (const { receta: r, calza } of res.probadas) {
    lines.push('', `Receta probada: ${r.nombre} — US$ ${r.precio.prototipo} / ${r.precio.medio} / ${r.precio.alto} al mes (calza: ${calza.join(', ')})`, `   ${r.sirve_para.trim()}`)
    if (r.trampas?.length) lines.push(`   Ojo: ${r.trampas[0]}`)
  }
  lines.push('', '(prototipo / ~25 mil / ~250 mil visitas al mes)', `Precios aproximados al ${data.revisado}; fuentes en data/infra/precios.yml. Conectar los MCP: puzel infra --mcp claude|opencode|codex [--write]`)
  return clip(lines.join('\n'))
}

/** Una línea para `puzel mapa`. */
export function infraLine(dir: string, data: InfraData = loadInfraData()): string | null {
  const best = recommend(dir, data, { limit: 1 }).picks[0]
  if (!best) return null
  const t = best.precio.administrada.total
  return `Infra sugerida: ${HOST_LABEL[best.arquetipo.host] ?? best.arquetipo.host} (~US$${t[0]}–${t[1]}/mes) · detalle y MCP en «puzel infra»`
}

export type Agent = 'claude' | 'opencode' | 'codex'

/** Cómo conectar cada MCP a un agente: comandos para copiar y, para Claude Code/OpenCode, el bloque de config. */
export function mcpSetup(ids: string[], data: InfraData, agent: Agent): { lines: string[]; claude: Record<string, unknown>; opencode: Record<string, unknown> } {
  const lines: string[] = []
  const claude: Record<string, unknown> = {}
  const opencode: Record<string, unknown> = {}
  for (const id of ids) {
    const m = data.mcp[id]
    if (!m) continue
    const note = `${m.nombre} — ${m.auth}${m.verificado ? '' : ' · SIN VERIFICAR: confírmalo en ' + m.fuente}`
    if (m.tipo === 'remote') {
      const hdr = Object.entries(m.header ?? {})
      claude[id] = { type: 'http', url: m.url, ...(hdr.length ? { headers: m.header } : {}) }
      opencode[id] = { type: 'remote', url: m.url, enabled: true, ...(hdr.length ? { headers: m.header } : {}) }
      if (agent === 'claude') lines.push(`# ${note}`, `claude mcp add --transport http ${id} ${m.url}${hdr.map(([k, v]) => ` --header "${k}: ${v.replace(/\$\{(\w+)\}/g, '$$$1')}"`).join('')}`)
      if (agent === 'codex') lines.push(`# ${note}`, `# en ~/.codex/config.toml:`, `[mcp_servers.${id}]`, `url = "${m.url}"`, ...(hdr.length ? [`# encabezado ${hdr[0]![0]}: usa la variable de entorno, no la escribas aquí`] : []))
    } else {
      const [cmd, ...args] = m.comando!
      const env = Object.fromEntries((m.env ?? []).map((e) => [e, `\${${e}}`]))
      claude[id] = { command: cmd, args, ...(m.env?.length ? { env } : {}) }
      opencode[id] = { type: 'local', command: m.comando, enabled: true, ...(m.env?.length ? { environment: env } : {}) }
      if (agent === 'claude') lines.push(`# ${note}`, `claude mcp add ${id}${(m.env ?? []).map((e) => ` -e ${e}=$${e}`).join('')} -- ${m.comando!.join(' ')}`)
      if (agent === 'codex') lines.push(`# ${note}`, `codex mcp add ${id}${(m.env ?? []).map((e) => ` --env ${e}=$${e}`).join('')} -- ${m.comando!.join(' ')}`)
    }
    if (agent === 'opencode') lines.push(`# ${note}`)
  }
  if (agent === 'opencode' && ids.length) lines.push('# en opencode.json, dentro de "mcp":', JSON.stringify(opencode, null, 2))
  return { lines, claude, opencode }
}

/**
 * Escribe los MCP en la config del proyecto (`.mcp.json` para Claude Code, `opencode.json` para OpenCode), sin pisar
 * lo que haya. Las claves quedan como ${VARIABLE} (nunca se escriben secretos). Codex usa su config global: solo
 * se imprimen los comandos.
 */
export function writeMcp(dir: string, agent: Agent, setup: ReturnType<typeof mcpSetup>): string | null {
  const file = agent === 'claude' ? '.mcp.json' : agent === 'opencode' ? 'opencode.json' : null
  if (!file) return null
  const abs = safeTarget(dir, file)
  const next =
    agent === 'claude'
      ? mergeJson(abs, (c) => ({ ...c, mcpServers: { ...((c.mcpServers as object) ?? {}), ...setup.claude } }))
      : mergeJson(abs, (c) => ({ $schema: 'https://opencode.ai/config.json', ...c, mcp: { ...((c.mcp as object) ?? {}), ...setup.opencode } }))
  writeFileSync(abs, next)
  return file
}
