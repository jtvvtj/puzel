/**
 * Lógica de VERIFY (T2), separada del script e inyectable para testear con mocks.
 * Nada aquí ejecuta procesos por sí solo: todo pasa por `VerifyEnv.exec`.
 *
 * T2 = "verificado": clon --depth 1 en SHA fijo + (install && build) en sandbox, o `docker compose up --wait`
 * con health check, Y osv-scanner + gitleaks corrieron sin hallazgos bloqueantes (Semgrep si está disponible).
 * Ninguna herramienta automática garantiza "100 % seguro": T2 significa "compila y pasó los escáneres".
 */
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import type { CloneTarget } from './clone'
import { detectPackageManager } from './pm'
import type { VerifyResult } from './schema'

export type PM = VerifyResult['packageManager']
type Scans = VerifyResult['scans']

export const NODE_IMAGE = 'node:24-bookworm-slim'
export const OSV_IMAGE = 'ghcr.io/google/osv-scanner:v2.2.4'
export const GITLEAKS_IMAGE = 'zricethezav/gitleaks:v8.28.0'
export const SEMGREP_IMAGE = 'semgrep/semgrep:1.90.0'

export interface ExecOpts {
  cwd?: string
  timeoutSec?: number
  /** Si se pasa, reemplaza TODO el entorno (no se heredan variables del host). */
  env?: Record<string, string>
}
export interface ExecResult {
  status: number | null
  /** stdout + stderr (para logs) */
  out: string
  /** solo stdout: lo que se parsea como JSON (si falta, se usa `out`) */
  stdout?: string
  timedOut: boolean
}
/** Salida parseable de un comando: stdout sin el ruido de stderr (los escáneres registran progreso en stderr). */
const parseable = (r: ExecResult) => r.stdout ?? r.out
export type ExecFn = (cmd: string, args: string[], opts?: ExecOpts) => ExecResult

export interface VerifyEnv {
  exec: ExecFn
  which: (bin: string) => boolean
  listDir: (dir: string) => string[]
  readText: (path: string) => string | null
  exists: (path: string) => boolean
  /** Ruta real (symlinks resueltos) o null si no existe. */
  realPath?: (path: string) => string | null
  /** true si hay algo en la ruta sin seguir symlinks (detecta enlaces rotos). */
  lexists?: (path: string) => boolean
  /** mkdir -p (para crear binds dentro del clon antes de `compose up`). */
  mkdir?: (path: string) => void
  /**
   * Escribe un archivo temporal en una carpeta privada FUERA del clon (el repo no controla esa ruta) y devuelve su
   * ruta y cómo borrarlo. Para el override de compose.
   */
  writePrivateTemp?: (name: string, text: string) => { path: string; cleanup: () => void }
  copyFile: (from: string, to: string) => void
  clone: (t: CloneTarget) => string
  uidGid: () => string
  now: () => number
  log: (m: string) => void
  /** Entorno mínimo del host (PATH, HOME, DOCKER_HOST…) para lanzar docker/escáneres sin filtrar secretos. */
  hostEnv: Record<string, string>
}

export interface VerifyOpts {
  /** Timeout de install+build+test (segundos). */
  timeout: number
  /** Correr en el host (sin docker) con entorno vacío e --ignore-scripts. */
  host: boolean
  /** Usar imágenes docker oficiales de los escáneres si no están en PATH. */
  scannersDocker: boolean
  /** Levantar `docker compose up --wait` (descarga imágenes: pesado). */
  composeUp: boolean
  /** Correr `test` si existe un script real (informativo). */
  runTests: boolean
  /** Hallazgos Semgrep ERROR revisados a mano como falsos positivos (data/semgrep-reviews.yml). */
  semgrepReviewed?: SemgrepReview[]
  /** Críticas de osv revisadas a mano (data/osv-reviews.yml). */
  osvReviewed?: OsvReview[]
  /** Receta revisada a mano para esta app (data/build-recipes.yml). */
  recipe?: BuildRecipe
}

/** Ajustes de build revisados a mano cuando la detección automática no alcanza. */
export interface BuildRecipe {
  /** Script de package.json a usar en vez de `build` (p. ej. el que usa el Dockerfile del proyecto). */
  build?: string
  /** Comando de build completo (shell) en vez de un script; corre en el mismo sandbox, con pnpm/yarn en el PATH. */
  command?: string
  /** Timeout propio (segundos) para monorepos grandes. */
  timeout?: number
  /** Variables extra del sandbox: SOLO valores de ejemplo/placeholder, nunca secretos reales. */
  env?: Record<string, string>
  reason: string
}

/** Un hallazgo revisado: regla + archivo + huella del código marcado. Si el código cambia, la huella no coincide y vuelve a bloquear. */
export interface SemgrepReview {
  rule: string
  path: string
  hash: string
  /** falso-positivo (no cuenta) o real (no bloquea, pero queda como observación visible). */
  verdict?: Verdict
  reason?: string
  /** Para `real`: explicación corta del problema, en español (se muestra en /apps). */
  detail?: string
}

export type Verdict = 'falso-positivo' | 'real'

/** Vulnerabilidad crítica de osv revisada: se ata a id + paquete + versión. */
export interface OsvReview {
  id: string
  pkg: string
  version: string
  verdict?: Verdict
  reason?: string
  detail?: string
}

export interface Observation {
  kind: 'semgrep' | 'osv'
  ref: string
  detail: string
}

export const DEFAULT_VERIFY_OPTS: VerifyOpts = { timeout: 900, host: false, scannersDocker: false, composeUp: false, runTests: true }

