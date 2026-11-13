/**
 * DISCOVER — junta candidatos (owner/repo) desde varias fuentes y los guarda en .cache/discovered.json.
 *   pnpm --filter @tgh/catalog discover [--limit N] [--only selfhosted,search,lists,curated]
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { fetchReadme, ghGraphql, githubToken, type GqlResult, parseGithubRepo } from '../src/github'
import { extractRepoLinks } from '../src/markdown'
import { CACHE_DIR, P, log, parseArgs, writeJson } from '../src/paths'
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
async function fromSelfhosted() {
  const dir = join(CACHE_DIR, 'raw', 'awesome-selfhosted-data')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const tgz = join(CACHE_DIR, 'raw', 'awesome-selfhosted-data.tar.gz')
  const res = await fetch('https://codeload.github.com/awesome-selfhosted/awesome-selfhosted-data/tar.gz/refs/heads/master')
  if (!res.ok) throw new Error(`awesome-selfhosted-data: ${res.status}`)
  writeFileSync(tgz, Buffer.from(await res.arrayBuffer()))
  // Solo extraemos software/*.yml (datos, no código).
  execFileSync('tar', ['-xzf', tgz, '-C', dir, '--strip-components=1', '--wildcards', '*/software/*.yml'])
  const sw = join(dir, 'software')
  let n = 0
  for (const f of readdirSync(sw)) {
    if (!f.endsWith('.yml')) continue
    try {
      const doc = parseYaml(readFileSync(join(sw, f), 'utf8')) as { source_code_url?: string; tags?: string[]; archived?: boolean }
      const full = doc.source_code_url ? parseGithubRepo(doc.source_code_url) : null
      if (!full) continue
      add(full, 'awesome-selfhosted', doc.tags)
      n++
    } catch {
      /* YAML inválido: se ignora */
    }
  }
  log(`  awesome-selfhosted: ${n} repos en GitHub`)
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
async function searchAll(base: string, lo: number, hi: number, onRepo: (r: string) => void, limit: number): Promise<number> {
  const q = `${base} stars:${lo}..${hi}`
  let after: string | null = null
  let got = 0
  for (let page = 0; page < 10; page++) {
    searchCalls++
    const res: GqlResult<SearchData> = await ghGraphql<SearchData>(SEARCH_Q, { q, after }, { log })
    if (!res.data) break
    const s = res.data.search
    if (page === 0 && s.repositoryCount > 1000 && hi - lo > 1) {
      // Partir el rango de estrellas (escala log) para esquivar el tope de 1000.
      const mid = Math.max(lo + 1, Math.floor(Math.sqrt(lo * hi)))
      const a = await searchAll(base, lo, mid, onRepo, limit)
      const b = await searchAll(base, mid + 1, hi, onRepo, limit)
      return a + b
    }
    for (const n of s.nodes) if (n?.nameWithOwner) {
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
  log(`  (llamadas de búsqueda GraphQL: ${searchCalls})`)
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

async function main() {
  const { flags } = parseArgs()
  const limit = flags.limit ? Number(flags.limit) : Infinity
  const only = typeof flags.only === 'string' ? new Set(flags.only.split(',')) : null
  const want = (s: string) => !only || only.has(s)
  if (!githubToken()) throw new Error('Falta token de GitHub (CATALOG_TOKEN/GITHUB_TOKEN o `gh auth login`).')
  mkdirSync(CACHE_DIR, { recursive: true })
  const t0 = Date.now()
  log('▶ discover')
  for (const t of TOP_SEED) add(t.repo, 'top')
  if (want('curated')) for (const c of CURATED) add(c.repo, c.src)
  if (want('selfhosted')) await fromSelfhosted()
  if (want('lists')) await fromMdLists()
  if (want('search')) await fromSearch(limit)
  const out: DiscoveredFile = { generatedAt: new Date().toISOString(), perSource, repos: Object.fromEntries(repos) }
  writeJson(P.discovered, out)
  log(`✔ discover: ${repos.size} candidatos únicos en ${Math.round((Date.now() - t0) / 1000)}s`)
  log('  por fuente:', JSON.stringify(perSource))
}

main().catch((e) => {
    console.error(e)
    process.exit(1)
})
