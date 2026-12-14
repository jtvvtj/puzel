/**
 * Runner del benchmark: corre cada tarea con un agente solo («base») y con Puzel («puzel»), en carpetas limpias,
 * mide tokens/costo/turnos/herramientas, corre las pruebas de aceptación y guarda una línea JSON por corrida.
 *
 *   pnpm --filter @tgh/bench exec tsx src/run.ts --task saas --mode both --runs 3
 *   pnpm --filter @tgh/bench exec tsx src/run.ts --task all --mode base --runs 1 --model sonnet
 *   pnpm --filter @tgh/bench list
 *
 * Aislamiento (Claude Code): carpeta temporal nueva, sin sesión guardada, sin skills, solo la configuración del
 * proyecto (vacía) y MCP estricto: en «base» ningún servidor MCP; en «puzel» solo Puzel + sus instrucciones.
 * Con ANTHROPIC_API_KEY se usa además --bare (sin hooks, memoria ni CLAUDE.md del usuario).
 * Guardia de disco: antes de cada corrida exige --min-free-gb libres (por defecto 5) en el disco más lleno
 * entre /tmp y C: (WSL), y borra la carpeta al terminar (salvo --keep).
 */
import { spawn } from 'node:child_process'
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, statfsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENT_INSTRUCTIONS } from '@tgh/puzel/agent'
import { acceptance, type CheckResult } from './accept'
import { countLoc, parseClaudeStream, totalTokens, type AgentStats } from './metrics'
import { TASKS, type Task } from './tasks'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '..')
const PUZEL_BIN = resolve(ROOT, '..', 'puzel', 'bin', 'puzel.mjs')
const RESULTS = join(ROOT, 'results')

export type Mode = 'base' | 'puzel'
export interface RunRecord {
  at: string
  task: string
  kind: Task['kind']
  mode: Mode
  model: string
  agent: 'claude'
  run: number
  stats: AgentStats
  tokens: number
  loc: { total: number; installed: number; written: number }
  checks: CheckResult[]
  passed: boolean
  wallMs: number
}

const argv = process.argv.slice(2)
const all = (k: string) => argv.flatMap((a, i) => (a === `--${k}` && argv[i + 1] ? [argv[i + 1]!] : []))
const one = (k: string) => all(k)[0]
const has = (k: string) => argv.includes(`--${k}`)

const TMPFS = 0x01021994

/**
 * GB libres en el disco más lleno (en WSL, C:). Si TMPDIR es un tmpfs (p. ej. /dev/shm, en RAM) no cuenta como disco:
 * solo se exige que le queden 2 GB para la instalación de una corrida.
 */
function freeGb(): number {
  const paths = ['/mnt/c', tmpdir()].filter((p) => existsSync(p))
  return Math.min(...paths.map((p) => {
    const s = statfsSync(p)
    const gb = (Number(s.bavail) * Number(s.bsize)) / 1024 ** 3
    return Number(s.type) === TMPFS ? (gb >= 2 ? Infinity : 0) : gb
  }))
}

