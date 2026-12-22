/** `puzel doctor`: revisa que esté todo lo que Puzel necesita y dice cómo arreglar lo que falte. `puzel update`: baja la última versión. */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, realpathSync, statfsSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { carpetaDeNode, puedeEncerrar } from './comprobar/arnes'
import { AGENT_LABEL, detectAgents } from './open'
import { t } from './idioma'
import { INDEX_PATH, MANIFEST_PATH, PUZEL_ROOT } from './paths'

export interface Revision {
  que: string
  /** false = no funciona sin esto; null = funciona, con menos */
  bien: boolean | null
  detalle: string
  /** el comando que lo arregla: Puzel lo deja escrito en la terminal y la persona lo envía */
  arreglo?: string
}
const version = (cmd: string) => {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8' })
  return r.status === 0 ? r.stdout.trim() : ''
}
const abreNavegador = () =>
  spawnSync(process.execPath, ['--input-type=module', '-e', "import { chromium } from '@playwright/test'; const n = await chromium.launch(); await n.close()"], { cwd: PUZEL_ROOT, stdio: 'ignore', timeout: 30_000 }).status === 0
/** Ubuntu 23.10 o más nuevo, fuera de WSL, bloquea los espacios de nombres que usa el encierro. */
const bloqueaUbuntu = () => {
  try {
    return readFileSync('/proc/sys/kernel/apparmor_restrict_unprivileged_userns', 'utf8').trim() === '1'
  } catch {
    return false
  }
}
export function revisar(): Revision[] {
  const node = Number(process.versions.node.split('.')[0])
  const agentes = detectAgents()
  const pnpm = version('pnpm')
  const git = version('git')
  const nav = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache', 'ms-playwright')
  const chromium = existsSync(nav) && readdirSync(nav).some((x) => x.startsWith('chromium'))
  // bajado no es lo mismo que funcionando: en un Linux recién instalado le faltan bibliotecas del sistema
  const abre = chromium && abreNavegador()
  const gb = (() => {
    const s = statfsSync(PUZEL_ROOT)
    const libre = (s.bavail * s.bsize) / 2 ** 30
    // en WSL el disco de adentro promete más de lo que queda en el de Windows
    const c = existsSync('/mnt/c/Windows') ? statfsSync('/mnt/c') : null
    return c ? Math.min(libre, (c.bavail * c.bsize) / 2 ** 30) : libre
  })()
  // instalado con el programa no hay pnpm: se usa el mismo Node con que corre Puzel
  const playwright = process.env.PUZEL_ESCRITORIO ? `"${process.execPath}" node_modules/@playwright/test/cli.js` : 'pnpm exec playwright'
  const ponerNavegador = `cd "${PUZEL_ROOT}" && ${chromium ? `sudo env "PATH=$PATH" ${playwright} install-deps chromium` : `${playwright} install chromium`}`
  // el encierro presta la carpeta de Node: si no se puede prestar, «Crear» tampoco funciona
  const mezclado = (() => {
    try {
      if (puedeEncerrar()) carpetaDeNode(dirname(dirname(realpathSync(process.execPath))))
      return ''
    } catch (e) {
      return (e as Error).message
    }
  })()
  return [
    { que: 'Node', bien: node >= 24, detalle: node >= 24 ? process.versions.node : t('cli-2.doctor.node.falta', { version: process.versions.node }) },
    // en el programa de escritorio Puzel ya viene armado: pnpm no hace falta
    ...(process.env.PUZEL_ESCRITORIO ? [] : [{ que: 'pnpm', bien: !!pnpm, detalle: pnpm || t('cli-2.doctor.pnpm.falta'), arreglo: 'npm install -g pnpm@10' }]),
    { que: 'git', bien: git ? true : null, detalle: git || t('cli-2.doctor.git.falta') },
    { que: t('cli-2.doctor.biblioteca'), bien: existsSync(MANIFEST_PATH) && existsSync(INDEX_PATH), detalle: existsSync(MANIFEST_PATH) && existsSync(INDEX_PATH) ? t('cli-2.doctor.lista') : t('cli-2.doctor.biblioteca.falta_indice', { dir: PUZEL_ROOT }) },
    { que: t('cli-2.doctor.asistente'), bien: agentes.length > 0, detalle: agentes.map((a) => AGENT_LABEL[a]).join(', ') || t('cli-2.doctor.asistente.falta'), arreglo: 'npm install -g opencode-ai' },
    { que: t('cli-2.doctor.aislamiento'), bien: mezclado ? false : puedeEncerrar() ? true : null, detalle: mezclado || (puedeEncerrar() ? t('cli-2.doctor.aislamiento.sin_archivos') : bloqueaUbuntu() ? t('cli-2.doctor.aislamiento.ubuntu') : t('cli-2.doctor.aislamiento.no_permitido')) },
    { que: t('cli-2.doctor.navegador'), bien: abre ? true : null, detalle: abre ? t('cli-2.doctor.listo') : t('cli-2.doctor.navegador.falta', { comando: ponerNavegador }), arreglo: ponerNavegador },
    { que: t('cli-2.doctor.espacio'), bien: gb >= 2 ? true : null, detalle: t('cli-2.doctor.espacio.libres', { n: gb.toFixed(1) }) },
  ]
}
export const formatRevision = (r: Revision[]) =>
  `${r.map((x) => `${x.bien ? '✔' : x.bien === null ? '!' : '✖'} ${x.que}: ${x.detalle}`).join('\n')}\n\n${r.some((x) => x.bien === false) ? t('cli-2.doctor.falta_marcado') : t('cli-2.doctor.puede_trabajar')}`

export function actualizar() {
  const git = (...a: string[]) => spawnSync('git', a, { cwd: PUZEL_ROOT, encoding: 'utf8' })
  if (!existsSync(join(PUZEL_ROOT, '.git'))) throw new Error(t('cli-2.doctor.actualizar.no_git', { dir: PUZEL_ROOT }))
  if (git('status', '--porcelain', '--untracked-files=no').stdout.trim()) throw new Error(t('cli-2.doctor.actualizar.cambios', { dir: PUZEL_ROOT }))
  const antes = git('rev-parse', 'HEAD').stdout.trim()
  const pull = git('pull', '--ff-only')
  if (pull.status !== 0) throw new Error(t('cli-2.doctor.actualizar.no_bajar', { error: pull.stderr.trim().split('\n').at(-1) }))
  if (git('rev-parse', 'HEAD').stdout.trim() === antes) return t('cli-2.doctor.actualizar.ya_al_dia')
  for (const a of [['install', '--frozen-lockfile'], ['registry:build'], ['puzel', 'build-index']])
    if (spawnSync('pnpm', a, { cwd: PUZEL_ROOT, stdio: 'inherit' }).status !== 0) throw new Error(t('cli-2.doctor.actualizar.fallo_comando', { comando: a.join(' ') }))
  return t('cli-2.doctor.actualizar.al_dia', { cambios: git('log', '--oneline', `${antes}..HEAD`).stdout.trim().split('\n').slice(0, 10).join('\n') })
}
