/**
 * DISCOVER — junta candidatos (owner/repo) desde varias fuentes y los guarda en .cache/discovered.json.
 *   pnpm --filter @puzel/catalog discover [--limit N] [--only selfhosted,search,lists,curated,examples] [--merge]
 * --merge: parte de los candidatos de la corrida anterior (útil con --only para sumar una fuente sin perder el resto).
 * Los ejemplos oficiales de monorepos (next.js, expo, supabase) van a data/apps/examples.json, no al índice de repos.
 * Nada se descarga a disco salvo la caché compacta (.cache/discovered.json).
 */
import { mkdirSync } from 'node:fs'
import { EXAMPLE_SOURCES, exampleRows, parseSelfhostedYaml, splitDates, splitStars } from '../src/discover-utils'
import { fetchReadme, ghGraphql, githubToken, type GqlResult } from '../src/github'
import type { ExampleRow, ExamplesFile } from '../src/index-format'
import { extractRepoLinks } from '../src/markdown'
import { CACHE_DIR, P, log, parseArgs, readJson, writeJson } from '../src/paths'
import type { SourceName } from '../src/schema'
import type { DiscoveredFile, DiscoveredRepo } from '../src/cache-types'
import { TOP_SEED } from '../src/top-seed'
import { MAX_INACTIVE_DAYS, MIN_STARS } from '../src/score'

const repos = new Map<string, DiscoveredRepo>()
const perSource: Record<string, number> = {}

function add(fullName: string, source: SourceName, tags?: string[]) {
  const key = fullName.toLowerCase()
  let r = repos.get(key)
  if (!r) repos.set(key, (r = { repo: fullName, sources: [] }))
  if (!r.sources.includes(source)) {
    r.sources.push(source)
    perSource[source] = (perSource[source] ?? 0) + 1
  }
  if (tags?.length) r.tags = [...new Set([...(r.tags ?? []), ...tags])]
}

// ───────────────────────── awesome-selfhosted-data ─────────────────────────
/**
 * Lee software/*.yml vía GraphQL (lista del árbol + blobs por lotes de 100 alias): sin bajar tarballs
 * ni escribir archivos; todo se procesa en memoria.
 */
async function fromSelfhosted() {
  const repo = { owner: 'awesome-selfhosted', name: 'awesome-selfhosted-data', ref: 'master' }
  const tree = await ghGraphql<{ repository: { object: { entries: { name: string }[] } | null } | null }>(
    `query { repository(owner: "${repo.owner}", name: "${repo.name}") { object(expression: "${repo.ref}:software") { ... on Tree { entries { name } } } } }`,
    {},
    { log },
  )
  const names = (tree.data?.repository?.object?.entries ?? []).map((e) => e.name).filter((n) => /^[\w.+-]+\.ya?ml$/.test(n))
  let n = 0
  for (let i = 0; i < names.length; i += 100) {
    const chunk = names.slice(i, i + 100)
    const q = `query { repository(owner: "${repo.owner}", name: "${repo.name}") { ${chunk
      .map((f, j) => `f${j}: object(expression: ${JSON.stringify(`${repo.ref}:software/${f}`)}) { ... on Blob { text } }`)
      .join('\n')} } }`
    const res = await ghGraphql<{ repository: Record<string, { text?: string } | null> | null }>(q, {}, { log })
    for (let j = 0; j < chunk.length; j++) {
      const text = res.data?.repository?.[`f${j}`]?.text
      const p = text ? parseSelfhostedYaml(text) : null
      if (!p) continue
      add(p.repo, 'awesome-selfhosted', p.tags)
      n++
    }
  }
  log(`  awesome-selfhosted: ${n} repos en GitHub (de ${names.length} entradas)`)
}

// ───────────────────────── listas markdown (awesome-*) ─────────────────────────
interface MdList {
  source: SourceName
  repo: string
  /** Solo links bajo encabezados que matcheen (si se omite: todo el README). */
  sections?: RegExp
  /** Excluir encabezados que matcheen. */
  skip?: RegExp
}

