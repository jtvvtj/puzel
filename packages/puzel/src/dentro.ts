/**
 * `puzel dentro claude|opencode`: abre el asistente en la terminal viendo solo la carpeta de una app, con el mismo encierro
 * que «Crear». Su carpeta personal es nueva cada vez; solo se conserva, por app, la carpeta donde guarda sus conversaciones.
 * Esa carpeta la escribe el asistente, así que de este lado nunca se lee ni se escribe en ella: solo se le vuelve a prestar.
 */
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { abiertas, conversacionDe } from './abiertas'
import { safeTarget } from './add'
import { encerrarAgente } from './encierro-agente'
import { misReglasPara } from './mis-reglas/datos'
import { prepareProject } from './open'
import { t as tr } from './idioma'

/** Con esto en 1, un programa encerrado podría «teclear» en la terminal de afuera. WSL y los Linux de hoy lo traen en 0. */
const teclaAfuera = () => {
  try {
    return readFileSync('/proc/sys/dev/tty/legacy_tiocsti', 'utf8').trim() !== '0'
  } catch {
    return true
  }
}
/** Dónde guarda cada uno sus conversaciones, dentro de su carpeta personal. */
const CONVERSA = { claude: '.claude/projects', opencode: '.local/share/opencode' } as const
export async function dentro(agente: string, dirPedida: string, args: string[], mcp: string[], raiz = process.env.PUZEL_TALLER ?? join(homedir(), 'Puzel')): Promise<number> {
  if (agente !== 'claude' && agente !== 'opencode') throw new Error(tr('motor-barrido.dentro.agentes'))
  const dir = realpathSync(resolve(dirPedida))
  // una de tus apps de Puzel, o una carpeta tuya que abriste en Puzel
  const abierta = abiertas(raiz).find((a) => a.ruta === dir)
  if (!abierta && (dirname(dir) !== realpathSync(raiz) || basename(dir).startsWith('.'))) throw new Error(tr('motor-barrido.dentro.no_es_tuya'))
  if (teclaAfuera()) throw new Error(tr('motor-barrido.dentro.tiocsti'))
  // lo que la app pudo dejar escrito para darle permisos o programas al asistente se hace de nuevo
  // en una carpeta tuya esos archivos son tuyos: no se borran ni se agregan; la IA igual queda encerrada en la carpeta
  if (!abierta) {
    for (const f of ['opencode.json', 'opencode.jsonc', '.opencode', '.mcp.json', '.claude', '.codex', 'CLAUDE.md', 'AGENTS.md']) rmSync(safeTarget(dir, f), { recursive: true, force: true })
    prepareProject(dir, agente, mcp)
  }
  // las reglas que la persona escribió para esta app: el asistente las recibe al abrir
  const reglas = misReglasPara(raiz, abierta?.id ?? basename(dir))
  const guardada = conversacionDe(raiz, abierta?.id ?? basename(dir), agente)
  mkdirSync(guardada, { recursive: true, mode: 0o700 })
  // las cuentas de servicios que usa esta app (Vercel, Supabase…) llegan por el puente de Puzel, sin la sesión
  const id = abierta?.id ?? basename(dir)
  const p = await import('./puente-servicios')
  const conv = `terminal-${randomBytes(6).toString('hex')}`
  const cuidado = p.cuidadoDelCorreo(raiz, id, conv, agente)
  // en la terminal de OpenCode la persona cambia de modelo cuando quiere: puede ser uno gratis
  const serv = await p.paraEncierro(raiz, id, { conv, gratis: agente === 'claude' ? 'no' : 'quizas', ia: agente, vigilada: !!cuidado }).catch(() => null)
  const servConfig: Record<string, string> = serv && agente === 'claude' ? { 'servicios-mcp.json': JSON.stringify({ mcpServers: { servicios: serv.mcp } }) } : {}
  const e = await encerrarAgente(dir, agente, '', [...(serv && agente === 'claude' ? ['--mcp-config', '/tmp/casa/servicios-mcp.json'] : []), ...(cuidado && agente === 'claude' ? ['--disallowedTools', 'WebSearch'] : []), ...(reglas && agente === 'claude' ? ['--append-system-prompt', reglas] : []), ...args], {
    terminal: true,
    ...(serv ? { enRed: serv.enRed } : {}),
    app: { raiz, id },
    cuidado,
    conserva: { de: guardada, en: CONVERSA[agente] },
    // Claude Code pregunta el color y si confía en la carpeta la primera vez: ya va contestado
    ...(agente === 'claude' ? { archivos: { '.claude.json': JSON.stringify({ theme: 'dark', hasCompletedOnboarding: true, projects: { [dir]: { hasTrustDialogAccepted: true, enabledMcpjsonServers: ['puzel'] } } }), ...servConfig } } : reglas ? { archivos: { 'mis-reglas.md': reglas } } : {}),
  })
  if ((serv || reglas || cuidado) && agente === 'opencode') e.env.OPENCODE_CONFIG_CONTENT = JSON.stringify({ ...(cuidado ? { permission: { websearch: 'deny' } } : {}), ...(reglas ? { instructions: ['/tmp/casa/mis-reglas.md'] } : {}), ...(serv ? { mcp: { servicios: { type: 'local', command: [serv.mcp.command, ...serv.mcp.args], enabled: true, timeout: 600_000 } } } : {}) })
  // Ctrl+C es para el asistente, no para esto que lo cuida
  process.on('SIGINT', () => {})
  // si la terminal se cierra de golpe, el asistente se cierra con ella
  const h = spawn('setpriv', ['--pdeathsig', 'KILL', e.cmd, ...e.args], { stdio: 'inherit', env: e.env })
  for (const s of ['SIGTERM', 'SIGHUP'] as const) process.on(s, () => h.kill('SIGKILL'))
  return new Promise((ok) => {
    h.on('error', () => (e.limpiar(), ok(1)))
    h.on('exit', (c) => (e.limpiar(), ok(c ?? 1)))
  })
}
