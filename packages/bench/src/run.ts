/**
 * Runner del benchmark: corre cada tarea con un agente solo («base») y con Puzel («puzel»), en carpetas limpias,
 * mide tokens/costo/turnos/herramientas, corre las pruebas de aceptación y guarda una línea JSON por corrida.
 *
 *   pnpm --filter @puzel/bench exec tsx src/run.ts --task saas --mode both --runs 3
 *   pnpm --filter @puzel/bench exec tsx src/run.ts --task all --mode base --runs 1 --model sonnet
 *   pnpm --filter @puzel/bench list
 *
 * Aislamiento (Claude Code): carpeta temporal nueva, sin sesión guardada, sin skills, solo la configuración del
 * proyecto (vacía) y MCP estricto: en «base» ningún servidor MCP; en «puzel» solo Puzel + sus instrucciones.
 * Con ANTHROPIC_API_KEY se usa además --bare (sin hooks, memoria ni CLAUDE.md del usuario).
 * Guardia de disco: antes de cada corrida exige --min-free-gb libres (por defecto 5) en el disco más lleno
 * entre /tmp y C: (WSL), y borra la carpeta al terminar (salvo --keep).
 */
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync, statfsSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENT_INSTRUCTIONS } from '@puzel/puzel/agent'
import { acceptance, finalChecks, type CheckResult } from './accept'
import { countLoc, parseClaudeStream, parseOpencodeJson, totalTokens, type AgentStats } from './metrics'
import { parseCsv } from './tablas'
import { juzgar, type Juicio } from './juez'
import { TASKS as BASE_TASKS, type Task } from './tasks'
import { TAREAS_REGLAS } from './tareas-reglas'

const TASKS = [...BASE_TASKS, ...TAREAS_REGLAS]

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '..')
const PUZEL_BIN = resolve(ROOT, '..', 'puzel', 'bin', 'puzel.mjs')
const RESULTS = join(ROOT, 'results')

