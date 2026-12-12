import { describe, expect, it, vi } from 'vitest'
import type { CloneTarget } from '../src/clone'
import {
  buildScript,
  composeAllHealthy,
  composeRisks,
  decideTier,
  dockerRunArgs,
  hasRealTest,
  hostifyScript,
  installCmd,
  parseGitleaks,
  parseOsv,
  parseSemgrep,
  parseStages,
  pickRotation,
  composeIsolationOverride,
  langPlan,
  pinnedPmVersion,
  semgrepHash,
  verifyTarget,
  DEFAULT_VERIFY_OPTS,
  type ExecFn,
  type VerifyEnv,
} from '../src/verify'

const SHA = 'a'.repeat(40)
const target: CloneTarget = { id: 'acme__app', repo: 'acme/app', url: 'https://github.com/acme/app.git', sha: SHA, pinned: true }

const OSV_CLEAN = JSON.stringify({ results: [{ packages: [{ vulnerabilities: [], groups: [] }] }] })
const OSV_CRIT = JSON.stringify({ results: [{ packages: [{ vulnerabilities: [{}, {}], groups: [{ max_severity: '9.8' }, { max_severity: '5.0' }] }] }] })

interface MockOpts {
  files?: string[]
  pkg?: object | null
  docker?: boolean
  tools?: string[]
  exec?: ExecFn
}

function mockEnv(o: MockOpts = {}) {
  const files = o.files ?? ['package.json', 'pnpm-lock.yaml']
  const tools = new Set(o.tools ?? ['osv-scanner', 'gitleaks'])
  const calls: { cmd: string; args: string[]; env?: Record<string, string> }[] = []
  const exec: ExecFn =
    o.exec ??
    ((cmd, args) => {
      if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
      if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
      if (cmd === 'docker' && args[0] === 'info') return { status: o.docker === false ? 1 : 0, out: '27.0', timedOut: false }
      if (cmd === 'docker' && args[0] === 'run') return { status: 0, out: '::install-ok\n::build-ok\n::test-ok', timedOut: false }
      return { status: 0, out: '', timedOut: false }
    })
  const copies: [string, string][] = []
  const env: VerifyEnv = {
    exec: (cmd, args, opts) => {
      calls.push({ cmd, args, env: opts?.env })
      return exec(cmd, args, opts)
    },
    which: (b) => (b === 'docker' ? o.docker !== false : tools.has(b)),
    listDir: () => files,
    readText: (p) => (p.endsWith('package.json') ? (o.pkg === null ? null : JSON.stringify(o.pkg ?? { scripts: { build: 'vite build', test: 'vitest run' } })) : null),
    exists: () => true,
    copyFile: (a, b) => void copies.push([a, b]),
    clone: vi.fn(() => '/vendor/acme__app'),
    uidGid: () => '1000:1000',
    now: () => 1_700_000_000_000,
    log: () => {},
    hostEnv: { PATH: '/usr/bin' },
  }
  return { env, calls, copies }
}

describe('comandos del sandbox', () => {
  it('install congelado por gestor', () => {
    expect(installCmd('pnpm', true)).toContain('--frozen-lockfile')
    expect(installCmd('pnpm', true)).toContain('--config.strict-dep-builds=false')
    expect(installCmd('npm', true)).toMatch(/^npm ci/)
    expect(installCmd('npm', false)).toMatch(/^npm install/)
    expect(installCmd('yarn', true)).toContain('--immutable')
  })
  it('detecta tests reales', () => {
    expect(hasRealTest({ test: 'vitest run' })).toBe(true)
    expect(hasRealTest({ test: 'echo "Error: no test specified" && exit 1' })).toBe(false)
    expect(hasRealTest({ test: 'jest --watch' })).toBe(false)
    expect(hasRealTest(undefined)).toBe(false)
  })
  it('el script marca etapas y reintenta sin lockfile congelado', () => {
    const s = buildScript('pnpm', { hasBuild: true, runTests: true })
    expect(s).toContain('::install-ok')
    expect(s).toContain('::build-ok')
    expect(s).toContain('::test-ok')
    expect(s).toContain('--no-frozen-lockfile')
    expect(buildScript('npm', { hasBuild: false, runTests: false })).toContain('::no-build-script')
  })
  it('--host nunca ejecuta scripts de instalación', () => {
    const s = hostifyScript(buildScript('npm', { hasBuild: true, runTests: false }))
    expect(s).toContain('npm ci --ignore-scripts')
    expect(s).toContain('npm install --ignore-scripts')
    expect(hostifyScript(installCmd('pnpm', true))).toContain('--ignore-scripts')
  })
  it('docker run sin privilegios ni variables del host', () => {
    const a = dockerRunArgs('n', '/d', '1000:1000', 'echo')
    expect(a).toContain('--cap-drop')
    expect(a).toContain('no-new-privileges')
    expect(a.join(' ')).toContain('/d:/app')
    expect(a.join(' ')).not.toMatch(/TOKEN|SECRET/)
  })
  it('parsea etapas', () => {
    expect(parseStages('::install-ok\n::build-ok', true, false)).toEqual({ installOk: true, buildOk: true, testOk: null })
    expect(parseStages('::install-ok\n::build-fail', true, true)).toEqual({ installOk: true, buildOk: false, testOk: null })
    expect(parseStages('npm ERR!', true, false)).toEqual({ installOk: false, buildOk: null, testOk: null })
    expect(parseStages('::install-ok\n::no-build-script\n::test-fail', false, true)).toEqual({ installOk: true, buildOk: null, testOk: false })
  })
})

