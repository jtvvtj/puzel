import { execFileSync } from 'node:child_process'

let cachedToken: string | null | undefined

/** Token: CATALOG_TOKEN → GITHUB_TOKEN → GH_TOKEN → `gh auth token`. Nunca se escribe a disco. */
export function githubToken(): string | null {
  if (cachedToken !== undefined) return cachedToken
  const env = process.env.CATALOG_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (env) return (cachedToken = env.trim())
  try {
    cachedToken = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null
  } catch {
    cachedToken = null
  }
  return cachedToken
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const UA = 'puzel-catalog/0.1 (+https://github.com)'

function headers(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { 'User-Agent': UA, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...extra }
  const t = githubToken()
  if (t) h.Authorization = `Bearer ${t}`
  return h
}

/** Espera sugerida (ms) según cabeceras de rate limit de GitHub. */
function waitFromHeaders(res: Response, attempt: number): number {
  const retryAfter = res.headers.get('retry-after')
  if (retryAfter) return (Number(retryAfter) || 30) * 1000 + 500
  const remaining = res.headers.get('x-ratelimit-remaining')
  const reset = res.headers.get('x-ratelimit-reset')
  if (remaining === '0' && reset) return Math.max(1000, Number(reset) * 1000 - Date.now() + 1500)
  return Math.min(120_000, 2000 * 2 ** attempt) + Math.random() * 1000
}

export interface FetchOpts {
  retries?: number
  /** Reintentos ante 5xx/timeouts (por defecto = retries). Bajo → el llamador parte el lote antes. */
  serverRetries?: number
  log?: (m: string) => void
  accept?: string
}

/** GET a la API REST con reintentos/backoff. Devuelve null en 404/451. */
export async function ghRest<T>(path: string, opts: FetchOpts = {}): Promise<{ data: T; res: Response } | null> {
  const url = path.startsWith('http') ? path : `https://api.github.com${path}`
  const retries = opts.retries ?? 6
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch(url, { headers: headers(opts.accept ? { Accept: opts.accept } : {}) })
    } catch (e) {
      if (attempt >= retries) throw e
      await sleep(2000 * 2 ** attempt)
      continue
    }
    if (res.status === 404 || res.status === 451 || res.status === 409) return null
    if (res.ok) return { data: (await res.json()) as T, res }
    if ((res.status === 403 || res.status === 429 || res.status >= 500) && attempt < retries) {
      const w = waitFromHeaders(res, attempt)
      opts.log?.(`  ↻ REST ${res.status} en ${path.slice(0, 80)} — esperando ${Math.round(w / 1000)}s`)
      await sleep(w)
      continue
    }
    throw new Error(`GitHub REST ${res.status} ${path}: ${(await res.text()).slice(0, 300)}`)
  }
}

export interface GqlResult<T> {
  data: T | null
  errors?: { type?: string; message: string; path?: (string | number)[] }[]
}

/**
 * POST GraphQL con reintentos. Los errores parciales (NOT_FOUND de un alias) se devuelven
 * en `errors` sin lanzar; los de rate limit esperan y reintentan.
 */
export async function ghGraphql<T>(query: string, variables: Record<string, unknown> = {}, opts: FetchOpts = {}): Promise<GqlResult<T>> {
  const retries = opts.retries ?? 7
  const serverRetries = opts.serverRetries ?? retries
  let serverFails = 0
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ query, variables }),
      })
    } catch (e) {
      if (attempt >= retries) throw e
      await sleep(2000 * 2 ** attempt)
      continue
    }
    if (res.ok) {
      const body = (await res.json()) as GqlResult<T>
      const rateLimited = body.errors?.some((e) => e.type === 'RATE_LIMITED' || /rate limit/i.test(e.message))
      if (rateLimited && attempt < retries) {
        const w = waitFromHeaders(res, attempt + 2)
        opts.log?.(`  ↻ GraphQL rate limit — esperando ${Math.round(w / 1000)}s`)
        await sleep(w)
        continue
      }
      // Timeouts del servidor llegan como 200 con data null.
      if (body.data == null && serverFails++ < serverRetries) {
        opts.log?.(`  ↻ GraphQL sin datos (${body.errors?.[0]?.message?.slice(0, 120)}) — reintento`)
        await sleep(3000 * 2 ** attempt)
        continue
      }
      return body
    }
    if (res.status >= 500 && serverFails++ < serverRetries) {
      const w = Math.min(30_000, 2000 * 2 ** serverFails) + Math.random() * 1000
      opts.log?.(`  ↻ GraphQL ${res.status} — esperando ${Math.round(w / 1000)}s`)
      await sleep(w)
      continue
    }
    if ((res.status === 403 || res.status === 429) && attempt < retries) {
      const w = waitFromHeaders(res, attempt)
      opts.log?.(`  ↻ GraphQL ${res.status} — esperando ${Math.round(w / 1000)}s`)
      await sleep(w)
      continue
    }
    throw new Error(`GitHub GraphQL ${res.status}: ${(await res.text()).slice(0, 300)}`)
  }
}

/** fetch genérico (raw.githubusercontent, scorecard, codeload) con reintentos. */
export async function fetchText(url: string, opts: FetchOpts & { allow404?: boolean } = {}): Promise<string | null> {
  const retries = opts.retries ?? 4
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (res.status === 404) return null
      if (res.ok) return await res.text()
      if (attempt >= retries) throw new Error(`${res.status} ${url}`)
    } catch (e) {
      if (attempt >= retries) throw e
    }
    await sleep(1500 * 2 ** attempt)
  }
}

/** Normaliza "owner/repo" desde una URL de GitHub. Devuelve null si no es un repo. */
export function parseGithubRepo(url: string): string | null {
  const m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]+?)(?:\.git)?(?:[/#?].*)?$/.exec(url.trim())
  if (!m) return null
  const owner = m[1]!
  const repo = m[2]!
  const reserved = new Set(['topics', 'sponsors', 'orgs', 'features', 'marketplace', 'settings', 'apps', 'about', 'collections', 'trending', 'explore', 'login', 'join', 'pricing', 'site', 'search', 'notifications', 'enterprise', 'readme', 'customer-stories', 'security', 'events', 'team', 'contact', 'users', 'issues', 'pulls'])
  if (reserved.has(owner.toLowerCase())) return null
  if (repo === '.' || repo === '..' || repo.length === 0) return null
  return `${owner}/${repo}`
}

export const repoId = (fullName: string) => fullName.toLowerCase().replace('/', '__')

/** README crudo de un repo (cualquier nombre de archivo: README.md, readme.md, ...). */
export async function fetchReadme(fullName: string): Promise<string | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`https://api.github.com/repos/${fullName}/readme`, { headers: headers({ Accept: 'application/vnd.github.raw' }) }).catch(() => null)
    if (res?.status === 404) return null
    if (res?.ok) return await res.text()
    await sleep(waitFromHeadersSafe(res, attempt))
  }
  return null
}

function waitFromHeadersSafe(res: Response | null, attempt: number): number {
  return res ? Math.min(60_000, waitFromHeaders(res, attempt)) : 2000 * 2 ** attempt
}
