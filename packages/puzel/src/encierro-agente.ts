/**
 * El asistente que escribe la app en «Crear» corre encerrado (comprobar/encierro-agente.sh): ve la carpeta de la app,
 * Node, Puzel y su propio programa; nada más de la persona. De sus claves recibe solo la del servicio que eligió.
 * Su red es propia: sale a internet solo por https (salida-red.ts), nunca a este computador ni a la red local.
 */
import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { puedeEncerrar } from './comprobar/arnes'
import type { AgentName } from './open'
import { TGH_ROOT } from './paths'
import { abrirSalida } from './salida-red'

const RECURSOS = join(import.meta.dirname, '..', 'comprobar')
export const NODE_MEZCLADO = 'Tu Node está en una carpeta junto a otras cosas tuyas y no puedo prestárselo al asistente sin mostrarlas. Instala Puzel con install.sh, que trae el suyo.'
export const NO_AISLA = 'En este computador no puedo aislar al asistente del resto de tus archivos, así que no lo abro. Funciona en Linux y en Windows con WSL.'
export const CLAUDE_VENCIDA = 'Tu sesión de Claude Code venció. Ábrelo una vez en la terminal para renovarla y vuelve a intentar.'

/** PUZEL_SIN_ENCIERRO=1 es la única forma de correrlo sin aislar, y la elige quien abre el Studio. */
export const sePuedeAislar = () => puedeEncerrar() || !!process.env.PUZEL_SIN_ENCIERRO

const leerJson = (f: string): any => {
  try {
    return JSON.parse(readFileSync(f, 'utf8'))
  } catch {
    return null
  }
}
/** Archivos y variables con la clave del servicio elegido, y ninguna otra. */
export function credencial(agente: AgentName, modelo: string, env: NodeJS.ProcessEnv = process.env): { archivos: Record<string, string>; env: Record<string, string> } {
  if (agente === 'claude') {
    if (env.ANTHROPIC_API_KEY) return { archivos: {}, env: { ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY } }
    if (env.CLAUDE_CODE_OAUTH_TOKEN) return { archivos: {}, env: { CLAUDE_CODE_OAUTH_TOKEN: env.CLAUDE_CODE_OAUTH_TOKEN } }
    // solo el pase de corta duración: el que sirve para renovar la sesión se queda fuera
    const o = leerJson(join(env.CLAUDE_CONFIG_DIR ?? join(env.HOME ?? homedir(), '.claude'), '.credentials.json'))?.claudeAiOauth
    if (typeof o?.accessToken !== 'string' || (o.expiresAt && Number(o.expiresAt) < Date.now() + 10 * 60_000)) throw new Error(CLAUDE_VENCIDA)
    return { archivos: {}, env: { CLAUDE_CODE_OAUTH_TOKEN: o.accessToken } }
  }
  const servicio = modelo.split('/')[0]!
  const una = leerJson(join(env.XDG_DATA_HOME ?? join(env.HOME ?? homedir(), '.local', 'share'), 'opencode', 'auth.json'))?.[servicio]
  return {
    archivos: una ? { '.local/share/opencode/auth.json': JSON.stringify({ [servicio]: una }) } : {},
    env: env.OPENCODE_API_KEY ? { OPENCODE_API_KEY: env.OPENCODE_API_KEY } : {},
  }
}

function programa(nombre: string, path = process.env.PATH ?? ''): string {
  for (const d of path.split(delimiter)) {
    const f = join(d, nombre)
    try {
      accessSync(f, constants.X_OK)
      if (statSync(f).isFile()) return realpathSync(f)
    } catch {}
  }
  throw new Error(`No encuentro el programa ${nombre}.`)
}

/** Carpetas prestadas en uso: si el Studio se cierra a mitad de camino, la clave no queda en el disco. */
const casas = new Set<string>()
process.on('exit', () => casas.forEach((c) => rmSync(c, { recursive: true, force: true })))