const MD_LISTS: MdList[] = [
  { source: 'awesome-react-native', repo: 'jondot/awesome-react-native', sections: /starters|boilerplates|open source apps/i },
  { source: 'awesome-flutter', repo: 'Solido/awesome-flutter', sections: /^templates$|^clone$|open source apps|^top$|demonstrations/i, skip: /premium/i },
  { source: 'awesome-saas-boilerplates', repo: 'xcomptek/awesome-saas-boilerplates' },
  { source: 'awesome-saas-boilerplates', repo: 'tyaga001/awesome-saas-boilerplates-and-starter-kits', sections: /featured|categories|next|react|vue|laravel|node|python|django|go|\.net|java|svelte|remix|ionic|other/i },
  { source: 'awesome-electron', repo: 'sindresorhus/awesome-electron', sections: /^open source$|^samples$|^boilerplates$/i },
  { source: 'awesome-tauri', repo: 'tauri-apps/awesome-tauri', sections: /templates|applications|apps/i },
  { source: 'awesome-nextjs', repo: 'unicodeveloper/awesome-nextjs', sections: /boilerplates|^apps$|projects/i },
  { source: 'awesome-vue', repo: 'vuejs/awesome-vue', sections: /^open source$|admin template|official examples|^examples$/i },
  { source: 'awesome-sveltekit', repo: 'janosh/awesome-sveltekit', sections: /sites/i },
  { source: 'open-source-ios-apps', repo: 'dkhamsing/open-source-ios-apps', skip: /bonus|thanks|contact|^contributing|^license/i },
  { source: 'awesome-react-native', repo: 'ReactNativeNews/React-Native-Apps', skip: /contribut|license|sponsor/i },
  { source: 'awesome-flutter', repo: 'tortuvshin/open-source-flutter-apps', skip: /contribut|license|sponsor/i },
  { source: 'awesome-saas-boilerplates', repo: 'EinGuterWaran/awesome-opensource-boilerplates', skip: /contribut|license|sponsor/i },
]

async function fromMdLists() {
  for (const l of MD_LISTS) {
    const md = await fetchReadme(l.repo).catch(() => null)
    if (!md) {
      log(`  ⚠ ${l.repo}: README no disponible`)
      continue
    }
    const links = extractRepoLinks(md, l.sections, l.skip).filter((r) => r.toLowerCase() !== l.repo.toLowerCase() && !/\/awesome/i.test(r))
    for (const r of links) add(r, l.source)
    log(`  ${l.source} (${l.repo}): ${links.length}`)
  }
}

// ───────────────────────── GitHub search (GraphQL, segmentado) ─────────────────────────
const SEARCH_TOPICS = [
  'template', 'boilerplate', 'starter-kit', 'starter', 'saas-starter', 'saas-boilerplate', 'saas-template', 'nextjs-template', 'nextjs-starter', 'nextjs-boilerplate',
  'react-template', 'react-boilerplate', 'vue-template', 'react-native-template', 'react-native-boilerplate', 'expo-template', 'flutter-template', 'flutter-app',
  'self-hosted', 'selfhosted', 'open-source-alternative', 'dashboard-template', 'admin-template', 'admin-dashboard', 'landing-page-template', 'react-native-app',
  'realworld', 'todomvc', 'sveltekit-template', 'nuxt-template', 'laravel-template', 'django-template', 'rails-template', 'electron-app', 'tauri-app', 'expo-app',
  // ampliación (fase A): más plantillas y apps completas por ecosistema
  'starter-template', 'project-template', 'saas', 'nextjs-saas', 'saas-kit', 'fullstack-template', 'turborepo', 't3-stack', 'mern-stack', 'remix-template',
  'astro-template', 'vite-template', 'express-boilerplate', 'fastapi-template', 'nestjs-boilerplate', 'expo', 'flutter-apps', 'flutter-template-app', 'tauri', 'electron',
  'open-source-app', 'pwa', 'shadcn-ui', 'supabase', 'pocketbase', 'homelab', 'docker-compose', 'admin-panel', 'ecommerce', 'cms',
]
const TEMPLATE_LANGS = ['TypeScript', 'JavaScript', 'Vue', 'Svelte', 'Dart', 'Python', 'PHP', 'Ruby', 'Go', 'Kotlin', 'Swift', 'Astro', 'HTML', 'Rust', 'Elixir', 'C#']

const SEARCH_Q = `query($q:String!,$after:String){ rateLimit{remaining resetAt cost}
  search(query:$q,type:REPOSITORY,first:100,after:$after){ repositoryCount pageInfo{hasNextPage endCursor}
    nodes{ ... on Repository { nameWithOwner } } } }`

interface SearchData {
  rateLimit: { remaining: number; resetAt: string; cost: number }
  search: { repositoryCount: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: ({ nameWithOwner?: string } | null)[] }
}

