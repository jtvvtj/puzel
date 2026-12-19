/** `puzel doctor`: revisa que esté todo lo que Puzel necesita y dice cómo arreglar lo que falte. `puzel update`: baja la última versión. */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, statfsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { puedeEncerrar } from './comprobar/arnes'
import { AGENT_LABEL, detectAgents } from './open'
import { INDEX_PATH, MANIFEST_PATH, TGH_ROOT } from './paths'

export interface Revision {
  que: string
  /** false = no funciona sin esto; null = funciona, con menos */
  bien: boolean | null
  detalle: string
}
const version = (cmd: string) => {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8' })
  return r.status === 0 ? r.stdout.trim() : ''
}
export function revisar(): Revision[] {
  const node = Number(process.versions.node.split('.')[0])
  const agentes = detectAgents()
  const pnpm = version('pnpm')
  const git = version('git')
  const nav = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'ms-playwright')
  const chromium = existsSync(nav) && readdirSync(nav).some((x) => x.startsWith('chromium'))
  const gb = (() => {
    const s = statfsSync(TGH_ROOT)
    return (s.bavail * s.bsize) / 2 ** 30
  })()
  return [
    { que: 'Node', bien: node >= 24, detalle: node >= 24 ? process.versions.node : `tienes ${process.versions.node}; hace falta 24 o más (https://nodejs.org)` },
    { que: 'pnpm', bien: !!pnpm, detalle: pnpm || 'no está: npm install -g pnpm@10' },
    { que: 'git', bien: git ? true : null, detalle: git || 'no está: hace falta para «puzel update»' },
    { que: 'Biblioteca', bien: existsSync(MANIFEST_PATH) && existsSync(INDEX_PATH), detalle: existsSync(MANIFEST_PATH) && existsSync(INDEX_PATH) ? 'lista' : `falta el índice: en ${TGH_ROOT}, pnpm registry:build && pnpm puzel build-index` },
    { que: 'Asistente', bien: agentes.length > 0, detalle: agentes.map((a) => AGENT_LABEL[a]).join(', ') || 'instala uno; el más simple es OpenCode, con modelos gratis (https://opencode.ai)' },
    { que: 'Aislamiento', bien: puedeEncerrar() ? true : null, detalle: puedeEncerrar() ? 'el asistente de «Crear» no ve tus otros archivos' : 'este sistema no lo permite: «Crear» no abre al asistente (sirve en Linux y en Windows con WSL)' },
    { que: 'Navegador de pruebas', bien: chromium ? true : null, detalle: chromium ? 'listo' : `sin él no se prueban las páginas: en ${TGH_ROOT}, pnpm exec playwright install chromium` },
    { que: 'Espacio en disco', bien: gb >= 2 ? true : null, detalle: `${gb.toFixed(1)} GB libres` },
  ]
}
export const formatRevision = (r: Revision[]) =>
  `${r.map((x) => `${x.bien ? '✔' : x.bien === null ? '!' : '✖'} ${x.que}: ${x.detalle}`).join('\n')}\n\n${r.some((x) => x.bien === false) ? 'Falta lo marcado con ✖.' : 'Puzel puede trabajar.'}`

export function actualizar() {
  const git = (...a: string[]) => spawnSync('git', a, { cwd: TGH_ROOT, encoding: 'utf8' })
  if (!existsSync(join(TGH_ROOT, '.git'))) throw new Error(`${TGH_ROOT} no se instaló con git: vuelve a correr el instalador.`)
  if (git('status', '--porcelain', '--untracked-files=no').stdout.trim()) throw new Error(`Hay cambios sin guardar en ${TGH_ROOT}: guárdalos o deshazlos antes de actualizar.`)
  const antes = git('rev-parse', 'HEAD').stdout.trim()
  const pull = git('pull', '--ff-only')
  if (pull.status !== 0) throw new Error(`No pude bajar la última versión: ${pull.stderr.trim().split('\n').at(-1)}`)
  if (git('rev-parse', 'HEAD').stdout.trim() === antes) return 'Ya tienes la última versión.'
  for (const a of [['install', '--frozen-lockfile'], ['registry:build'], ['puzel', 'build-index']])
    if (spawnSync('pnpm', a, { cwd: TGH_ROOT, stdio: 'inherit' }).status !== 0) throw new Error(`Falló «pnpm ${a.join(' ')}».`)
  return `Puzel quedó al día.\n${git('log', '--oneline', `${antes}..HEAD`).stdout.trim().split('\n').slice(0, 10).join('\n')}`
}