/** Argumentos de `claude -p` para una corrida. */
export function claudeArgs(task: Task, mode: Mode, model: string, mcpConfig: string, bare: boolean): string[] {
  const tools = ['Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'Glob', 'Grep', 'TodoWrite']
  if (mode === 'puzel') tools.push('mcp__puzel__puzel_scan', 'mcp__puzel__puzel_plan', 'mcp__puzel__puzel_find', 'mcp__puzel__puzel_show', 'mcp__puzel__puzel_add', 'mcp__puzel__puzel_fit', 'mcp__puzel__puzel_base')
  return [
    '-p',
    task.prompt,
    '--output-format',
    'stream-json',
    '--verbose',
    '--model',
    model,
    '--strict-mcp-config',
    '--mcp-config',
    mcpConfig,
    '--setting-sources',
    'project',
    '--disable-slash-commands',
    '--no-session-persistence',
    '--permission-mode',
    'acceptEdits',
    '--allowedTools',
    tools.join(','),
    ...(mode === 'puzel' ? ['--append-system-prompt', AGENT_INSTRUCTIONS] : []),
    ...(bare ? ['--bare'] : []),
  ]
}

function runAgent(args: string[], cwd: string, timeoutMin: number): Promise<{ out: string; timedOut: boolean }> {
  return new Promise((ok) => {
    const child = spawn('claude', args, { cwd, env: { ...process.env, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (d) => (out += String(d)))
    child.stderr.on('data', (d) => (out += String(d)))
    let timedOut = false
    const t = setTimeout(() => {
      timedOut = true
      child.kill('SIGTERM')
    }, timeoutMin * 60_000)
    child.on('close', () => (clearTimeout(t), ok({ out, timedOut })))
  })
}

async function runOne(task: Task, mode: Mode, model: string, n: number, port: number): Promise<RunRecord> {
  const dir = mkdtempSync(join(tmpdir(), `tgh-bench-${task.id}-${mode}-`))
  const cfgDir = mkdtempSync(join(tmpdir(), 'tgh-bench-cfg-'))
  try {
    if (task.fixture !== 'empty') cpSync(join(ROOT, 'fixtures', task.fixture), dir, { recursive: true })
    const baseline = task.fixture === 'empty' ? 0 : countLoc(dir).total
    const mcp = mode === 'puzel' ? { mcpServers: { puzel: { command: 'node', args: [PUZEL_BIN, 'mcp'] } } } : { mcpServers: {} }
    const cfg = join(cfgDir, 'mcp.json')
    writeFileSync(cfg, JSON.stringify(mcp))
    const bare = !!process.env.ANTHROPIC_API_KEY
    const t0 = Date.now()
    const { out, timedOut } = await runAgent(claudeArgs(task, mode, model, cfg, bare), dir, task.timeoutMin)
    const stats = parseClaudeStream(out)
    if (timedOut) stats.isError = true
    const checks = await acceptance(dir, task.checks, port)
    const rec: RunRecord = {
      at: new Date().toISOString(),
      task: task.id,
      kind: task.kind,
      mode,
      model,
      agent: 'claude',
      run: n,
      stats,
      tokens: totalTokens(stats.usage),
      loc: countLoc(dir, baseline),
      checks,
      passed: !stats.isError && checks.every((c) => c.ok),
      wallMs: Date.now() - t0,
    }
    if (has('keep')) console.log(`  carpeta conservada: ${dir}`)
    return rec
  } finally {
    rmSync(cfgDir, { recursive: true, force: true })
    if (!has('keep')) rmSync(dir, { recursive: true, force: true })
  }
}

async function main() {
  if (has('list')) {
    for (const t of TASKS) console.log(`${t.id.padEnd(10)} ${t.kind.padEnd(14)} ${t.title}`)
    return
  }
  const ids = all('task')
  const tasks = !ids.length || ids.includes('all') ? TASKS : TASKS.filter((t) => ids.includes(t.id) || ids.includes(t.kind))
  if (!tasks.length) throw new Error(`Ninguna tarea coincide con ${ids.join(', ')} (usa --list).`)
  const modeArg = one('mode') ?? 'both'
  const modes: Mode[] = modeArg === 'both' ? ['base', 'puzel'] : [modeArg as Mode]
  const runs = Number(one('runs') ?? 1)
  const model = one('model') ?? 'sonnet'
  const minFree = Number(one('min-free-gb') ?? 5)
  mkdirSync(RESULTS, { recursive: true })
  const file = join(RESULTS, `${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`)
  console.log(`▶ ${tasks.length} tareas × ${modes.join('+')} × ${runs} corridas · modelo ${model} → ${file}`)
  let port = 4600
  for (let n = 1; n <= runs; n++) {
    for (const task of tasks) {
      // alterna el orden de los modos para no favorecer a ninguno (cachés, red)
      for (const mode of n % 2 ? modes : [...modes].reverse()) {
        const free = freeGb()
        if (free < minFree) {
          console.error(`⏹ disco: ${free.toFixed(1)} GB libres < ${minFree} GB; benchmark detenido`)
          return
        }
        console.log(`· ${task.id} · ${mode} · corrida ${n}`)
        const rec = await runOne(task, mode, model, n, port++)
        appendFileSync(file, JSON.stringify(rec) + '\n')
        const fails = rec.checks.filter((c) => !c.ok).map((c) => c.name)
        console.log(`  ${rec.passed ? '✔' : '✖'} ${rec.tokens.toLocaleString('es')} tokens · $${rec.stats.costUsd?.toFixed(3) ?? '?'} · ${rec.stats.turns ?? '?'} turnos · ${rec.loc.written} líneas escritas / ${rec.loc.installed} instaladas${fails.length ? ` · falló: ${fails.join(', ')}` : ''}`)
      }
    }
  }
  console.log(`\nResumen: pnpm --filter @tgh/bench report ${file}`)
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e: unknown) => ((process.exitCode = 1), console.error(`✖ ${(e as Error).message}`)))