let searchCalls = 0
let truncated = 0
/**
 * Búsqueda segmentada para esquivar el tope de 1.000 resultados: primero parte el rango de estrellas
 * (escala log); si un rango de 1 estrella sigue pasando el tope, parte por fecha de creación.
 */
async function searchAll(base: string, lo: number, hi: number, onRepo: (r: string) => void, limit: number, created?: [string, string]): Promise<number> {
  const q = `${base} stars:${lo}..${hi}${created ? ` created:${created[0]}..${created[1]}` : ''}`
  let after: string | null = null
  let got = 0
  for (let page = 0; page < 10; page++) {
    searchCalls++
    const res: GqlResult<SearchData> = await ghGraphql<SearchData>(SEARCH_Q, { q, after }, { log })
    if (!res.data) break
    const s = res.data.search
    if (page === 0 && s.repositoryCount > 1000) {
      const byStars = created ? null : splitStars(lo, hi)
      if (byStars) {
        let n = 0
        for (const [a, b] of byStars) n += await searchAll(base, a, b, onRepo, limit)
        return n
      }
      const byDate = splitDates(created?.[0] ?? '2008-01-01', created?.[1] ?? new Date().toISOString().slice(0, 10))
      if (byDate) {
        let n = 0
        for (const r of byDate) n += await searchAll(base, lo, hi, onRepo, limit, r)
        return n
      }
      truncated++
    }
    for (const n of s.nodes)
      if (n?.nameWithOwner) {
        onRepo(n.nameWithOwner)
        got++
      }
    if (res.data.rateLimit.remaining < 200) {
      const w = new Date(res.data.rateLimit.resetAt).getTime() - Date.now() + 2000
      log(`  ⏸ rate limit GraphQL bajo; esperando ${Math.round(w / 1000)}s`)
      await new Promise((r) => setTimeout(r, Math.max(1000, w)))
    }
    if (!s.pageInfo.hasNextPage || repos.size >= limit) break
    after = s.pageInfo.endCursor
  }
  return got
}

async function fromSearch(limit: number) {
  const cutoff = new Date(Date.now() - MAX_INACTIVE_DAYS * 86_400_000).toISOString().slice(0, 10)
  const common = `archived:false fork:false is:public pushed:>=${cutoff}`
  const queries: { q: string; src: SourceName }[] = []
  for (const t of SEARCH_TOPICS) {
    queries.push({ q: `topic:${t} ${common}`, src: t === 'realworld' ? 'realworld' : t === 'todomvc' ? 'todomvc' : 'github-search' })
  }
  for (const lang of TEMPLATE_LANGS) queries.push({ q: `template:true language:"${lang}" ${common}`, src: 'github-search' })
  queries.push({ q: `realworld in:name ${common}`, src: 'realworld' })
  for (const { q, src } of queries) {
    if (repos.size >= limit) break
    const before = repos.size
    const n = await searchAll(q, MIN_STARS, 1_000_000, (r) => add(r, src), limit)
    log(`  search «${q.replace(common, '').trim()}»: ${n} resultados, +${repos.size - before} nuevos (total ${repos.size})`)
  }
  log(`  (llamadas de búsqueda GraphQL: ${searchCalls}; segmentos aún truncados a 1.000: ${truncated})`)
}

// ───────────────────────── curados / ejemplos oficiales ─────────────────────────
const CURATED: { repo: string; src: SourceName }[] = [
  { repo: 'vercel/examples', src: 'official-examples' },
  { repo: 'expo/examples', src: 'official-examples' },
  { repo: 'supabase-community/supabase-examples', src: 'official-examples' },
  { repo: 'refinedev/refine', src: 'official-examples' },
  { repo: 'tastejs/todomvc', src: 'todomvc' },
  { repo: 'gothinkster/realworld', src: 'realworld' },
  { repo: 'wasp-lang/open-saas', src: 'curated' },
  { repo: 't3-oss/create-t3-app', src: 'curated' },
  { repo: 'satnaing/shadcn-admin', src: 'curated' },
  { repo: 'haydenbleasel/next-forge', src: 'curated' },
  { repo: 'shadcn-ui/taxonomy', src: 'curated' },
  { repo: 'shadcn-ui/next-template', src: 'curated' },
  { repo: 'Kiranism/next-shadcn-dashboard-starter', src: 'curated' },
  { repo: 'arhamkhnz/next-shadcn-admin-dashboard', src: 'curated' },
  { repo: 'nextjs/saas-starter', src: 'curated' },
  { repo: 'vercel/nextjs-postgres-auth-starter', src: 'official-examples' },
  { repo: 'vercel/ai-chatbot', src: 'official-examples' },
  { repo: 'vercel/commerce', src: 'official-examples' },
  { repo: 'vercel/platforms', src: 'official-examples' },
  { repo: 'supabase/supabase', src: 'curated' },
  { repo: 'gothinkster/react-redux-realworld-example-app', src: 'realworld' },
  { repo: 'gothinkster/angular-realworld-example-app', src: 'realworld' },
  { repo: 'gothinkster/vue-realworld-example-app', src: 'realworld' },
  { repo: 'gothinkster/node-express-realworld-example-app', src: 'realworld' },
  { repo: 'khaledosman/react-redux-realworld-example-app', src: 'realworld' },
  { repo: 'mutoe/vue3-realworld-example-app', src: 'realworld' },
  { repo: 'sveltejs/realworld', src: 'realworld' },
  { repo: 'TonyMckes/conduit-realworld-example-app', src: 'realworld' },
  { repo: 'yukicountry/realworld-nextjs-rsc', src: 'realworld' },
]