describe('parsers de escáneres', () => {
  it('osv: cuenta vulnerabilidades y críticas (CVSS ≥ 9)', () => {
    expect(parseOsv(OSV_CRIT)).toMatchObject({ vulns: 2, critical: 1 })
    expect(parseOsv(`Scanning...\n${OSV_CLEAN}`)).toMatchObject({ vulns: 0, critical: 0 })
    expect(parseOsv('No package sources found')).toBeNull()
  })
  it('gitleaks: separa hallazgos en tests/ejemplos', () => {
    const out = JSON.stringify([{ File: 'src/config.ts' }, { File: 'test/fixtures/key.pem' }, { File: 'examples/demo/.env' }])
    expect(parseGitleaks(out)).toEqual({ total: 3, real: 1 })
    expect(parseGitleaks('nada')).toBeNull()
  })
  it('semgrep: solo cuenta ERROR fuera de tests', () => {
    const out = JSON.stringify({ results: [{ path: 'src/a.ts', extra: { severity: 'ERROR' } }, { path: 'tests/b.ts', extra: { severity: 'ERROR' } }, { path: 'src/c.ts', extra: { severity: 'WARNING' } }] })
    expect(parseSemgrep(out)).toMatchObject({ total: 3, errors: 1 })
  })
  it('semgrep: detalle con rutas relativas a la raíz', () => {
    const out = JSON.stringify({ results: [{ check_id: 'r.sqli', path: '/src/app/db.php', start: { line: 3 }, end: { line: 4 }, extra: { severity: 'ERROR' } }] })
    expect(parseSemgrep(out)?.errorList).toEqual([{ rule: 'r.sqli', path: 'app/db.php', start: 3, end: 4 }])
  })
  it('semgrepHash: cubre el archivo completo y la posición', () => {
    const a = semgrepHash('x\n$q = "SELECT " . $id;\ny', 2, 2)
    expect(semgrepHash('x\n$q  =  "SELECT " . $id;\n  y', 2, 2)).toBe(a) // solo espacios
    expect(semgrepHash('$id = $_GET[1];\n$q = "SELECT " . $id;\ny', 2, 2)).not.toBe(a) // cambia otra línea del archivo
    expect(semgrepHash('x\n$q = "SELECT " . $id;\ny', 3, 3)).not.toBe(a) // otro hallazgo en el mismo archivo
  })
})