export type Mode = 'base' | 'puzel'
export type Agent = 'claude' | 'opencode'
export interface RunRecord {
  at: string
  task: string
  kind: Task['kind']
  mode: Mode
  model: string
  agent: Agent
  run: number
  stats: AgentStats
  tokens: number
  loc: { total: number; installed: number; written: number }
  checks: CheckResult[]
  passed: boolean
  wallMs: number
  /** cómo usó Puzel: herramientas en orden y cuántas veces cada una (las instrucciones piden una sola plan y una sola add) */
  usoPuzel?: { secuencia: string[]; veces: Record<string, number> }
  /** piezas que Puzel encajó y cuáles importa de verdad el código del agente */
  piezas?: { encajadas: string[]; usadas: string[] }
  /** apps completas: qué reglas de calidad cumple */
  juicio?: Juicio
  /** carpeta con el registro completo (eventos, resumen, código, capturas) */
  registro?: string
  /** etapa de la fase escalonada y commit de Puzel con que se corrió */
  etapa?: number
  version?: string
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
  if (mode === 'puzel') tools.push('mcp__puzel__puzel_scan', 'mcp__puzel__puzel_plan', 'mcp__puzel__puzel_find', 'mcp__puzel__puzel_show', 'mcp__puzel__puzel_add', 'mcp__puzel__puzel_fit', 'mcp__puzel__puzel_base', 'mcp__puzel__puzel_analizar', 'mcp__puzel__puzel_infra', 'mcp__puzel__puzel_mapa', 'mcp__puzel__puzel_reglas')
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

/** Argumentos de `opencode run` para una corrida (la config y el agente Puzel van en un XDG temporal, ver runOne). */
export function opencodeArgs(task: Task, mode: Mode, model: string, dir?: string): string[] {
  return ['run', task.prompt, '--format', 'json', '--model', model, '--auto', '--pure', ...(dir ? ['--dir', dir] : []), ...(mode === 'puzel' ? ['--agent', 'puzel'] : [])]
}

/**
 * Config aislada de OpenCode: XDG_CONFIG_HOME y XDG_DATA_HOME temporales. Solo la credencial del usuario entra, por
 * enlace (no se copia ni se toca su config ni su historial). En «puzel», el MCP de Puzel y el agente con sus
 * instrucciones; en «base», nada.
 */
function opencodeEnv(cfgDir: string, mode: Mode, dir: string): Record<string, string> {
  const conf = join(cfgDir, 'config', 'opencode')
  const data = join(cfgDir, 'data', 'opencode')
  mkdirSync(join(conf, 'agent'), { recursive: true })
  mkdirSync(data, { recursive: true })
  const auth = join(homedir(), '.local', 'share', 'opencode', 'auth.json')
  if (existsSync(auth)) symlinkSync(auth, join(data, 'auth.json'))
  // sin salir de la carpeta del proyecto: algunas corridas leían la copia de Puzel (el código de Puzel y hasta las tareas
  // del benchmark). OpenCode lo hace cumplir en sus herramientas de archivos; en bash es solo un aviso, por eso además
  // `salioDeCarpeta` marca esas corridas para dejarlas fuera de las comparaciones.
  const cfg: Record<string, unknown> = { $schema: 'https://opencode.ai/config.json', permission: { external_directory: 'deny' } }
  if (mode === 'puzel') {
    // la carpeta del proyecto va explícita: OpenCode no lanza el MCP desde ella, y Puzel no escribe fuera
    cfg.mcp = { puzel: { type: 'local', command: ['node', PUZEL_BIN, 'mcp'], enabled: true, timeout: 600_000, environment: { PUZEL_ROOT: dir } } }
    writeFileSync(join(conf, 'agent', 'puzel.md'), `---\ndescription: Arma apps con piezas de la biblioteca de Puzel\nmode: primary\n---\n\n${AGENT_INSTRUCTIONS}\n`)
  }
  writeFileSync(join(conf, 'opencode.json'), JSON.stringify(cfg, null, 2))
  return {
    XDG_CONFIG_HOME: join(cfgDir, 'config'),
    XDG_DATA_HOME: join(cfgDir, 'data'),
    XDG_STATE_HOME: join(cfgDir, 'state'),
    // sin reglas ni skills de Claude Code del usuario (OpenCode las lee por compatibilidad)
    OPENCODE_DISABLE_CLAUDE_CODE: '1',
    OPENCODE_DISABLE_CLAUDE_CODE_PROMPT: '1',
    OPENCODE_DISABLE_CLAUDE_CODE_SKILLS: '1',
    OPENCODE_DISABLE_AUTOUPDATE: '1',
    PWD: dir,
  }
}

/** Herramientas de Puzel en el orden en que se llamaron (de los pasos ya resumidos: «puzel_plan {...}»). */
export function puzelUse(stats: AgentStats): { secuencia: string[]; veces: Record<string, number> } {
  const secuencia = (stats.steps ?? []).flatMap((st) => st.actions.map((a) => /^(puzel_\w+)/.exec(a)?.[1]).filter((x): x is string => !!x))
  const veces: Record<string, number> = {}
  for (const t of secuencia) veces[t] = (veces[t] ?? 0) + 1
  return { secuencia, veces }
}

/** Piezas de puzel.json y las que el código del agente importa de verdad (fuera de las carpetas de las piezas). */
export function piecesUsed(dir: string): { encajadas: string[]; usadas: string[] } {
  let encajadas: string[] = []
  try {
    encajadas = (JSON.parse(readFileSync(join(dir, 'puzel.json'), 'utf8')) as { pieces?: string[] }).pieces ?? []
  } catch {
    return { encajadas, usadas: [] }
  }
  // todo el proyecto (Expo Router usa app/, otras apps la raíz), sin las piezas copiadas: las encajadas por carpeta y
  // las arrastradas como dependencia por su cabecera «Origen:»
  const own: string[] = []
  const walk = (d: string) => {
    for (const e of existsSync(d) ? readdirSyncSafe(d) : []) {
      if (e === 'node_modules' || e === 'dist' || e === 'build' || e.startsWith('.')) continue
      const p = join(d, e)
      if (/\/components\/[^/]+\/[^/]+$/.test(p) && encajadas.some((id) => p.endsWith(`components/${id}`))) continue
      if (statSafe(p)?.isDirectory()) walk(p)
      else if (/\.(tsx?|jsx?)$/.test(e)) {
        const text = readFileSync(p, 'utf8')
        if (!/^\/\*[\s\S]{0,40}\* Origen: /.test(text)) own.push(text)
      }
    }
  }
  walk(dir)
  const code = own.join('\n')
  return { encajadas, usadas: encajadas.filter((id) => code.includes(`components/${id}/`)) }
}
const readdirSyncSafe = (d: string) => {
  try {
    return readdirSync(d)
  } catch {
    return []
  }
}
const statSafe = (p: string) => {
  try {
    return statSync(p)
  } catch {
    return null
  }
}

const CSV_HEAD = 'fecha,tarea,tipo,agente,modelo,modo,corrida,paso,tokens,entrada,salida,cache_leida,costo_usd,turnos,segundos,lineas_escritas,lineas_instaladas,piezas_encajadas,piezas_usadas,herramientas_puzel,fallas,carpeta,etapa,version'
const csvCell = (v: unknown) => {
  const t = v == null ? '' : String(v)
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
export function csvRow(r: RunRecord): string {
  return [
    r.at, r.task, r.kind, r.agent, r.model, r.mode, r.run, r.passed ? 'si' : 'no', r.tokens, r.stats.usage.input, r.stats.usage.output, r.stats.usage.cacheRead,
    r.stats.costUsd?.toFixed(4) ?? '', r.stats.turns ?? '', Math.round(r.wallMs / 1000), r.loc.written, r.loc.installed,
    r.piezas?.encajadas.length ?? 0, r.piezas?.usadas.length ?? 0, (r.usoPuzel?.secuencia ?? []).map((t) => t.replace(/^puzel_/, '')).join(' > '), r.checks.filter((c) => !c.ok).map((c) => c.name).join(' | '), r.registro ?? '', r.etapa ?? '', r.version ?? '',
  ].map(csvCell).join(',')
}
/** Clave de --resume: con etapa, una corrida por (tarea, agente, modelo, modo, etapa); sin etapa, por número de corrida. */
const keyOf = (task: string, agent: string, model: string, mode: string, run: number | string, etapa?: number | string) =>
  etapa ? `${task}|${agent}|${model}|${mode}|e${etapa}` : `${task}|${agent}|${model}|${mode}|${run}`

/** Agrega las columnas etapa y version a un corridas.csv viejo (las filas previas quedan como etapa 1). */
export function migrateCsv(text: string, version = 'previa'): string {
  const [head, ...rest] = text.split('\n')
  if (!head || head.includes(',etapa,version')) return text
  return [`${head},etapa,version`, ...rest.map((l) => (l.trim() ? `${l},1,${version}` : l))].join('\n')
}

/** Cierra lo que el agente dejó corriendo dentro de la carpeta de la corrida (p. ej. su propio vite preview). */
function killStrays(dir: string) {
  const inside = () =>
    readdirSyncSafe('/proc')
      .filter((x) => /^\d+$/.test(x) && Number(x) !== process.pid)
      .filter((pid) => {
        try {
          const cwd = readlinkSync(`/proc/${pid}/cwd`).replace(/ \(deleted\)$/, '')
          return cwd === dir || cwd.startsWith(dir + '/')
        } catch {
          return false // ya terminó o es de otro usuario
        }
      })
  const signal = (pids: string[], s: NodeJS.Signals) => {
    for (const pid of pids)
      try {
        process.kill(Number(pid), s)
      } catch {
        /* ya terminó */
      }
  }
  const first = inside()
  if (!first.length) return
  signal(first, 'SIGTERM')
  // lo que ignora la señal (un opencode colgado, un navegador que lanzó el agente) se cierra a la fuerza
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500)
  signal(inside(), 'SIGKILL')
}

/**
 * Cada agente con sus propios procesos: no ve los de otras corridas ni los del usuario. Un `pkill node` del agente
 * mataba las apps que se estaban comprobando al lado; y al terminar se cierra todo lo que dejó abierto.
 */
export function propios(cmd: string, args: string[]): [string, string[]] {
  const u = ['--map-current-user', '-pf', '--kill-child', '--mount-proc']
  return spawnSync('unshare', [...u, 'true'], { stdio: 'ignore' }).status === 0 ? ['unshare', [...u, cmd, ...args]] : [cmd, args]
}

/** ¿El servidor de Puzel arranca y ofrece sus herramientas? Sin esto, una corrida «con Puzel» sería en verdad sin él. */
export function puzelArranca(bin = PUZEL_BIN): boolean {
  const pedidos = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'bench', version: '1' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  ]
  // sh mantiene la entrada abierta un momento: al cerrarse, el servidor termina
  const r = spawnSync('sh', ['-c', '(cat; sleep 8) | node "$0" mcp', bin], { input: pedidos.map((p) => `${JSON.stringify(p)}\n`).join(''), encoding: 'utf8', timeout: 60_000 })
  return r.stdout.includes('puzel_plan')
}