/** La carpeta de Node se presta entera, así que tiene que ser solo de Node (la del paquete oficial), no algo como ~/.local. */
export function carpetaDeNode(nodo: string): string {
  if (/^\/usr(\/local)?$/.test(nodo)) return nodo
  const hay = existsSync(nodo) ? readdirSync(nodo) : []
  const oficial = ['bin', 'lib', 'include', 'share', 'LICENSE', 'README.md', 'CHANGELOG.md']
  if (!hay.includes('LICENSE') || !hay.includes('CHANGELOG.md') || hay.some((x) => !oficial.includes(x))) throw new Error(NODE_MEZCLADO)
  return nodo
}

export interface Encerrado {
  cmd: string
  args: string[]
  env: Record<string, string>
  /** borra la carpeta personal prestada (con la clave) */
  limpiar: () => void
}
export async function encerrarAgente(dir: string, agente: AgentName, modelo: string, args: string[]): Promise<Encerrado> {
  if (!puedeEncerrar()) throw new Error(NO_AISLA)
  const cred = credencial(agente, modelo)
  const exe = programa(agente)
  const nodo = carpetaDeNode(dirname(dirname(realpathSync(process.execPath))))
  const cache = join(homedir(), '.cache', 'puzel', 'npm')
  mkdirSync(cache, { recursive: true })
  const navegadores = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache', 'ms-playwright')
  // de tgh, solo lo que Puzel lee: ni el historial de git ni otras carpetas
  const prestado = [...['node_modules', 'packages', 'data', 'package.json', 'pnpm-workspace.yaml', 'tsconfig.base.json'].map((f) => join(TGH_ROOT, f)), nodo, exe, navegadores].filter((f) => existsSync(f) && !f.startsWith('/usr'))
  const casa = mkdtempSync(join(tmpdir(), 'puzel-casa-'))
  casas.add(casa)
  const red = await abrirSalida()
  const limpiar = () => {
    red.cerrar()
    rmSync(casa, { recursive: true, force: true })
    casas.delete(casa)
  }
  try {
    for (const [f, t] of Object.entries(cred.archivos)) {
      mkdirSync(dirname(join(casa, f)), { recursive: true })
      writeFileSync(join(casa, f), t, { mode: 0o600 })
    }
  } catch (e) {
    limpiar()
    throw e
  }
  const pasa = Object.fromEntries(Object.entries(process.env).filter((x): x is [string, string] => x[1] !== undefined && /^(LANG|LC_\w+|TZ)$/.test(x[0])))
  return {
    cmd: 'unshare',
    args: ['-Urmpin', '--fork', '--kill-child', '--mount-proc', join(RECURSOS, 'encierro-agente.sh'), dir, casa, cache, red.carpeta, String(process.getuid!()), String(process.getgid!()), ...prestado, '--', join(nodo, 'bin', 'node'), join(RECURSOS, 'salida.mjs'), exe, ...args],
    env: {
      ...pasa,
      PATH: `${join(nodo, 'bin')}:/usr/local/bin:/usr/bin:/bin`,
      HOME: '/tmp/casa',
      PUZEL_CASA_REAL: homedir(),
      TERM: 'dumb',
      npm_config_cache: '/tmp/npm',
      npm_config_update_notifier: 'false',
      PLAYWRIGHT_BROWSERS_PATH: navegadores,
      OPENCODE_DISABLE_AUTOUPDATE: '1',
      DISABLE_AUTOUPDATER: '1',
      ...cred.env,
    },
    limpiar,
  }
}

/** Sin encierro (solo con PUZEL_SIN_ENCIERRO=1): al menos con sus propios procesos, si se puede. */
export function sinEncerrar(agente: AgentName, args: string[], env: Record<string, string>): Encerrado {
  const u = ['--map-current-user', '-pf', '--kill-child', '--mount-proc']
  const propio = spawnSync('unshare', [...u, 'true'], { stdio: 'ignore' }).status === 0
  return { cmd: propio ? 'unshare' : agente, args: propio ? [...u, agente, ...args] : args, env, limpiar: () => {} }
}
