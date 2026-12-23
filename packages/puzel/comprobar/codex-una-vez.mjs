// Corre dentro del encierro: le da UN pedido a Codex y cuenta lo que hace con los mismos renglones que OpenCode
// (tool_use, step_finish, text, error), para que «Crear» lo siga igual que a los demás.
//   node codex-una-vez.mjs <programa codex>      por la entrada, un renglón: { entrada, modelo, pedido, instrucciones, mcp, esfuerzo }
// El pase de la sesión llega por la entrada y se queda en memoria: no pasa por argumentos, variables ni archivos.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

const [exe] = process.argv.slice(2)
const di = (x) => process.stdout.write(`${JSON.stringify(x)}\n`)
const primera = await new Promise((ok) => createInterface({ input: process.stdin }).once('line', ok))
const o = JSON.parse(primera)
process.stdin.destroy()
const h = spawn(exe, ['app-server'], { stdio: ['pipe', 'pipe', 'inherit'] })
let n = 0
const espera = new Map()
const manda = (x) => h.stdin.write(`${JSON.stringify(x)}\n`)
const pide = (method, params) => new Promise((ok, no) => (espera.set(++n, { ok, no }), manda({ id: n, method, params })))
const falla = (message, codexErrorInfo) => (di({ type: 'error', error: { data: { message, codexErrorInfo } } }), termina(1))
let fin = null
const termina = (c) => ((fin ??= c), h.kill('SIGKILL'), setTimeout(() => process.exit(fin), 50))
h.stdin.on('error', () => {})
h.on('error', (e) => falla(e.message))
h.on('close', (c) => process.exit(fin ?? (c || 1)))
const usos = (tool, input, output) => di({ type: 'tool_use', part: { tool, state: { input, output } } })
let antes = 0
createInterface({ input: h.stdout }).on('line', (l) => {
  let m
  try {
    m = JSON.parse(l)
  } catch {
    return
  }
  if (m.id !== undefined && !m.method) {
    const e = espera.get(m.id)
    espera.delete(m.id)
    return m.error ? e?.no(new Error(m.error.message)) : e?.ok(m.result)
  }
  // nadie mira: no hay a quién preguntarle
  if (m.id !== undefined) return manda(/requestApproval$/.test(m.method) ? { id: m.id, result: { decision: 'decline' } } : { id: m.id, error: { code: -32601, message: 'no soportado' } })
  const p = m.params ?? {}
  const i = p.item
  if (m.method === 'item/completed' && i) {
    if (i.type === 'agentMessage' && i.text) di({ type: 'text', part: { text: i.text } })
    if (i.type === 'commandExecution') usos('bash', { command: i.command }, i.aggregatedOutput ?? '')
    if (i.type === 'fileChange') for (const c of i.changes ?? []) usos(c.kind?.type === 'add' ? 'write' : 'edit', { filePath: c.path }, i.status)
    if (i.type === 'mcpToolCall') usos(`${i.server}_${i.tool}`, i.arguments ?? {}, (i.result?.content ?? []).map((x) => x?.text ?? '').join('\n') || String(i.error?.message ?? ''))
  }
  if (m.method === 'thread/tokenUsage/updated') {
    const u = p.tokenUsage?.total ?? {}
    const total = Number(u.totalTokens) || 0
    if (total > antes) di({ type: 'step_finish', part: { cost: 0, tokens: { input: total - antes, output: 0 } } })
    antes = Math.max(antes, total)
  }
  if (m.method === 'turn/completed') {
    const t = p.turn ?? {}
    if (t.status === 'completed') return termina(0)
    falla(t.error?.message ?? t.status, t.error?.codexErrorInfo)
  }
})
try {
  await pide('initialize', { clientInfo: { name: 'puzel', title: 'Puzel', version: '1' }, capabilities: { experimentalApi: true } })
  manda({ method: 'initialized' })
  await pide('account/login/start', o.entrada)
  const cwd = process.cwd()
  const t = await pide('thread/start', { cwd, model: o.modelo, approvalPolicy: 'never', developerInstructions: o.instrucciones ?? null, ...(o.mcp ? { config: { mcp_servers: o.mcp } } : {}) })
  await pide('turn/start', { threadId: t.thread.id, input: [{ type: 'text', text: o.pedido, text_elements: [] }], approvalPolicy: 'never', sandboxPolicy: { type: 'externalSandbox', networkAccess: 'enabled' }, ...(o.esfuerzo ? { effort: o.esfuerzo } : {}) })
} catch (e) {
  falla(e.message)
}
