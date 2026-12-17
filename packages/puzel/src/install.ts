/**
 * Instalación de dependencias hecha por Puzel, no por el agente: la salida de npm/pnpm no entra al contexto del modelo
 * (cada línea se volvería a leer en todos los turnos siguientes). Devuelve una línea si sale bien, o el final del
 * error si falla.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export type Manager = 'pnpm' | 'yarn' | 'bun' | 'npm'

export function detectManager(dir: string): Manager {
  if (existsSync(join(dir, 'pnpm-lock.yaml'))) return 'pnpm'
  if (existsSync(join(dir, 'yarn.lock'))) return 'yarn'
  if (existsSync(join(dir, 'bun.lockb')) || existsSync(join(dir, 'bun.lock'))) return 'bun'
  return 'npm'
}

/** Solo especificadores npm simples («paquete», «@scope/paquete», con versión): nada que parezca una opción. */
const SPEC = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(@[\w^~.<>=*| -]+)?$/i
export const validSpec = (s: string) => SPEC.test(s) && !s.startsWith('-')

/** Argumentos de instalación: `pkgs` null = todo lo del package.json. */
export function installArgs(mgr: Manager, pkgs: string[] | null): string[] {
  const add = pkgs && pkgs.length > 0
  switch (mgr) {
    case 'pnpm':
      return add ? ['add', '--reporter=silent', ...pkgs] : ['install', '--reporter=silent']
    case 'yarn':
      return add ? ['add', '--silent', ...pkgs] : ['install', '--silent']
    case 'bun':
      return add ? ['add', ...pkgs] : ['install']
    default:
      return ['install', '--no-audit', '--no-fund', '--loglevel=error', ...(add ? pkgs : [])]
  }
}

export interface InstallResult {
  ok: boolean
  summary: string
}

export type Runner = (cmd: string, args: string[], dir: string) => { status: number | null; output: string }

const defaultRunner: Runner = (cmd, args, dir) => {
  const r = spawnSync(cmd, args, { cwd: dir, env: { ...process.env, PWD: dir }, encoding: 'utf8', timeout: 10 * 60_000, stdio: ['ignore', 'pipe', 'pipe'] })
  return { status: r.error ? null : r.status, output: `${r.stdout ?? ''}\n${r.stderr ?? ''}${r.error ? `\n${r.error.message}` : ''}` }
}

export function installDeps(dir: string, pkgs: string[] | null, run: Runner = defaultRunner): InstallResult {
  const bad = (pkgs ?? []).filter((p) => !validSpec(p))
  if (bad.length) return { ok: false, summary: `No instalé: nombres de paquete no válidos (${bad.join(', ')}).` }
  const mgr = detectManager(dir)
  let r = run(mgr, installArgs(mgr, pkgs), dir)
  // un 404 o un error de red suele ser un índice de npm desactualizado en el caché: se reintenta una vez pidiendo
  // datos frescos al registro (el agente gastaba varios turnos peleando con eso)
  if (r.status !== 0 && mgr === 'npm' && /E404|ETARGET|ECONNRESET|ETIMEDOUT|EAI_AGAIN|404 Not Found/.test(r.output)) r = run(mgr, [...installArgs(mgr, pkgs), '--prefer-online'], dir)
  // conflicto de peerDependencies (típico en Expo: react-native-web pide otra versión de react-dom): npm lo resuelve
  // con --legacy-peer-deps, como hace el propio `npx expo install`. Antes `add` fallaba y las piezas quedaban sin usar.
  let legacy = false
  if (r.status !== 0 && mgr === 'npm' && /ERESOLVE/.test(r.output)) {
    r = run(mgr, [...installArgs(mgr, pkgs), '--legacy-peer-deps'], dir)
    legacy = true
  }
  if (r.status === 0) return { ok: true, summary: `${pkgs?.length ? `Instaladas ${pkgs.length} dependencias con ${mgr}` : `Dependencias instaladas con ${mgr}`}${legacy ? ' (con --legacy-peer-deps: había un conflicto de versiones entre dependencias)' : ''}.` }
  const tail = r.output
    .split('\n')
    .map((l) => l.trimEnd())
    .filter(Boolean)
    .slice(-6)
    .map((l) => l.slice(0, 200))
  return { ok: false, summary: [`Falló la instalación con ${mgr} (${pkgs?.length ? `${mgr} ${installArgs(mgr, pkgs).join(' ')}` : `${mgr} install`}):`, ...tail].join('\n') }
}