// ───────────────────────── ejemplos oficiales en monorepos ─────────────────────────
/** next.js/examples, expo/examples, supabase/examples → data/apps/examples.json (una fila por carpeta). */
async function fromExamples(): Promise<ExamplesFile> {
  const rows: ExampleRow[] = []
  const perRepo: Record<string, number> = {}
  const now = new Date().toISOString()
  type TreeNode = { name: string; type: string; object?: { entries?: TreeNode[] } | null }
  for (const src of EXAMPLE_SOURCES) {
    const [owner, name] = src.repo.split('/') as [string, string]
    const inner = src.depth === 2 ? ' object { ... on Tree { entries { name type } } }' : ''
    const q = `query { repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { object(expression: ${JSON.stringify(`${src.ref}:${src.dir}`)}) { ... on Tree { entries { name type${inner} } } } } }`
    const res = await ghGraphql<{ repository: { object: { entries: TreeNode[] } | null } | null }>(q, {}, { log })
    const top = (res.data?.repository?.object?.entries ?? []).filter((e) => e.type === 'tree')
    const prefix = src.dir ? `${src.dir}/` : ''
    const dirs =
      src.depth === 1
        ? top.map((e) => ({ path: `${prefix}${e.name}` }))
        : top.flatMap((c) => (c.object?.entries ?? []).filter((e) => e.type === 'tree').map((e) => ({ path: `${prefix}${c.name}/${e.name}` })))
    const r = exampleRows(src, dirs, now)
    perRepo[src.repo] = r.length
    rows.push(...r)
    log(`  ejemplos ${src.repo}/${src.dir}: ${r.length}`)
  }
  return { v: 1, generatedAt: now, perRepo, rows }
}

async function main() {
  const { flags } = parseArgs()
  const limit = flags.limit ? Number(flags.limit) : Infinity
  const only = typeof flags.only === 'string' ? new Set(flags.only.split(',')) : null
  const want = (s: string) => !only || only.has(s)
  if (!githubToken()) throw new Error('Falta token de GitHub (CATALOG_TOKEN/GITHUB_TOKEN o `gh auth login`).')
  mkdirSync(CACHE_DIR, { recursive: true })
  const t0 = Date.now()
  log('▶ discover')
  if (flags.merge) {
    const prev = readJson<DiscoveredFile | null>(P.discovered, null)
    for (const r of Object.values(prev?.repos ?? {})) for (const src of r.sources) add(r.repo, src, r.tags)
    log(`  (merge) ${repos.size} candidatos previos`)
  }
  for (const t of TOP_SEED) add(t.repo, 'top')
  if (want('curated')) for (const c of CURATED) add(c.repo, c.src)
  if (want('selfhosted')) await fromSelfhosted()
  if (want('lists')) await fromMdLists()
  if (want('search')) await fromSearch(limit)
  if (want('examples')) {
    const ex = await fromExamples()
    // Se guarda solo si se obtuvo algo (un fallo de red no borra el archivo anterior).
    if (ex.rows.length) writeJson(P.examples, ex, true)
  }
  const out: DiscoveredFile = { generatedAt: new Date().toISOString(), perSource, repos: Object.fromEntries(repos) }
  writeJson(P.discovered, out)
  log(`✔ discover: ${repos.size} candidatos únicos en ${Math.round((Date.now() - t0) / 1000)}s`)
  log('  por fuente:', JSON.stringify(perSource))
}

main().catch((e) => {
    console.error(e)
    process.exit(1)
})