export function runAgent(cmd: string, args: string[], cwd: string, timeoutMin: number, extraEnv: Record<string, string> = {}): Promise<{ out: string; timedOut: boolean }> {
  return new Promise((ok) => {
    const child = spawn(cmd, args, { cwd, env: { ...process.env, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', PWD: cwd, ...extraEnv }, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (d) => (out += String(d)))
    child.stderr.on('data', (d) => (out += String(d)))
    let timedOut = false
    const t = setTimeout(() => {
      timedOut = true
      // `unshare --fork` ignora SIGTERM; con SIGKILL, --kill-child cierra todo lo de adentro
      child.kill(cmd === 'unshare' ? 'SIGKILL' : 'SIGTERM')
    }, timeoutMin * 60_000)
    child.on('close', () => (clearTimeout(t), ok({ out, timedOut })))
  })
}

async function runOne(task: Task, mode: Mode, model: string, n: number, port: number, agent: Agent = 'claude', saveDir?: string, etapa?: { n: number; version: string }): Promise<RunRecord> {
  const dir = mkdtempSync(join(tmpdir(), `puzel-bench-${task.id}-${mode}-`))
  const cfgDir = mkdtempSync(join(tmpdir(), 'puzel-bench-cfg-'))
  try {
    if (task.fixture !== 'empty') cpSync(join(ROOT, 'fixtures', task.fixture), dir, { recursive: true })
    const baseline = task.fixture === 'empty' ? 0 : countLoc(dir).total
    const t0 = Date.now()
    let out: string
    let timedOut: boolean
    if (agent === 'opencode') {
      ;({ out, timedOut } = await runAgent(...propios('opencode', opencodeArgs(task, mode, model, dir)), dir, task.timeoutMin, opencodeEnv(cfgDir, mode, dir)))
    } else {
      const mcp = mode === 'puzel' ? { mcpServers: { puzel: { command: 'node', args: [PUZEL_BIN, 'mcp'], env: { PUZEL_ROOT: dir } } } } : { mcpServers: {} }
      const cfg = join(cfgDir, 'mcp.json')
      writeFileSync(cfg, JSON.stringify(mcp))
      ;({ out, timedOut } = await runAgent('claude', claudeArgs(task, mode, model, cfg, !!process.env.ANTHROPIC_API_KEY), dir, task.timeoutMin))
    }
    killStrays(dir)
    const stats = agent === 'opencode' ? parseOpencodeJson(out) : parseClaudeStream(out)
    if (timedOut) {
      stats.isError = true
      stats.final = `(se cortó a los ${task.timeoutMin} min)\n${stats.final}`
    }
    const reg = saveDir ? join(saveDir, task.id, `${agent}-${model.replace(/[^\w.-]+/g, '_')}`, mode, etapa ? `etapa-${etapa.n}` : `corrida-${n}`) : undefined
    const checks = [...(await acceptance(dir, task.checks, port, reg ? join(reg, 'capturas') : undefined)), ...finalChecks(task.checks, stats.final)]
    const juicio = task.reglas ? await juzgar(dir, task, reg ? join(reg, 'capturas') : undefined) : undefined
    if (juicio) checks.push({ name: 'arranca', ok: juicio.arranca, detail: juicio.arranca ? undefined : juicio.reglas[0]?.detalle })
    const rec: RunRecord = {
      at: new Date().toISOString(),
      task: task.id,
      kind: task.kind,
      mode,
      model,
      agent,
      run: n,
      stats,
      tokens: totalTokens(stats.usage),
      loc: countLoc(dir, baseline),
      checks,
      passed: !stats.isError && checks.every((c) => c.ok),
      wallMs: Date.now() - t0,
      piezas: piecesUsed(dir),
      ...(juicio ? { juicio } : {}),
      ...(etapa ? { etapa: etapa.n, version: etapa.version } : {}),
      usoPuzel: puzelUse(stats),
      ...(reg ? { registro: reg } : {}),
    }
    if (reg) {
      // registro completo para analizar después: salida cruda del agente, resumen y el código final (sin dependencias)
      mkdirSync(reg, { recursive: true })
      writeFileSync(join(reg, 'eventos.jsonl.gz'), gzipSync(out))
      writeFileSync(join(reg, 'resumen.json'), JSON.stringify({ pedido: task.prompt, ...rec }, null, 2))
      cpSync(dir, join(reg, 'codigo'), { recursive: true, filter: (src) => !/(^|\/)(node_modules|dist|\.git|datos|tmp)(\/|$)/.test(src.slice(dir.length)) })
    }
    killStrays(dir)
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
  const tasks = !ids.length || ids.includes('all') ? BASE_TASKS : TASKS.filter((t) => ids.includes(t.id) || ids.includes(t.kind))
  if (!tasks.length) throw new Error(`Ninguna tarea coincide con ${ids.join(', ')} (usa --list).`)
  const modeArg = one('mode') ?? 'both'
  const modes: Mode[] = modeArg === 'both' ? ['base', 'puzel'] : [modeArg as Mode]
  const runs = Number(one('runs') ?? 1)
  const agent = (one('agent') ?? 'claude') as Agent
  if (agent !== 'claude' && agent !== 'opencode') throw new Error('--agent claude|opencode')
  const models = all('model').length ? all('model') : [agent === 'claude' ? 'sonnet' : 'opencode/deepseek-v4.1-flash-free']
  // registro: por defecto en ~/comparaciones/benchmarks (código, eventos, capturas e índice corridas.csv)
  const saveDir = has('no-save') ? undefined : resolve(one('save-dir') ?? join(homedir(), 'comparaciones', 'benchmarks'))
  const csv = saveDir ? join(saveDir, 'corridas.csv') : undefined
  if (csv && !existsSync(csv)) {
    mkdirSync(saveDir!, { recursive: true })
    writeFileSync(csv, CSV_HEAD + '\n')
  } else if (csv) writeFileSync(csv, migrateCsv(readFileSync(csv, 'utf8')))
  const etapaN = one('etapa') ? Number(one('etapa')) : undefined
  const version = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() || 'desconocida'
  const etapa = etapaN ? { n: etapaN, version } : undefined
  // retomar: lo que ya está en el índice no se repite
  const done = new Set<string>()
  if (csv && has('resume'))
    for (const r of parseCsv(readFileSync(csv, 'utf8')))
      done.add(etapaN ? keyOf(r.tarea!, r.agente!, r.modelo!, r.modo!, r.corrida!, r.etapa) : keyOf(r.tarea!, r.agente!, r.modelo!, r.modo!, Number(r.corrida)))
  if (modes.includes('puzel') && !puzelArranca()) throw new Error('El servidor de Puzel no arranca en esta copia: las corridas «con Puzel» no valdrían.')
  const minFree = Number(one('min-free-gb') ?? 5)
  mkdirSync(RESULTS, { recursive: true })
  const file = join(RESULTS, `${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`)
  console.log(`▶ ${tasks.length} tareas × ${modes.join('+')} × ${models.length} modelo(s) × ${runs} corridas · ${agent}: ${models.join(', ')} → ${file}${saveDir ? ` · registro en ${saveDir}` : ''}`)
  // varios procesos a la vez (uno por modelo): cada uno con su rango de puertos (--port 4700, 4800…)
  let port = Number(one('port') ?? 4600)
  for (let n = 1; n <= runs; n++) {
    for (const task of tasks) {
      for (const model of models)
      // alterna el orden de los modos para no favorecer a ninguno (cachés, red)
      for (const mode of n % 2 ? modes : [...modes].reverse()) {
        if (done.has(etapaN ? keyOf(task.id, agent, model, mode, n, etapaN) : keyOf(task.id, agent, model, mode, n))) continue
        const free = freeGb()
        if (free < minFree) {
          console.error(`⏹ espacio: ${free.toFixed(1)} GB libres < ${minFree} GB (C: o, si marca 0, menos de 2 GB en ${tmpdir()}); benchmark detenido`)
          return
        }
        console.log(`· ${task.id} · ${model} · ${mode} · corrida ${n}`)
        const rec = await runOne(task, mode, model, n, port++, agent, saveDir, etapa)
        appendFileSync(file, JSON.stringify(rec) + '\n')
        if (csv) appendFileSync(csv, csvRow(rec) + '\n')
        const fails = rec.checks.filter((c) => !c.ok).map((c) => c.name)
        console.log(`  ${rec.passed ? '✔' : '✖'} ${rec.tokens.toLocaleString('es')} tokens · $${rec.stats.costUsd?.toFixed(3) ?? '?'} · ${rec.stats.turns ?? '?'} turnos · ${Math.round(rec.wallMs / 1000)} s · ${rec.loc.written} líneas escritas / ${rec.loc.installed} instaladas · piezas ${rec.piezas?.usadas.length ?? 0}/${rec.piezas?.encajadas.length ?? 0}${rec.juicio ? ` · reglas ${rec.juicio.cumple}/${rec.juicio.total} · ocultas ${rec.juicio.ocultas.filter((o) => o.estado === 'cumple').length}/${rec.juicio.ocultas.length}` : ''}${fails.length ? ` · falló: ${fails.join(', ')}` : ''}`)
      }
    }
  }
  console.log(`\nResumen: pnpm --filter @puzel/bench report ${file}`)
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e: unknown) => ((process.exitCode = 1), console.error(`✖ ${(e as Error).message}`)))