describe('docker compose', () => {
  it('detecta configuraciones riesgosas', () => {
    const cfg = JSON.stringify({
      services: {
        a: { privileged: true },
        b: { volumes: [{ type: 'bind', source: '/var/run/docker.sock' }] },
        c: { network_mode: 'host' },
        d: { volumes: [{ type: 'volume', source: 'data' }] },
      },
    })
    const r = composeRisks(cfg)
    expect(r).toHaveLength(3)
    expect(r.join()).toContain('docker.sock')
    expect(composeRisks('basura')).toEqual(['config ilegible'])
  })
  it('binds: dentro del clon ok (crea los que faltan); fuera, symlinks, enlaces rotos, ../ o solapados con escritura, riesgo', () => {
    const svc = (vols: unknown[]) => JSON.stringify({ services: { app: { volumes: vols } } })
    const bind = (source: string, extra = {}) => svc([{ type: 'bind', source, ...extra }])
    const C = '/home/u/tgh/vendor-apps/a'
    const real: Record<string, string> = { [C]: C, [`${C}/data`]: `${C}/data`, [`${C}/evil`]: '/etc', '/home/u/tgh/vendor-apps': '/home/u/tgh/vendor-apps', '/mnt/c': '/mnt/c' }
    const lex = new Set([...Object.keys(real), `${C}/roto`])
    const made: string[] = []
    const clone = {
      dir: C,
      realPath: (p: string) => real[p] ?? null,
      lexists: (p: string) => lex.has(p),
      mkdir: (p: string) => {
        made.push(p)
        real[p] = p
        lex.add(p)
      },
    }
    expect(composeRisks(bind(`${C}/data`), clone)).toEqual([])
    expect(composeRisks(bind(`${C}/uploads`), clone)).toEqual([])
    expect(made).toEqual([`${C}/uploads`])
    expect(composeRisks(bind('/mnt/c'), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/evil`), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/roto`), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/evil/passwd`), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/../b`), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/nuevo`), { ...clone, mkdir: undefined })).toHaveLength(1)
    // la raíz del clon con escritura contiene a ./data → riesgo; en solo lectura, no
    expect(composeRisks(svc([{ type: 'bind', source: C }, { type: 'bind', source: `${C}/data` }]), clone)).toHaveLength(1)
    expect(composeRisks(svc([{ type: 'bind', source: C, read_only: true }, { type: 'bind', source: `${C}/data` }]), clone)).toEqual([])
    // un symlink que apunta dentro del propio clon también se rechaza (podría cambiarse en medio)
    real[`${C}/alias`] = `${C}/data`
    expect(composeRisks(bind(`${C}/alias`), clone)).toHaveLength(1)
    expect(composeRisks(bind(`${C}/uploads`))).toHaveLength(1)
  })
  it('health check: todos running y healthy', () => {
    expect(composeAllHealthy('[{"Service":"db","State":"running","Health":"healthy"},{"Service":"web","State":"running","Health":""}]').healthy).toBe(true)
    expect(composeAllHealthy('{"Service":"db","State":"running","Health":"unhealthy"}\n{"Service":"web","State":"exited"}').healthy).toBe(false)
    expect(composeAllHealthy('').healthy).toBe(false)
  })
})

describe('decisión de tier (solo T2/T3 = verificado)', () => {
  const ok = { strategy: 'node' as const, buildOk: true, composeHealthy: null, osv: { ran: true, critical: 0 }, gitleaks: { ran: true, leaks: 0 }, semgrep: { ran: false, findings: null } }
  it('compila + escáneres limpios → T2', () => expect(decideTier(ok).tier).toBe('T2'))
  it('sin escáneres no hay verificado', () => {
    expect(decideTier({ ...ok, osv: { ran: false, critical: 0 } }).tier).toBe('T1')
    expect(decideTier({ ...ok, gitleaks: { ran: false, leaks: null } }).tier).toBe('T1')
  })
  it('críticas, secretos o semgrep ERROR bloquean', () => {
    expect(decideTier({ ...ok, osv: { ran: true, critical: 1 } }).reasons[0]).toMatch(/críticas/)
    expect(decideTier({ ...ok, gitleaks: { ran: true, leaks: 2 } }).tier).toBe('T1')
    expect(decideTier({ ...ok, semgrep: { ran: true, findings: 1 } }).tier).toBe('T1')
  })
  it('compose solo cuenta si quedó healthy', () => {
    expect(decideTier({ ...ok, strategy: 'docker-compose', buildOk: null, composeHealthy: true }).tier).toBe('T2')
    expect(decideTier({ ...ok, strategy: 'docker-compose', buildOk: null, composeHealthy: null }).tier).toBe('T1')
  })
})

describe('verifyTarget (entorno simulado)', () => {
  it('proyecto node en docker que compila → T2', () => {
    const { env, calls } = mockEnv({ files: ['package.json', 'pnpm-lock.yaml', '.env.example'] })
    const v = verifyTarget(target, DEFAULT_VERIFY_OPTS, env)
    expect(env.clone).toHaveBeenCalledWith(target)
    expect(v).toMatchObject({ sha: SHA, packageManager: 'pnpm', strategy: 'node', sandbox: 'docker', installOk: true, buildOk: true, testOk: true, tier: 'T2' })
    const run = calls.find((c) => c.cmd === 'docker' && c.args[0] === 'run')!
    expect(run.args).toContain('node:24-bookworm-slim')
    // al proceso docker solo le llega el entorno mínimo del host
    expect(run.env).toEqual({ PATH: '/usr/bin' })
  })
  it('copia .env.example a .env', () => {
    const { env, copies } = mockEnv({ files: ['package.json', '.env.example'] })
    verifyTarget(target, DEFAULT_VERIFY_OPTS, env)
    expect(copies).toEqual([['/vendor/acme__app/.env.example', '/vendor/acme__app/.env']])
  })
  it('build que falla → T1 con log', () => {
    const { env } = mockEnv({
      exec: (cmd, args) => {
        if (cmd === 'docker' && args[0] === 'run') return { status: 1, out: '::install-ok\n::build-fail\nError: boom', timedOut: false }
        if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    const v = verifyTarget(target, DEFAULT_VERIFY_OPTS, env)
    expect(v.buildOk).toBe(false)
    expect(v.tier).toBe('T1')
    expect(v.log).toContain('Error: boom')
  })
  it('osv con vulnerabilidades (exit 1 y progreso en stderr) bloquea T2: se parsea solo stdout', () => {
    const { env } = mockEnv({
      exec: (cmd, args) => {
        if (cmd === 'osv-scanner') return { status: 1, out: OSV_CRIT + '\nScanned /src/pnpm-lock.yaml file and found 596 packages\n', stdout: OSV_CRIT, timedOut: false }
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        if (cmd === 'docker' && args[0] === 'run') return { status: 0, out: '::install-ok\n::build-ok\n::test-ok', timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    const v = verifyTarget(target, DEFAULT_VERIFY_OPTS, env)
    expect(v.scans.osv).toMatchObject({ ran: true, vulns: 2 })
    expect(v.tier).toBe('T1')
  })
  it('sin escáneres instalados no sube a T2 aunque compile', () => {
    const { env } = mockEnv({ tools: [] })
    const v = verifyTarget(target, DEFAULT_VERIFY_OPTS, env)
    expect(v.buildOk).toBe(true)
    expect(v.scans.osv.ran).toBe(false)
    expect(v.tier).toBe('T1')
  })
  it('--host: bash con entorno vacío e --ignore-scripts', () => {
    const { env, calls } = mockEnv({
      exec: (cmd) => {
        if (cmd === 'bash') return { status: 0, out: '::install-ok\n::build-ok', timedOut: false }
        if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    const v = verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, host: true, runTests: false }, env)
    const bash = calls.find((c) => c.cmd === 'bash')!
    expect(bash.args[1]).toContain('--ignore-scripts')
    expect(Object.keys(bash.env!).some((k) => /TOKEN/.test(k))).toBe(false)
    expect(v.sandbox).toBe('host')
    expect(v.tier).toBe('T2')
  })
  it('compose sin --compose-up queda en T1; con --compose-up healthy → T2', () => {
    const composeExec: ExecFn = (cmd, args) => {
      if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
      if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
      if (args.includes('config')) return { status: 0, out: JSON.stringify({ services: { web: { image: 'nginx' } } }), timedOut: false }
      if (args.includes('ps')) return { status: 0, out: '[{"Service":"web","State":"running","Health":"healthy"}]', timedOut: false }
      return { status: 0, out: '', timedOut: false }
    }
    const a = mockEnv({ files: ['compose.yaml'], pkg: null, exec: composeExec })
    expect(verifyTarget(target, DEFAULT_VERIFY_OPTS, a.env)).toMatchObject({ strategy: 'docker-compose', composeOk: true, composeHealthy: null, tier: 'T1' })
    const b = mockEnv({ files: ['compose.yaml'], pkg: null, exec: composeExec })
    const v = verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, composeUp: true }, b.env)
    expect(v).toMatchObject({ composeHealthy: true, tier: 'T2' })
    // siempre se baja el stack al terminar
    expect(b.calls.some((c) => c.args.includes('down'))).toBe(true)
  })
  it('--compose-up solo borra las imágenes de su compose que no existían antes', () => {
    const exec: ExecFn = (cmd, args) => {
      if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
      if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
      if (args.includes('--images')) return { status: 0, out: 'postgres:16\nacme/app:1.0\npostgres:16\n', timedOut: false }
      if (args.includes('config')) return { status: 0, out: JSON.stringify({ services: { web: { image: 'acme/app:1.0' }, db: { image: 'postgres:16' } } }), timedOut: false }
      // postgres:16 ya estaba en la máquina (de otro proyecto); acme/app:1.0 la baja esta verificación
      if (args[0] === 'image' && args[1] === 'inspect') return { status: args.includes('postgres:16') ? 0 : 1, out: '', timedOut: false }
      if (args.includes('ps')) return { status: 0, out: '[{"Service":"web","State":"running","Health":"healthy"}]', timedOut: false }
      return { status: 0, out: '', timedOut: false }
    }
    const m = mockEnv({ files: ['compose.yaml'], pkg: null, exec })
    verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, composeUp: true }, m.env)
    const rm = m.calls.filter((c) => c.args[0] === 'image' && c.args[1] === 'rm')
    expect(rm).toHaveLength(1)
    expect(rm[0]!.args.slice(2)).toEqual(['acme/app:1.0'])
    // el borrado ocurre después de bajar el stack
    const iDown = m.calls.findIndex((c) => c.args.includes('down'))
    expect(m.calls.indexOf(rm[0]!)).toBeGreaterThan(iDown)
  })

  it('compose riesgoso no se levanta', () => {
    const { env, calls } = mockEnv({
      files: ['docker-compose.yml'],
      pkg: null,
      exec: (cmd, args) => {
        if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        if (args.includes('config')) return { status: 0, out: JSON.stringify({ services: { x: { privileged: true } } }), timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    const v = verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, composeUp: true }, env)
    expect(v.composeHealthy).toBe(false)
    expect(calls.some((c) => c.args.includes('up'))).toBe(false)
  })
  it('sin package.json, compose, go.mod ni .sln: estrategia none', () => {
    const { env } = mockEnv({ files: ['main.rs', 'README.md'], pkg: null })
    expect(verifyTarget(target, DEFAULT_VERIFY_OPTS, env)).toMatchObject({ strategy: 'none', packageManager: 'none', tier: 'T1' })
  })
})

describe('tandas rotativas', () => {
  it('primero nunca verificados, luego los más viejos', () => {
    const items = [
      { id: 'a', verifiedAt: '2026-10-01' },
      { id: 'b', verifiedAt: null },
      { id: 'c', verifiedAt: '2026-01-01' },
      { id: 'd', verifiedAt: null },
    ]
    expect(pickRotation(items, 3)).toEqual(['b', 'd', 'c'])
    expect(pickRotation(items, 0)).toEqual([])
  })
})

describe('semgrep revisado a mano', () => {
  const SEMGREP_OUT = JSON.stringify({ results: [{ check_id: 'r.sqli', path: '/src/app/db.php', start: { line: 1 }, end: { line: 1 }, extra: { severity: 'ERROR' } }] })
  const run = (fileText: string, reviewed: { rule: string; path: string; hash: string }[]) => {
    const m = mockEnv({
      tools: ['osv-scanner', 'gitleaks'],
      exec: (cmd, args) => {
        if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        if (cmd === 'docker' && args[0] === 'info') return { status: 0, out: '27.0', timedOut: false }
        if (cmd === 'docker' && args.includes('semgrep')) return { status: 0, out: SEMGREP_OUT, timedOut: false }
        if (cmd === 'docker' && args[0] === 'run') return { status: 0, out: '::install-ok\n::build-ok\n::test-ok', timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    const base = m.env.readText
    m.env.readText = (p) => (p.endsWith('db.php') ? fileText : base(p))
    return verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, scannersDocker: true, semgrepReviewed: reviewed }, m.env)
  }
  const code = '$q = "SELECT 1";'
  const hash = semgrepHash(code, 1, 1)

  it('sin revisión bloquea T2 y guarda el detalle', () => {
    const v = run(code, [])
    expect(v.tier).toBe('T1')
    expect(v.scans.semgrep?.errors).toEqual([{ rule: 'r.sqli', path: 'app/db.php', line: 1, hash, reviewed: false, status: 'pendiente' }])
  })
  it('revisado con la misma huella deja de bloquear', () => {
    const v = run(code, [{ rule: 'r.sqli', path: 'app/db.php', hash }])
    expect(v.scans.semgrep).toMatchObject({ findings: 0, reviewed: 1 })
    expect(v.tier).toBe('T2')
  })
  it('si el código cambió, la revisión vieja no aplica', () => {
    const v = run('$q = "SELECT " . $_GET["id"];', [{ rule: 'r.sqli', path: 'app/db.php', hash }])
    expect(v.scans.semgrep?.findings).toBe(1)
    expect(v.tier).toBe('T1')
  })
})

describe('gestor de paquetes en el sandbox', () => {
  it('fija la versión exacta de engines solo si no hay packageManager', () => {
    expect(pinnedPmVersion('pnpm', { engines: { pnpm: '12.3.4' } })).toBe('12.3.4')
    expect(pinnedPmVersion('pnpm', { engines: { pnpm: '>=9' } })).toBeNull()
    expect(pinnedPmVersion('pnpm', { packageManager: 'pnpm@9.0.0', engines: { pnpm: '12.3.4' } })).toBeNull()
    expect(pinnedPmVersion('npm', { engines: { npm: '10.0.0' } })).toBeNull()
  })
  it('el script deja pnpm/yarn en el PATH y activa la versión fijada', () => {
    const s = buildScript('pnpm', { hasBuild: true, runTests: false, pmVersion: '12.3.4' })
    expect(s).toContain('corepack enable --install-directory "$HOME/bin" pnpm yarn')
    expect(s).toContain('corepack prepare pnpm@12.3.4 --activate')
    expect(s.indexOf('corepack enable')).toBeLessThan(s.indexOf('install --frozen-lockfile'))
  })
})

describe('estrategias go, cargo y dotnet', () => {
  it('go: imagen según go.mod y etapas marcadas', () => {
    const p = langPlan(['go.mod', 'main.go'], (f) => (f === 'go.mod' ? 'module x\n\ngo 1.26.1\n' : null), true)
    expect(p?.lang).toBe('go')
    expect(p?.image).toBe('golang:1.26-bookworm')
    expect(p?.script).toContain('go build ./...')
    expect(p?.script).toContain('::test-ok')
  })
  it('dotnet: SDK de global.json y la solución de la raíz', () => {
    const p = langPlan(['global.json', 'Jellyfin.sln'], (f) => (f === 'global.json' ? '{"sdk":{"version":"10.0.0"}}' : null), false)
    expect(p?.image).toBe('mcr.microsoft.com/dotnet/sdk:10.0')
    expect(p?.script).toContain('dotnet build "Jellyfin.sln" -c Release')
    expect(p?.script).not.toContain('dotnet test')
  })
  it('cargo: toolchain fijo de rust-toolchain.toml, --locked con Cargo.lock', () => {
    const p = langPlan(['Cargo.toml', 'Cargo.lock', 'rust-toolchain.toml'], (f) => (f === 'rust-toolchain.toml' ? '[toolchain]\nchannel = "1.85.0"\n' : null), true)
    expect(p?.lang).toBe('cargo')
    expect(p?.image).toBe('rust:1.85.0-bookworm')
    expect(p?.script).toContain('cargo build --locked')
    expect(p?.script).toContain('::test-ok')
  })
  it('cargo: sin toolchain fijo usa la estable y sin Cargo.lock no exige --locked', () => {
    const p = langPlan(['Cargo.toml'], () => null, false)
    expect(p?.image).toBe('rust:1-bookworm')
    expect(p?.script).toContain('cargo build;')
    expect(p?.script).not.toContain('--locked')
    expect(p?.script).not.toContain('cargo test')
  })
  it('cargo: rust-toolchain con nightly no inventa versión', () => {
    expect(langPlan(['Cargo.toml'], (f) => (f === 'rust-toolchain' ? 'nightly-2025-01-01\n' : null), false)?.image).toBe('rust:1-bookworm')
  })
  it('sin go.mod ni .sln no hay plan', () => {
    expect(langPlan(['README.md'], () => null, true)).toBeNull()
  })
  it('verifyTarget usa la imagen del SDK y la borra si la bajó', () => {
    const exec: ExecFn = (cmd, args) => {
      if (cmd === 'osv-scanner') return { status: 0, out: OSV_CLEAN, timedOut: false }
      if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
      if (args[0] === 'info') return { status: 0, out: '27', timedOut: false }
      if (args[0] === 'image' && args[1] === 'inspect') return { status: 1, out: '', timedOut: false }
      if (args[0] === 'run') return { status: 0, out: '::install-ok\n::build-ok\n::test-ok', timedOut: false }
      return { status: 0, out: '', timedOut: false }
    }
    const m = mockEnv({ files: ['go.mod'], pkg: null, exec })
    m.env.readText = (p) => (p.endsWith('go.mod') ? 'module x\ngo 1.27.2\n' : null)
    const v = verifyTarget(target, DEFAULT_VERIFY_OPTS, m.env)
    expect(v.strategy).toBe('go')
    expect(v.buildOk).toBe(true)
    expect(m.calls.find((c) => c.args[0] === 'run')?.args).toContain('golang:1.27-bookworm')
    expect(m.calls.some((c) => c.args[0] === 'image' && c.args[1] === 'rm' && c.args[2] === 'golang:1.27-bookworm')).toBe(true)
  })
})

describe('hallazgos reales: verificado con observaciones', () => {
  const OSV_CRIT = JSON.stringify({
    results: [{ source: { path: '/src/pnpm-lock.yaml' }, packages: [{ package: { name: 'lodash', version: '4.17.0' }, vulnerabilities: [{}], groups: [{ ids: ['GHSA-x'], max_severity: '9.8' }] }] }],
  })
  const run = (osvReviewed: { id: string; pkg: string; version: string; verdict?: 'falso-positivo' | 'real'; detail?: string }[]) => {
    const m = mockEnv({
      tools: ['gitleaks'],
      exec: (cmd, args) => {
        if (cmd === 'gitleaks') return { status: 0, out: '[]', timedOut: false }
        if (cmd === 'docker' && args[0] === 'info') return { status: 0, out: '27', timedOut: false }
        if (cmd === 'docker' && args.some((a) => a.includes('osv-scanner'))) return { status: 0, out: OSV_CRIT, timedOut: false }
        if (cmd === 'docker' && args[0] === 'run') return { status: 0, out: '::install-ok\n::build-ok\n::test-ok', timedOut: false }
        return { status: 0, out: '', timedOut: false }
      },
    })
    return verifyTarget(target, { ...DEFAULT_VERIFY_OPTS, scannersDocker: true, osvReviewed }, m.env)
  }
  it('una crítica sin revisar bloquea', () => {
    const v = run([])
    expect(v.tier).toBe('T1')
    expect(v.scans.osv.criticals).toEqual([{ id: 'GHSA-x', pkg: 'lodash', version: '4.17.0', source: 'pnpm-lock.yaml', status: 'pendiente' }])
  })
  it('falso positivo revisado: T2 limpio', () => {
    const v = run([{ id: 'GHSA-x', pkg: 'lodash', version: '4.17.0' }])
    expect(v.tier).toBe('T2')
    expect(v.observations).toBeUndefined()
  })
  it('real revisado: T2 con observación visible', () => {
    const v = run([{ id: 'GHSA-x', pkg: 'lodash', version: '4.17.0', verdict: 'real', detail: 'prototype pollution en runtime' }])
    expect(v.tier).toBe('T2')
    expect(v.observations).toEqual([{ kind: 'osv', ref: 'GHSA-x · lodash@4.17.0', detail: 'prototype pollution en runtime' }])
  })
  it('otra versión del paquete no hereda la revisión', () => {
    expect(run([{ id: 'GHSA-x', pkg: 'lodash', version: '4.17.1' }]).tier).toBe('T1')
  })
})

describe('compose aislado', () => {
  it('quita puertos del host y container_name fijos', () => {
    const cfg = JSON.stringify({ services: { db: { ports: [{ published: '5432', target: 5432 }], container_name: 'listmonk_db' }, app: { image: 'x' } } })
    expect(composeIsolationOverride(cfg)).toBe('services:\n  "db":\n    ports: !reset []\n    container_name: !reset null\n')
    expect(composeIsolationOverride(JSON.stringify({ services: { app: { image: 'x' } } }))).toBeNull()
  })
})