// ───────────────────────── comandos ─────────────────────────
export function installCmd(pm: PM, frozen: boolean): string {
  switch (pm) {
    case 'pnpm':
      // pnpm ≥ 11 falla (ERR_PNPM_IGNORED_BUILDS) si hay scripts de build sin aprobar: se ignoran sin fallar
      return `corepack pnpm install ${frozen ? '--frozen-lockfile' : '--no-frozen-lockfile'} --config.strict-dep-builds=false`
    case 'yarn':
      return frozen ? 'corepack yarn install --immutable 2>/dev/null || corepack yarn install --frozen-lockfile' : 'corepack yarn install'
    case 'bun':
      return `npx -y bun@1.2.23 install${frozen ? ' --frozen-lockfile' : ''}`
    default:
      return frozen ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund'
  }
}

export function runScript(pm: PM, script: string): string {
  if (pm === 'pnpm') return `corepack pnpm run ${script}`
  if (pm === 'yarn') return `corepack yarn run ${script}`
  if (pm === 'bun') return `npx -y bun@1.2.23 run ${script}`
  return `npm run ${script}`
}

/** `test` real (no el placeholder de `npm init`, ni watchers interactivos). */
export function hasRealTest(scripts: Record<string, string> | undefined): boolean {
  const t = scripts?.test?.trim()
  if (!t) return false
  if (/no test specified/i.test(t)) return false
  if (/--watch(?!All=false)|\bwatch\b/.test(t) && !/--run|\brun\b|CI=/.test(t)) return false
  return true
}

/**
 * Versión exacta del gestor que pide `engines` cuando no hay `packageManager` (corepack ya respeta ese campo).
 * Sin esto corepack baja la última versión y proyectos con `engines.pnpm` exacto fallan (ERR_PNPM_UNSUPPORTED_ENGINE).
 */
export function pinnedPmVersion(pm: PM, pkg: { packageManager?: string; engines?: Record<string, string> } | null): string | null {
  if (pm !== 'pnpm' && pm !== 'yarn') return null
  if (pkg?.packageManager) return null
  const v = pkg?.engines?.[pm]?.trim().replace(/^v?=?/, '')
  return v && /^\d+\.\d+\.\d+$/.test(v) ? v : null
}

/** Script bash que corre dentro del sandbox. Marca cada etapa con `::<etapa>-ok|fail` para parsear. */
export function buildScript(pm: PM, o: { hasBuild: boolean; runTests: boolean; testTimeoutSec?: number; pmVersion?: string | null; buildName?: string; buildCommand?: string }): string {
  const lines = [
    'set -e',
    'mkdir -p "$HOME"',
    // shims reales de pnpm/yarn en el PATH: turbo y los scripts `prepare` llaman `pnpm` directamente
    'mkdir -p "$HOME/bin" && corepack enable --install-directory "$HOME/bin" pnpm yarn && export PATH="$HOME/bin:$PATH"',
    ...(o.pmVersion && (pm === 'pnpm' || pm === 'yarn') ? [`corepack prepare ${pm}@${o.pmVersion} --activate`] : []),
    `(${installCmd(pm, true)}) || (echo "::frozen-lockfile falló, reintentando sin congelar" && ${installCmd(pm, false)})`,
    'echo "::install-ok"',
    o.hasBuild ? `if ${o.buildCommand ?? runScript(pm, o.buildName ?? 'build')}; then echo "::build-ok"; else echo "::build-fail"; exit 1; fi` : 'echo "::no-build-script"',
  ]
  if (o.runTests) lines.push(`if timeout ${o.testTimeoutSec ?? 600} ${runScript(pm, 'test')} </dev/null; then echo "::test-ok"; else echo "::test-fail"; fi`)
  return lines.join('\n')
}

/** Versión para --host: nunca ejecuta scripts de instalación (postinstall arbitrarios). */
export function hostifyScript(script: string): string {
  return script
    .replace(/pnpm install /g, 'pnpm install --ignore-scripts ')
    .replace(/yarn install( |$)/gm, 'yarn install --ignore-scripts$1')
    .replace(/bun@([\d.]+) install/g, 'bun@$1 install --ignore-scripts')
    .replace(/npm ci /g, 'npm ci --ignore-scripts ')
    .replace(/npm install /g, 'npm install --ignore-scripts ')
}

export const SANDBOX_ENV: Record<string, string> = {
  CI: 'true',
  NEXT_TELEMETRY_DISABLED: '1',
  SKIP_ENV_VALIDATION: '1',
  HUSKY: '0',
  NODE_OPTIONS: '--max-old-space-size=6144',
  COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
  // subcarpetas con otro `packageManager` (p. ej. un plugin con yarn) no deben abortar al llamar pnpm
  COREPACK_ENABLE_STRICT: '0',
  HOME: '/tmp/home',
  COREPACK_HOME: '/tmp/corepack',
  npm_config_cache: '/tmp/npm-cache',
}

/** Argumentos de `docker run` del sandbox: usuario sin privilegios, sin capacidades, límites de recursos. */
export function dockerRunArgs(name: string, dir: string, uidGid: string, script: string, o: { image?: string; env?: Record<string, string> } = {}): string[] {
  return [
    'run', '--rm', '--name', name,
    '--user', uidGid,
    '--memory', '8g', '--cpus', '4', '--pids-limit', '4096',
    '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
    ...Object.entries({ ...SANDBOX_ENV, ...o.env }).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
    '-v', `${dir}:/app`, '-w', '/app',
    o.image ?? NODE_IMAGE, 'bash', '-c', script,
  ]
}

/** Proyecto Go/Rust/.NET en la raíz → imagen oficial del SDK según la versión que declara el repo. */
export type LangPlan = { lang: 'go' | 'cargo' | 'dotnet'; image: string; script: string; env: Record<string, string> }

