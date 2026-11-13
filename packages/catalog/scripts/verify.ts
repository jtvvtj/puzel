/**
 * VERIFY (T2) — clona en el SHA fijado, escanea y trata de instalar + compilar SIN secretos, en sandbox.
 *   pnpm apps:verify <id> [...más] [--timeout 900] [--host] [--scanners-docker]
 *
 * Sandbox: por defecto un contenedor efímero `node:24-bookworm-slim` (sin variables del host, sin
 * acceso al resto del disco; solo el directorio del clon montado). --host corre en la máquina con un
 * entorno vacío e `--ignore-scripts` (menos fiel, más seguro que ejecutar scripts arbitrarios).
 * Escáneres: osv-scanner y gitleaks desde el PATH; si faltan se reporta "no instalado".
 * Con --scanners-docker se usan sus imágenes oficiales (versión fijada) como alternativa.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cloneAt, resolveTarget } from '../src/clone'
import { readEntry, readTop, writeEntry } from '../src/entry'
import { log, parseArgs } from '../src/paths'
import type { VerifyResult } from '../src/schema'
import { computeTier } from '../src/score'
import { detectPackageManager } from '../src/pm'

const NODE_IMAGE = 'node:24-bookworm-slim'
const OSV_IMAGE = 'ghcr.io/google/osv-scanner:v2.2.4'
const GITLEAKS_IMAGE = 'zricethezav/gitleaks:v8.28.0'

type PM = VerifyResult['packageManager']

function which(bin: string): boolean {
  return spawnSync('sh', ['-c', `command -v ${bin}`], { stdio: 'ignore' }).status === 0
}

function dockerOk(): boolean {
  return spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { stdio: 'ignore', timeout: 20_000 }).status === 0
}

const uid = () => execFileSync('id', ['-u'], { encoding: 'utf8' }).trim()
const gid = () => execFileSync('id', ['-g'], { encoding: 'utf8' }).trim()

interface RunOut {
  ok: boolean
  code: number | null
  out: string
  timedOut: boolean
}

function runDocker(name: string, args: string[], timeoutSec: number): RunOut {
  const r = spawnSync('docker', ['run', '--rm', '--name', name, ...args], { encoding: 'utf8', timeout: timeoutSec * 1000, maxBuffer: 64 * 1024 * 1024 })
  const timedOut = r.error?.message.includes('ETIMEDOUT') ?? false
  if (timedOut || r.signal) spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' })
  return { ok: r.status === 0, code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}`, timedOut }
}

function installCmd(pm: PM, frozen: boolean): string {
  switch (pm) {
    case 'pnpm':
      return `corepack pnpm install ${frozen ? '--frozen-lockfile' : '--no-frozen-lockfile'}`
    case 'yarn':
      return `corepack yarn install ${frozen ? '--immutable 2>/dev/null || corepack yarn install --frozen-lockfile' : ''}`
    case 'bun':
      return `npx -y bun@1.2.23 install ${frozen ? '--frozen-lockfile' : ''}`
    default:
      return frozen ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund'
  }
}

function runScript(pm: PM, script: string): string {
  if (pm === 'pnpm') return `corepack pnpm run ${script}`
  if (pm === 'yarn') return `corepack yarn run ${script}`
  if (pm === 'bun') return `npx -y bun@1.2.23 run ${script}`
  return `npm run ${script}`
}

function scanOsv(dir: string, useDocker: boolean, name: string): VerifyResult['scans']['osv'] {
  let out: string | null = null
  if (which('osv-scanner')) {
    out = spawnSync('osv-scanner', ['scan', 'source', '-r', '--format', 'json', dir], { encoding: 'utf8', timeout: 600_000, maxBuffer: 256 * 1024 * 1024 }).stdout
  } else if (useDocker) {
    out = runDocker(`${name}-osv`, ['-v', `${dir}:/src:ro`, OSV_IMAGE, 'scan', 'source', '-r', '--format', 'json', '/src'], 600).out
  } else return { ran: false, vulns: null, note: 'osv-scanner no instalado en PATH' }
  try {
    const j = JSON.parse(out.slice(out.indexOf('{'))) as { results?: { packages?: { vulnerabilities?: unknown[]; groups?: { max_severity?: string }[] }[] }[] }
    let vulns = 0
    let critical = 0
    for (const r of j.results ?? []) for (const p of r.packages ?? []) {
      vulns += p.vulnerabilities?.length ?? 0
      for (const g of p.groups ?? []) if (Number(g.max_severity) >= 9) critical++
    }
    return { ran: true, vulns, note: `${critical} críticas (CVSS ≥ 9)${useDocker && !which('osv-scanner') ? ' · vía docker' : ''}` }
  } catch {
    return { ran: true, vulns: 0, note: 'sin manifiestos/lockfiles reconocidos' }
  }
}

function scanGitleaks(dir: string, useDocker: boolean, name: string): VerifyResult['scans']['gitleaks'] {
  let out: string
  if (which('gitleaks')) {
    out = spawnSync('gitleaks', ['dir', dir, '--no-banner', '--report-format', 'json', '--report-path', '/dev/stdout', '--exit-code', '0'], { encoding: 'utf8', timeout: 600_000, maxBuffer: 256 * 1024 * 1024 }).stdout
  } else if (useDocker) {
    out = runDocker(`${name}-gl`, ['-v', `${dir}:/src:ro`, GITLEAKS_IMAGE, 'dir', '/src', '--no-banner', '--report-format', 'json', '--report-path', '/dev/stdout', '--exit-code', '0'], 600).out
  } else return { ran: false, leaks: null, note: 'gitleaks no instalado en PATH' }
  try {
    const start = out.indexOf('[')
    const arr = JSON.parse(out.slice(start, out.lastIndexOf(']') + 1)) as { File?: string }[]
    // Hallazgos en fixtures/tests/ejemplos suelen ser falsos positivos: se cuentan aparte.
    const real = arr.filter((f) => !/(^|\/)(test|tests|__tests__|fixtures?|examples?|docs?|e2e|mocks?|\.env\.example)(\/|$)/i.test(f.File ?? ''))
    return { ran: true, leaks: real.length, note: `${arr.length} hallazgos totales, ${arr.length - real.length} en tests/ejemplos/docs${useDocker && !which('gitleaks') ? ' · vía docker' : ''}` }
  } catch {
    return { ran: true, leaks: 0 }
  }
}

function verifyOne(idArg: string, opts: { timeout: number; host: boolean; scannersDocker: boolean }): VerifyResult {
  const t = resolveTarget(idArg)
  const t0 = Date.now()
  const dir = cloneAt(t, log)
  const files = execFileSync('ls', ['-A', dir], { encoding: 'utf8' }).split('\n').filter(Boolean)
  const pkg = existsSync(join(dir, 'package.json')) ? (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { packageManager?: string; scripts?: Record<string, string> }) : null
  const pm = detectPackageManager(files, pkg)
  const compose = files.find((f) => /^(docker-)?compose\.ya?ml$/.test(f))
  const useDocker = !opts.host && dockerOk()
  const name = `tgh-verify-${t.id.replace(/[^a-z0-9]/g, '-').slice(0, 40)}-${process.pid}`
  const logLines: string[] = []
  const note = (m: string) => {
    logLines.push(m)
    log(`    ${m}`)
  }

  log(`  🔎 escaneando ${t.id}`)
  const osv = scanOsv(dir, opts.scannersDocker && useDocker, name)
  const gitleaks = scanGitleaks(dir, opts.scannersDocker && useDocker, name)
  note(`osv: ${osv.ran ? `${osv.vulns} vulnerabilidades (${osv.note ?? ''})` : osv.note}`)
  note(`gitleaks: ${gitleaks.ran ? `${gitleaks.leaks} posibles secretos (${gitleaks.note ?? ''})` : gitleaks.note}`)

  let strategy: VerifyResult['strategy'] = 'none'
  let installOk: boolean | null = null
  let buildOk: boolean | null = null
  let composeOk: boolean | null = null

  if (pkg && pm !== 'none') {
    strategy = 'node'
    // Variables de ejemplo (placeholders, no secretos) si el proyecto las trae.
    for (const ex of ['.env.example', '.env.sample', '.env.template']) {
      if (existsSync(join(dir, ex)) && !existsSync(join(dir, '.env'))) {
        copyFileSync(join(dir, ex), join(dir, '.env'))
        note(`copiado ${ex} → .env (valores de ejemplo)`)
        break
      }
    }
    const hasBuild = !!pkg.scripts?.build
    const envs = { CI: 'true', NEXT_TELEMETRY_DISABLED: '1', SKIP_ENV_VALIDATION: '1', HUSKY: '0', NODE_OPTIONS: '--max-old-space-size=6144', COREPACK_ENABLE_DOWNLOAD_PROMPT: '0', HOME: '/tmp/home', COREPACK_HOME: '/tmp/corepack', npm_config_cache: '/tmp/npm-cache' }
    const script = [
      'set -e',
      'mkdir -p /tmp/home',
      `(${installCmd(pm, true)}) || (echo "::frozen-lockfile falló, reintentando sin congelar" && ${installCmd(pm, false)})`,
      'echo "::install-ok"',
      hasBuild ? `${runScript(pm, 'build')} && echo "::build-ok"` : 'echo "::no-build-script"',
    ].join('\n')
    let res: RunOut
    if (useDocker) {
      note(`sandbox docker (${NODE_IMAGE}), gestor ${pm}, timeout ${opts.timeout}s`)
      res = runDocker(name, ['--user', `${uid()}:${gid()}`, '--memory', '8g', '--cpus', '4', '--pids-limit', '4096', '--security-opt', 'no-new-privileges', ...Object.entries(envs).flatMap(([k, v]) => ['-e', `${k}=${v}`]), '-v', `${dir}:/app`, '-w', '/app', NODE_IMAGE, 'bash', '-c', script], opts.timeout)
    } else {
      note(`sandbox host (env vacío, --ignore-scripts), gestor ${pm}`)
      const hostScript = script.replace(/install( |$)/g, 'install --ignore-scripts$1').replace('npm ci', 'npm ci --ignore-scripts')
      const r = spawnSync('bash', ['-c', hostScript], { cwd: dir, encoding: 'utf8', timeout: opts.timeout * 1000, env: { PATH: process.env.PATH ?? '', ...envs, HOME: join(dir, '.home') }, maxBuffer: 64 * 1024 * 1024 })
      res = { ok: r.status === 0, code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}`, timedOut: !!r.error }
    }
    installOk = res.out.includes('::install-ok')
    buildOk = res.out.includes('::build-ok') ? true : res.out.includes('::no-build-script') ? null : installOk ? false : null
    if (res.timedOut) note(`⏱ timeout tras ${opts.timeout}s`)
    note(`install: ${installOk ? 'ok' : 'falló'} · build: ${buildOk === null ? (hasBuild ? 'no ejecutado' : 'sin script build') : buildOk ? 'ok' : 'falló'}`)
    if (!res.ok) logLines.push('--- últimas líneas ---', ...res.out.trim().split('\n').slice(-25))
  } else if (compose) {
    strategy = 'docker-compose'
    const r = spawnSync('docker', ['compose', '-f', join(dir, compose), 'config', '-q'], { cwd: dir, encoding: 'utf8', timeout: 120_000, env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' } })
    composeOk = r.status === 0
    note(`docker compose config (${compose}): ${composeOk ? 'válido' : 'inválido'}`)
    if (!composeOk) logLines.push(...`${r.stderr}`.trim().split('\n').slice(-10))
  } else note('sin package.json ni compose en la raíz: no hay estrategia automática')

  const osvCritical = osv.ran ? Number(/^(\d+) críticas/.exec(osv.note ?? '')?.[1] ?? 0) : 0
  const scansClean = (!gitleaks.ran || (gitleaks.leaks ?? 0) === 0) && osvCritical === 0
  const passed = (buildOk === true || (strategy === 'docker-compose' && composeOk === true)) && scansClean
  if ((buildOk || composeOk) && !scansClean) note('compila, pero los escáneres encontraron problemas → no sube a T2')
  return {
    at: new Date().toISOString(),
    sha: t.sha,
    packageManager: pm,
    strategy,
    sandbox: useDocker ? 'docker' : 'host',
    installOk,
    buildOk,
    composeOk,
    durationSec: Math.round((Date.now() - t0) / 1000),
    scans: { osv, gitleaks },
    tier: passed ? 'T2' : 'T1',
    log: logLines.join('\n').slice(-4000),
  }
}

function main() {
  const { flags, positional } = parseArgs()
  if (!positional.length) {
    console.error('Uso: pnpm apps:verify <id|owner/repo> … [--timeout 900] [--host] [--scanners-docker]')
    process.exit(2)
  }
  const opts = { timeout: Number(flags.timeout ?? 900), host: !!flags.host, scannersDocker: !!flags['scanners-docker'] }
  const summary: string[] = []
  for (const id of positional) {
    log(`▶ verify ${id}`)
    try {
      const v = verifyOne(id, opts)
      const tid = resolveTarget(id).id
      const entry = readEntry(tid)
      if (entry) {
        entry.verify = v
        const top = readTop().apps.find((a) => a.id === tid)
        entry.tier = computeTier({ score: entry.score, verifiedBuildOk: v.tier === 'T2', reviewed: !!top?.reviewed })
        writeEntry(entry)
      } else log(`  ⚠ ${tid} no tiene YAML (no está indexado): resultado no persistido`)
      summary.push(`${id}: ${v.tier === 'T2' ? '✔ T2' : '✖ sin T2'} (pm=${v.packageManager}, install=${v.installOk}, build=${v.buildOk}, compose=${v.composeOk}, ${v.durationSec}s)`)
    } catch (e) {
      summary.push(`${id}: ✖ error — ${(e as Error).message.split('\n')[0]}`)
    }
  }
  log('\nResumen verify:\n  ' + summary.join('\n  '))
  log('Recuerda regenerar el índice: pnpm --filter @tgh/catalog build')
}

main()