export function langPlan(files: string[], readRoot: (f: string) => string | null, runTests: boolean, testTimeoutSec = 600, buildCommand?: string): LangPlan | null {
  const test = (cmd: string) => (runTests ? [`if timeout ${testTimeoutSec} ${cmd} </dev/null; then echo "::test-ok"; else echo "::test-fail"; fi`] : [])
  if (files.includes('go.mod')) {
    const m = /^go\s+(\d+)\.(\d+)/m.exec(readRoot('go.mod') ?? '')
    const ver = m ? `${m[1]}.${m[2]}` : '1'
    return {
      lang: 'go',
      image: `golang:${ver}-bookworm`,
      // GOTOOLCHAIN=auto: si go.mod pide un parche más nuevo que la imagen, go baja el toolchain exacto
      env: { GOTOOLCHAIN: 'auto', GOPATH: '/tmp/go', GOCACHE: '/tmp/gocache', GOMODCACHE: '/tmp/gomod', GOFLAGS: '-buildvcs=false' },
      script: [
        'set -e',
        'mkdir -p "$HOME"',
        'go mod download && echo "::install-ok"',
        `if ${buildCommand ?? 'go build ./...'}; then echo "::build-ok"; else echo "::build-fail"; exit 1; fi`,
        ...test('go test -short ./...'),
      ].join('\n'),
    }
  }
  if (files.includes('Cargo.toml')) {
    // rust-toolchain(.toml) con versión fija → esa imagen; si no, la estable más nueva. El sandbox corre sin root:
    // rustup no puede instalar otro toolchain (nightly), así que esos repos necesitan receta.
    const tc = readRoot('rust-toolchain.toml') ?? readRoot('rust-toolchain') ?? ''
    const m = /(?:channel\s*=\s*")?(\d+\.\d+(?:\.\d+)?)"?/.exec(tc)
    const locked = files.includes('Cargo.lock') ? ' --locked' : ''
    return {
      lang: 'cargo',
      image: `rust:${m ? m[1] : '1'}-bookworm`,
      env: { CARGO_HOME: '/tmp/cargo', CARGO_TERM_COLOR: 'never', CARGO_INCREMENTAL: '0' },
      script: [
        'set -e',
        'mkdir -p "$HOME"',
        `cargo fetch${locked} && echo "::install-ok"`,
        `if ${buildCommand ?? `cargo build${locked}`}; then echo "::build-ok"; else echo "::build-fail"; exit 1; fi`,
        ...test(`cargo test${locked}`),
      ].join('\n'),
    }
  }
  const sln = files.find((f) => /\.slnx?$/.test(f))
  if (sln || files.includes('global.json')) {
    const v = /"version"\s*:\s*"(\d+)\./.exec(readRoot('global.json') ?? '')
    const target = sln ? ` "${sln}"` : ''
    return {
      lang: 'dotnet',
      image: `mcr.microsoft.com/dotnet/sdk:${v ? v[1] : '10'}.0`,
      env: { DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1', DOTNET_CLI_HOME: '/tmp/home', NUGET_PACKAGES: '/tmp/nuget' },
      script: [
        'set -e',
        'mkdir -p "$HOME"',
        `dotnet restore${target} && echo "::install-ok"`,
        `if ${buildCommand ?? `dotnet build${target} -c Release --no-restore`}; then echo "::build-ok"; else echo "::build-fail"; exit 1; fi`,
        ...test(`dotnet test${target} -c Release --no-build`),
      ].join('\n'),
    }
  }
  return null
}

export function parseStages(out: string, hasBuild: boolean, runTests: boolean) {
  const installOk = out.includes('::install-ok')
  const buildOk: boolean | null = out.includes('::build-ok') ? true : out.includes('::build-fail') ? false : !hasBuild ? null : installOk ? false : null
  const testOk: boolean | null = !runTests ? null : out.includes('::test-ok') ? true : out.includes('::test-fail') ? false : null
  return { installOk, buildOk, testOk }
}

// ───────────────────────── escáneres (parsers puros) ─────────────────────────
const NOISE_PATH = /(^|\/)(test|tests|__tests__|spec|fixtures?|examples?|docs?|e2e|mocks?|\.env\.example|testdata)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$|_test\.go$/i
/** Semgrep: además de tests, los workflows de CI del repo (no los ejecutamos: solo corremos la app). */
const SEMGREP_NOISE = (path: string) => NOISE_PATH.test(path) || /^\.github\//.test(path)

export interface OsvCritical {
  id: string
  pkg: string
  version: string
  source: string
}

export function parseOsv(out: string, root = '/src'): { vulns: number; critical: number; criticalList: OsvCritical[] } | null {
  const i = out.indexOf('{')
  if (i < 0) return null
  try {
    const j = JSON.parse(out.slice(i)) as {
      results?: {
        source?: { path?: string }
        packages?: { package?: { name?: string; version?: string }; vulnerabilities?: unknown[]; groups?: { ids?: string[]; max_severity?: string }[] }[]
      }[]
    }
    const prefix = root.replace(/\/+$/, '') + '/'
    let vulns = 0
    const criticalList: OsvCritical[] = []
    for (const r of j.results ?? []) {
      const src = r.source?.path ?? ''
      for (const p of r.packages ?? []) {
        vulns += p.vulnerabilities?.length ?? 0
        for (const g of p.groups ?? [])
          if (Number(g.max_severity) >= 9)
            criticalList.push({ id: g.ids?.[0] ?? '?', pkg: p.package?.name ?? '?', version: p.package?.version ?? '?', source: src.startsWith(prefix) ? src.slice(prefix.length) : src })
      }
    }
    return { vulns, critical: criticalList.length, criticalList }
  } catch {
    return null
  }
}

export function parseGitleaks(out: string): { total: number; real: number } | null {
  const start = out.indexOf('[')
  const end = out.lastIndexOf(']')
  if (start < 0 || end < start) return null
  try {
    const arr = JSON.parse(out.slice(start, end + 1)) as { File?: string }[]
    // Hallazgos en fixtures/tests/ejemplos suelen ser falsos positivos: se cuentan aparte.
    const real = arr.filter((f) => !NOISE_PATH.test(f.File ?? ''))
    return { total: arr.length, real: real.length }
  } catch {
    return null
  }
}

export interface SemgrepError {
  rule: string
  path: string
  start: number
  end: number
}

/** Salida JSON de semgrep → totales y los ERROR fuera de tests (rutas relativas a la raíz del repo). */
export function parseSemgrep(out: string, root = '/src'): { total: number; errors: number; errorList: SemgrepError[] } | null {
  const i = out.indexOf('{')
  if (i < 0) return null
  try {
    const j = JSON.parse(out.slice(i)) as {
      results?: { check_id?: string; path?: string; start?: { line?: number }; end?: { line?: number }; extra?: { severity?: string } }[]
    }
    const res = j.results ?? []
    const prefix = root.replace(/\/+$/, '') + '/'
    const errorList = res
      .map((r) => ({ ...r, path: (r.path ?? '').startsWith(prefix) ? (r.path ?? '').slice(prefix.length) : (r.path ?? '') }))
      .filter((r) => r.extra?.severity === 'ERROR' && !SEMGREP_NOISE(r.path))
      .map((r) => ({ rule: r.check_id ?? '?', path: r.path, start: r.start?.line ?? 0, end: r.end?.line ?? r.start?.line ?? 0 }))
    return { total: res.length, errors: errorList.length, errorList }
  } catch {
    return null
  }
}

/**
 * Huella de un hallazgo: el archivo COMPLETO (espacios colapsados) + la posición del hallazgo. Cualquier cambio en el
 * archivo (no solo en las líneas marcadas: también de dónde vienen los datos) invalida la revisión y obliga a revisar de nuevo.
 */
export function semgrepHash(fileText: string | null, start: number, end: number): string {
  const body = (fileText ?? '').replace(/\s+/g, ' ').trim()
  return createHash('sha256').update(`${start}-${end}\n${body}`).digest('hex').slice(0, 16)
}

// ───────────────────────── docker compose ─────────────────────────
export const COMPOSE_FILES = ['compose.yaml', 'compose.yml', 'docker-compose.yaml', 'docker-compose.yml']

/** Configuraciones peligrosas para levantar en la máquina local: si aparecen, no se hace `up`. */
type CloneCtx = { dir: string; realPath: (p: string) => string | null; lexists?: (p: string) => boolean; mkdir?: (p: string) => void }

export function composeRisks(configJson: string, clone?: CloneCtx): string[] {
  type Vol = { source?: string; type?: string; read_only?: boolean } | string
  let cfg: { services?: Record<string, { privileged?: boolean; network_mode?: string; pid?: string; volumes?: Vol[]; cap_add?: string[] }> }
  try {
    cfg = JSON.parse(configJson.slice(Math.max(0, configJson.indexOf('{'))))
  } catch {
    return ['config ilegible']
  }
  const risks: string[] = []
  const binds: { svc: string; real: string; rw: boolean }[] = []
  for (const [name, s] of Object.entries(cfg.services ?? {})) {
    if (s.privileged) risks.push(`${name}: privileged`)
    if (s.network_mode === 'host') risks.push(`${name}: network_mode host`)
    if (s.pid === 'host') risks.push(`${name}: pid host`)
    if (s.cap_add?.some((c) => /SYS_ADMIN|ALL|NET_ADMIN|SYS_PTRACE/.test(c))) risks.push(`${name}: cap_add ${s.cap_add.join(',')}`)
    for (const v of s.volumes ?? []) {
      const src = typeof v === 'string' ? (v.includes(':') && /^[./~]/.test(v) ? v.split(':')[0]! : '') : v.type === 'bind' ? (v.source ?? '') : ''
      if (!src) continue
      if (/docker\.sock/.test(src)) {
        risks.push(`${name}: monta docker.sock`)
        continue
      }
      if (clone) {
        // falla cerrado: cualquier bind fuera del clon (incluidos /mnt/c, /opt…) es riesgo
        const real = bindInsideClone(src, clone)
        if (!real) risks.push(`${name}: monta ${src} fuera del clon`)
        else binds.push({ svc: name, real, rw: typeof v === 'string' ? !/:ro(,|$)/.test(v) : !v.read_only })
      } else if (src === '/' || /^\/(etc|root|home|proc|sys|dev|var\/lib|mnt)(\/|$)/.test(src)) risks.push(`${name}: monta ${src} del host`)
    }
  }
  // un bind con escritura que contiene a otro permitiría cambiar la carpeta de abajo por un symlink antes de que arranque
  for (const a of binds)
    for (const b of binds)
      if (a !== b && a.rw && (b.real === a.real ? a.svc !== b.svc : b.real.startsWith(a.real + '/')))
        risks.push(`${a.svc}: bind con escritura ${a.real} contiene el bind de ${b.svc}`)
  return [...new Set(risks)]
}

/**
 * Ruta real del bind si queda dentro del clon; si no, null (falla cerrado). Se resuelven symlinks y un enlace roto
 * es riesgo. Si la ruta no existe, su carpeta existente más cercana debe estar dentro del clon y se crea aquí mismo
 * (con `mkdir`) para que docker no la cree después siguiendo un symlink puesto en medio; sin `mkdir`, es riesgo.
 */
function bindInsideClone(src: string, clone: CloneCtx): string | null {
  const root = clone.realPath(clone.dir)
  if (!root) return null
  const inside = (p: string) => p === root || p.startsWith(root.replace(/\/+$/, '') + '/')
  // ruta absoluta expresada desde la raíz real del clon; cualquier symlink en el camino (realPath ≠ ruta) se rechaza,
  // así un bind no puede pasar por un enlace que otro contenedor cambie en medio
  const rawAbs = resolve(clone.dir, src)
  const base = resolve(clone.dir)
  const abs = rawAbs === base || rawAbs.startsWith(base + '/') ? root + rawAbs.slice(base.length) : rawAbs
  const direct = clone.realPath(abs)
  if (direct) return direct === abs && inside(direct) ? direct : null
  let cur = abs
  for (let i = 0; i < 64; i++) {
    if (clone.lexists?.(cur) !== false) return null // existe sin ruta real: enlace roto
    const parent = dirname(cur)
    if (parent === cur) return null
    const real = clone.realPath(parent)
    if (real) {
      if (real !== parent || !inside(real) || !clone.mkdir) return null
      clone.mkdir(abs)
      const made = clone.realPath(abs)
      return made === abs && inside(made) ? made : null
    }
    cur = parent
  }
  return null
}

/**
 * Override de aislamiento para `compose up`: ningún servicio publica puertos en el host (no choca con otros proyectos
 * del usuario ni queda expuesto) y ninguno usa `container_name` fijo (nombres globales que podrían pisar contenedores
 * ajenos). El health check no necesita puertos del host.
 */
export function composeIsolationOverride(configJson: string): string | null {
  let cfg: { services?: Record<string, { ports?: unknown[]; container_name?: string }> }
  try {
    cfg = JSON.parse(configJson.slice(Math.max(0, configJson.indexOf('{'))))
  } catch {
    return null
  }
  const lines = ['services:']
  for (const [name, svc] of Object.entries(cfg.services ?? {})) {
    if (!svc.ports?.length && !svc.container_name) continue
    lines.push(`  ${JSON.stringify(name)}:`)
    if (svc.ports?.length) lines.push('    ports: !reset []')
    if (svc.container_name) lines.push('    container_name: !reset null')
  }
  return lines.length > 1 ? lines.join('\n') + '\n' : null
}

/** `docker compose ps --format json` → todos corriendo y (si tienen healthcheck) healthy. */
export function composeAllHealthy(psOut: string): { healthy: boolean; detail: string } {
  const rows: { Service?: string; State?: string; Health?: string }[] = []
  const t = psOut.trim()
  if (!t) return { healthy: false, detail: 'sin contenedores' }
  try {
    if (t.startsWith('[')) rows.push(...(JSON.parse(t) as typeof rows))
    else for (const line of t.split('\n')) if (line.trim()) rows.push(JSON.parse(line) as (typeof rows)[number])
  } catch {
    return { healthy: false, detail: 'salida de ps ilegible' }
  }
  if (!rows.length) return { healthy: false, detail: 'sin contenedores' }
  const bad = rows.filter((r) => r.State !== 'running' || (r.Health && r.Health !== 'healthy'))
  return { healthy: bad.length === 0, detail: bad.length ? bad.map((r) => `${r.Service}=${r.State}${r.Health ? `/${r.Health}` : ''}`).join(', ') : `${rows.length} servicios ok` }
}

// ───────────────────────── decisión de tier ─────────────────────────
export interface TierDecisionInput {
  strategy: VerifyResult['strategy']
  buildOk: boolean | null
  composeHealthy: boolean | null
  osv: { ran: boolean; critical: number }
  gitleaks: { ran: boolean; leaks: number | null }
  semgrep: { ran: boolean; findings: number | null }
}

/**
 * T2 exige: compila (o compose healthy) Y osv-scanner + gitleaks corrieron (sin escáneres no hay "verificado")
 * sin vulnerabilidades críticas ni secretos fuera de tests/ejemplos, y Semgrep (si corrió) sin hallazgos ERROR.
 */
export function decideTier(i: TierDecisionInput): { tier: 'T1' | 'T2'; reasons: string[] } {
  const reasons: string[] = []
  const built = i.buildOk === true || (i.strategy === 'docker-compose' && i.composeHealthy === true)
  if (!built) reasons.push(i.strategy === 'docker-compose' ? 'compose no quedó healthy (o no se levantó: usa --compose-up)' : i.strategy === 'none' ? 'sin estrategia de build' : 'no compila')
  if (!i.osv.ran) reasons.push('osv-scanner no corrió')
  else if (i.osv.critical > 0) reasons.push(`${i.osv.critical} vulnerabilidades críticas`)
  if (!i.gitleaks.ran) reasons.push('gitleaks no corrió')
  else if ((i.gitleaks.leaks ?? 0) > 0) reasons.push(`${i.gitleaks.leaks} posibles secretos`)
  if (i.semgrep.ran && (i.semgrep.findings ?? 0) > 0) reasons.push(`${i.semgrep.findings} hallazgos Semgrep (ERROR)`)
  return { tier: reasons.length ? 'T1' : 'T2', reasons }
}

// ───────────────────────── orquestación ─────────────────────────
function dockerAvailable(env: VerifyEnv): boolean {
  if (!env.which('docker')) return false
  return env.exec('docker', ['info', '--format', '{{.ServerVersion}}'], { timeoutSec: 20, env: hostEnv(env) }).status === 0
}

const hostEnv = (env: VerifyEnv) => env.hostEnv

function scanOsv(env: VerifyEnv, dir: string, docker: boolean, reviewed: OsvReview[] = []): Scans['osv'] & { critical: number; observed: Observation[] } {
  let out: string
  let via = ''
  const viaDocker = !env.which('osv-scanner') && docker
  if (env.which('osv-scanner')) out = parseable(env.exec('osv-scanner', ['scan', 'source', '-r', '--format', 'json', dir], { timeoutSec: 600, env: hostEnv(env) }))
  else if (docker) {
    out = parseable(env.exec('docker', ['run', '--rm', '-v', `${dir}:/src:ro`, OSV_IMAGE, 'scan', 'source', '-r', '--format', 'json', '/src'], { timeoutSec: 600, env: hostEnv(env) }))
    via = ' · vía docker'
  } else return { ran: false, vulns: null, critical: 0, observed: [], note: 'osv-scanner no instalado en PATH' }
  const p = parseOsv(out, viaDocker ? '/src' : dir)
  if (!p) return { ran: true, vulns: 0, critical: 0, observed: [], note: `sin manifiestos/lockfiles reconocidos${via}` }
  const match = (c: OsvCritical) => reviewed.find((r) => r.id === c.id && r.pkg === c.pkg && r.version === c.version)
  const criticals = p.criticalList.map((c) => ({ ...c, status: statusOf(match(c)) }))
  const pending = criticals.filter((c) => c.status === 'pendiente').length
  const observed: Observation[] = criticals
    .filter((c) => c.status === 'real')
    .map((c) => ({ kind: 'osv', ref: `${c.id} · ${c.pkg}@${c.version}`, detail: match(c)?.detail ?? match(c)?.reason ?? '' }))
  const fp = criticals.filter((c) => c.status === 'falso-positivo').length
  return {
    ran: true,
    vulns: p.vulns,
    critical: pending,
    observed,
    criticals: criticals.slice(0, 200),
    note: `${p.critical} críticas (CVSS ≥ 9)${fp || observed.length ? ` (revisadas: ${fp} no aplican, ${observed.length} reales)` : ''}${via}`,
  }
}

const statusOf = (r: { verdict?: Verdict } | undefined): 'pendiente' | Verdict => (r ? (r.verdict ?? 'falso-positivo') : 'pendiente')

function scanGitleaks(env: VerifyEnv, dir: string, docker: boolean): Scans['gitleaks'] {
  const args = ['--no-banner', '--report-format', 'json', '--report-path', '/dev/stdout', '--exit-code', '0']
  let out: string
  let via = ''
  if (env.which('gitleaks')) out = parseable(env.exec('gitleaks', ['dir', dir, ...args], { timeoutSec: 600, env: hostEnv(env) }))
  else if (docker) {
    out = parseable(env.exec('docker', ['run', '--rm', '-v', `${dir}:/src:ro`, GITLEAKS_IMAGE, 'dir', '/src', ...args], { timeoutSec: 600, env: hostEnv(env) }))
    via = ' · vía docker'
  } else return { ran: false, leaks: null, note: 'gitleaks no instalado en PATH' }
  const p = parseGitleaks(out)
  if (!p) return { ran: true, leaks: 0, note: `sin hallazgos${via}` }
  return { ran: true, leaks: p.real, note: `${p.total} hallazgos totales, ${p.total - p.real} en tests/ejemplos/docs${via}` }
}

function scanSemgrep(env: VerifyEnv, dir: string, docker: boolean, reviewed: SemgrepReview[] = []): NonNullable<Scans['semgrep']> & { observed?: Observation[] } {
  const args = ['scan', '--config', 'p/default', '--metrics', 'off', '--json', '--quiet', '--timeout', '30', '--max-target-bytes', '1000000']
  let out: string
  let via = ''
  if (env.which('semgrep')) out = parseable(env.exec('semgrep', [...args, dir], { timeoutSec: 900, env: { ...hostEnv(env), SEMGREP_SEND_METRICS: 'off' } }))
  else if (docker) {
    out = parseable(env.exec('docker', ['run', '--rm', '-v', `${dir}:/src:ro`, SEMGREP_IMAGE, 'semgrep', ...args, '/src'], { timeoutSec: 900, env: hostEnv(env) }))
    via = ' · vía docker'
  } else return { ran: false, findings: null, note: 'semgrep no instalado en PATH' }
  const p = parseSemgrep(out, docker && !env.which('semgrep') ? '/src' : dir)
  if (!p) return { ran: false, findings: null, note: `salida de semgrep ilegible${via}` }
  const errors = p.errorList.map((e) => ({ rule: e.rule, path: e.path, line: e.start, hash: semgrepHash(env.readText(join(dir, e.path)), e.start, e.end) }))
  const match = (e: (typeof errors)[number]) => reviewed.find((r) => r.rule === e.rule && r.path === e.path && r.hash === e.hash)
  const rows = errors.map((e) => ({ ...e, status: statusOf(match(e)) }))
  const pending = rows.filter((e) => e.status === 'pendiente').length
  const observed: Observation[] = rows
    .filter((e) => e.status === 'real')
    .map((e) => ({ kind: 'semgrep', ref: `${e.rule.split('.').pop()} · ${e.path}:${e.line}`, detail: match(e)?.detail ?? match(e)?.reason ?? '' }))
  const fp = rows.filter((e) => e.status === 'falso-positivo').length
  return {
    ran: true,
    findings: pending,
    reviewed: fp + observed.length,
    observed,
    errors: rows.slice(0, 200).map((e) => ({ rule: e.rule, path: e.path, line: e.line, hash: e.hash, reviewed: e.status !== 'pendiente', status: e.status })),
    note: `${p.total} hallazgos totales, ${p.errors} ERROR fuera de tests${fp || observed.length ? ` (revisados a mano: ${fp} falsos positivos, ${observed.length} reales)` : ''}${via}`,
  }
}

/** Ejecuta T2 sobre un target ya resuelto. No escribe YAML (eso lo hace el script). */
export function verifyTarget(t: CloneTarget, opts: VerifyOpts, env: VerifyEnv): VerifyResult {
  const t0 = env.now()
  const dir = env.clone(t)
  const files = env.listDir(dir)
  const pkgText = files.includes('package.json') ? env.readText(join(dir, 'package.json')) : null
  let pkg: { packageManager?: string; scripts?: Record<string, string>; engines?: Record<string, string> } | null = null
  try {
    pkg = pkgText ? JSON.parse(pkgText) : null
  } catch {
    pkg = null
  }
  const pm = detectPackageManager(files, pkg)
  const compose = COMPOSE_FILES.find((f) => files.includes(f))
  const useDocker = !opts.host && dockerAvailable(env)
  const name = `puzel-verify-${t.id.replace(/[^a-z0-9]/g, '-').slice(0, 40)}-${t0 % 100000}`
  const logLines: string[] = []
  const note = (m: string) => {
    logLines.push(m)
    env.log(`    ${m}`)
  }

  env.log(`  🔎 escaneando ${t.id}`)
  const scannersDocker = opts.scannersDocker && useDocker
  const osv = scanOsv(env, dir, scannersDocker, opts.osvReviewed)
  const gitleaks = scanGitleaks(env, dir, scannersDocker)
  const semgrep = scanSemgrep(env, dir, scannersDocker, opts.semgrepReviewed)
  note(`osv: ${osv.ran ? `${osv.vulns} vulnerabilidades (${osv.note ?? ''})` : osv.note}`)
  note(`gitleaks: ${gitleaks.ran ? `${gitleaks.leaks} posibles secretos (${gitleaks.note ?? ''})` : gitleaks.note}`)
  note(`semgrep: ${semgrep.note}`)
  for (const e of (semgrep.errors ?? []).filter((x) => !x.reviewed).slice(0, 15)) note(`  · ${e.rule} — ${e.path}:${e.line} (huella ${e.hash})`)

  let strategy: VerifyResult['strategy'] = 'none'
  let lang: LangPlan | null = null
  let installOk: boolean | null = null
  let buildOk: boolean | null = null
  let testOk: boolean | null = null
  let composeOk: boolean | null = null
  let composeHealthy: boolean | null = null

  if (pkg && pm !== 'none') {
    strategy = 'node'
    // Variables de ejemplo (placeholders, no secretos) si el proyecto las trae.
    for (const ex of ['.env.example', '.env.sample', '.env.template']) {
      if (files.includes(ex) && !files.includes('.env')) {
        env.copyFile(join(dir, ex), join(dir, '.env'))
        note(`copiado ${ex} → .env (valores de ejemplo)`)
        break
      }
    }
    const buildName = opts.recipe?.build ?? 'build'
    if (opts.recipe) note(`receta revisada: ${opts.recipe.reason}${opts.recipe.command ? ` (build: ${opts.recipe.command})` : opts.recipe.build ? ` (build: ${buildName})` : ''}`)
    const hasBuild = !!opts.recipe?.command || !!pkg.scripts?.[buildName]
    const runTests = opts.runTests && hasRealTest(pkg.scripts)
    const pmVersion = pinnedPmVersion(pm, pkg)
    if (pmVersion) note(`${pm} fijado a ${pmVersion} (engines del package.json)`)
    const script = buildScript(pm, { hasBuild, runTests, pmVersion, buildName, buildCommand: opts.recipe?.command })
    const timeout = opts.recipe?.timeout ?? opts.timeout
    let res: ExecResult
    if (useDocker) {
      note(`sandbox docker (${NODE_IMAGE}), gestor ${pm}, timeout ${timeout}s`)
      res = env.exec('docker', dockerRunArgs(name, dir, env.uidGid(), script, { env: opts.recipe?.env }), { timeoutSec: timeout, env: hostEnv(env) })
      if (res.timedOut) env.exec('docker', ['rm', '-f', name], { timeoutSec: 60, env: hostEnv(env) })
    } else {
      note(`sandbox host (env vacío, --ignore-scripts), gestor ${pm}`)
      res = env.exec('bash', ['-c', hostifyScript(script)], { cwd: dir, timeoutSec: timeout, env: { PATH: env.hostEnv.PATH ?? '/usr/bin:/bin', ...SANDBOX_ENV, ...opts.recipe?.env, HOME: join(dir, '.home') } })
    }
    ;({ installOk, buildOk, testOk } = parseStages(res.out, hasBuild, runTests))
    if (res.timedOut) note(`⏱ timeout tras ${timeout}s`)
    note(`install: ${installOk ? 'ok' : 'falló'} · build: ${buildOk === null ? (hasBuild ? 'no ejecutado' : 'sin script build') : buildOk ? 'ok' : 'falló'} · test: ${testOk === null ? 'no ejecutado' : testOk ? 'ok' : 'falló (informativo)'}`)
    if (res.status !== 0) logLines.push('--- últimas líneas ---', ...res.out.trim().split('\n').slice(-25))
  } else if (compose) {
    strategy = 'docker-compose'
    const f = join(dir, compose)
    const proj = name.replace(/[^a-z0-9-]/g, '')
    const cfg = env.exec('docker', ['compose', '-p', proj, '-f', f, 'config', '--format', 'json'], { cwd: dir, timeoutSec: 120, env: hostEnv(env) })
    composeOk = cfg.status === 0
    note(`docker compose config (${compose}): ${composeOk ? 'válido' : 'inválido'}`)
    if (!composeOk) logLines.push(...cfg.out.trim().split('\n').slice(-10))
    if (composeOk && opts.composeUp) {
      const risks = composeRisks(cfg.out, { dir, realPath: (p) => env.realPath?.(p) ?? null, lexists: env.lexists, mkdir: env.mkdir })
      if (risks.length) {
        composeHealthy = false
        note(`no se levanta: configuración riesgosa (${risks.join('; ')})`)
      } else {
        // imágenes de ESTE compose y cuáles ya existían: al terminar solo se borran las que bajó esta verificación
        // (nunca imágenes de otros proyectos del usuario)
        const override = composeIsolationOverride(cfg.out)
        const files = ['-f', f]
        const ovFile = override && env.writePrivateTemp ? env.writePrivateTemp('override.yml', override) : null
        if (ovFile) {
          // --project-directory: las rutas relativas del compose se siguen resolviendo contra el clon
          files.unshift('--project-directory', dir)
          files.push('-f', ovFile.path)
          note('compose aislado: sin puertos publicados en el host ni container_name fijos')
        }
        const imgOut = env.exec('docker', ['compose', '-p', proj, ...files, 'config', '--images'], { cwd: dir, timeoutSec: 120, env: hostEnv(env) })
        const images = imgOut.status === 0 ? [...new Set((imgOut.stdout ?? imgOut.out).split('\n').map((l) => l.trim()).filter(Boolean))] : []
        const preexisting = new Set(images.filter((img) => env.exec('docker', ['image', 'inspect', '--format', '{{.Id}}', img], { timeoutSec: 30, env: hostEnv(env) }).status === 0))
        const up = env.exec('docker', ['compose', '-p', proj, ...files, 'up', '-d', '--quiet-pull', '--wait', '--wait-timeout', String(Math.min(opts.timeout, 600))], { cwd: dir, timeoutSec: opts.timeout + 60, env: hostEnv(env) })
        const ps = env.exec('docker', ['compose', '-p', proj, ...files, 'ps', '--all', '--format', 'json'], { cwd: dir, timeoutSec: 60, env: hostEnv(env) })
        const h = composeAllHealthy(parseable(ps))
        composeHealthy = up.status === 0 && h.healthy
        note(`docker compose up --wait: ${composeHealthy ? 'healthy' : 'falló'} (${h.detail})`)
        if (!composeHealthy) logLines.push(...up.out.trim().split('\n').slice(-15))
        env.exec('docker', ['compose', '-p', proj, ...files, 'down', '-v', '--remove-orphans', '--rmi', 'local'], { cwd: dir, timeoutSec: 300, env: hostEnv(env) })
        ovFile?.cleanup()
        const pulled = images.filter((img) => !preexisting.has(img))
        if (pulled.length) {
          // docker se niega a borrar imágenes en uso por otros contenedores; un fallo aquí no afecta el resultado
          env.exec('docker', ['image', 'rm', ...pulled], { timeoutSec: 300, env: hostEnv(env) })
          note(`imágenes descargadas para esta verificación borradas: ${pulled.join(', ')}`)
        }
      }
    } else if (composeOk) note('compose válido; usa --compose-up para levantarlo con health check (necesario para T2)')
  } else if ((lang = langPlan(files, (f) => env.readText(join(dir, f)), opts.runTests, 600, opts.recipe?.command)) && useDocker) {
    strategy = lang.lang
    const timeout = opts.recipe?.timeout ?? opts.timeout
    // la imagen del SDK se borra al terminar solo si la bajó esta verificación (nunca imágenes de otros proyectos)
    const hadImage = env.exec('docker', ['image', 'inspect', '--format', '{{.Id}}', lang.image], { timeoutSec: 30, env: hostEnv(env) }).status === 0
    note(`sandbox docker (${lang.image}), estrategia ${lang.lang}, timeout ${timeout}s`)
    const res = env.exec('docker', dockerRunArgs(name, dir, env.uidGid(), lang.script, { image: lang.image, env: { ...lang.env, ...opts.recipe?.env } }), { timeoutSec: timeout, env: hostEnv(env) })
    if (res.timedOut) env.exec('docker', ['rm', '-f', name], { timeoutSec: 60, env: hostEnv(env) })
    ;({ installOk, buildOk, testOk } = parseStages(res.out, true, opts.runTests))
    if (res.timedOut) note(`⏱ timeout tras ${timeout}s`)
    note(`install: ${installOk ? 'ok' : 'falló'} · build: ${buildOk === null ? 'no ejecutado' : buildOk ? 'ok' : 'falló'} · test: ${testOk === null ? 'no ejecutado' : testOk ? 'ok' : 'falló (informativo)'}`)
    if (res.status !== 0) logLines.push('--- últimas líneas ---', ...res.out.trim().split('\n').slice(-25))
    if (!hadImage) {
      env.exec('docker', ['image', 'rm', lang.image], { timeoutSec: 300, env: hostEnv(env) })
      note(`imagen ${lang.image} descargada para esta verificación: borrada`)
    }
  } else note(lang ? `proyecto ${lang.lang}: requiere el sandbox docker` : 'sin package.json, compose, go.mod, Cargo.toml ni .sln en la raíz: no hay estrategia automática')

  const decision = decideTier({ strategy, buildOk, composeHealthy, osv, gitleaks, semgrep })
  if (decision.tier === 'T1') note(`no sube a T2: ${decision.reasons.join('; ')}`)
  const { critical: _c, observed: osvObserved, ...osvOut } = osv
  const { observed: semgrepObserved, ...semgrepOut } = semgrep
  const observations = [...osvObserved, ...(semgrepObserved ?? [])]
  if (decision.tier === 'T2' && observations.length) note(`verificado con ${observations.length} observación(es): problemas reales revisados a mano, ver /apps`)
  return {
    at: new Date(env.now()).toISOString(),
    sha: t.sha,
    packageManager: pm,
    strategy,
    sandbox: useDocker ? 'docker' : 'host',
    installOk,
    buildOk,
    composeOk,
    testOk,
    composeHealthy,
    durationSec: Math.round((env.now() - t0) / 1000),
    scans: { osv: osvOut, gitleaks, semgrep: semgrepOut },
    tier: decision.tier,
    ...(observations.length ? { observations } : {}),
    log: logLines.join('\n').slice(-4000),
  }
}

// ───────────────────────── tandas rotativas ─────────────────────────
/**
 * Elige `n` ids para verificar en esta tanda: primero los nunca verificados (en el orden dado),
 * luego los de verificación más antigua. Así la Action semanal recorre el top sin gastar minutos de más.
 */
export function pickRotation(items: { id: string; verifiedAt: string | null }[], n: number): string[] {
  if (!(n > 0)) return []
  const never = items.filter((i) => !i.verifiedAt)
  const old = items.filter((i) => i.verifiedAt).sort((a, b) => a.verifiedAt!.localeCompare(b.verifiedAt!))
  return [...never, ...old].slice(0, n).map((i) => i.id)
}
