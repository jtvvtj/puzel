/**
 * «Bajarla y abrirla»: una base del catálogo que Puzel no pasa a su molde se baja tal como viene a
 * ~/Puzel-abiertas/<nombre> y se abre como cualquier carpeta tuya. Se baja sin historia, sin enlaces, sin submódulos,
 * sin archivos grandes de LFS y sin ganchos de git; nada de ella se ejecuta.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, statfsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { sinEnlaces } from './comprobar/codigo'

export const ABIERTAS_DIR = () => join(homedir(), 'Puzel-abiertas')
const REPO = /^[A-Za-z0-9][\w.-]{0,99}\/[\w.-]{1,100}$/
/** Lo más grande que se baja (una base enorme llena el disco y no sirve para aprender). */
export const TOPE_BYTES = 1500 * 1024 * 1024
const LIBRE_MINIMO = 3 * 1024 * 1024 * 1024

export class NoSePudo extends Error {}

export type Git = (args: string[], cwd?: string) => Promise<{ status: number | null; stderr: string }>
/** git sin la configuración de la persona ni del sistema, sin preguntar claves y sin seguir archivos locales. */
export const gitSeguro: Git = (args, cwd) =>
  new Promise((ok) => {
    const p = spawn('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.symlinks=false', '-c', 'protocol.file.allow=never', '-c', 'protocol.ext.allow=never', '-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.process=', '-c', 'filter.lfs.required=false', '-c', 'submodule.recurse=false', ...args], {
      cwd,
      stdio: ['ignore', 'ignore', 'pipe'],
      env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_LFS_SKIP_SMUDGE: '1' } as NodeJS.ProcessEnv,
    })
    let stderr = ''
    p.stderr.on('data', (d) => (stderr = (stderr + d).slice(-4000)))
    const t = setTimeout(() => p.kill('SIGKILL'), 6 * 60_000)
    p.on('close', (status) => (clearTimeout(t), ok({ status, stderr })))
    p.on('error', () => (clearTimeout(t), ok({ status: -1, stderr: 'no hay git' })))
  })

export const nombreCarpeta = (repo: string) => (repo.split('/')[1] ?? 'app').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'app'

function peso(dir: string, tope: number): number {
  let total = 0
  const ver = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (total > tope) return
      const p = join(d, e.name)
      if (e.isDirectory()) ver(p)
      else if (e.isFile()) total += statSync(p).size
    }
  }
  ver(dir)
  return total
}

/** Baja el repo y devuelve la carpeta donde quedó (otra con número si ya había una con ese nombre). */
export async function bajarParaAbrir(repo: string, o: { base?: string; git?: Git; tope?: number } = {}): Promise<string> {
  if (!REPO.test(repo) || repo.includes('..')) throw new NoSePudo('Esa app no tiene una dirección de GitHub válida.')
  const base = o.base ?? ABIERTAS_DIR()
  mkdirSync(base, { recursive: true })
  try {
    const s = statfsSync(base)
    if (s.bavail * s.bsize < LIBRE_MINIMO) throw new NoSePudo('Queda poco espacio en tu disco. Libera un poco antes de bajar otra app.')
  } catch (e) {
    if (e instanceof NoSePudo) throw e
  }
  const tmp = join(base, `.bajando-${randomBytes(4).toString('hex')}`)
  const limpiar = () => rmSync(tmp, { recursive: true, force: true })
  try {
    const r = await (o.git ?? gitSeguro)(['clone', '--depth', '1', '--no-tags', '--single-branch', '--no-recurse-submodules', '--template=', '--', `https://github.com/${repo}.git`, tmp])
    if (r.status !== 0) throw new NoSePudo(/not found|could not read Username/i.test(r.stderr) ? 'Esa app ya no está en GitHub.' : 'No pude bajar la app. Revisa tu internet e intenta de nuevo.')
    // nada de ganchos (programas que git corre solo) ni enlaces que lleven a otros archivos tuyos
    rmSync(join(tmp, '.git', 'hooks'), { recursive: true, force: true })
    try {
      sinEnlaces(tmp)
    } catch {
      throw new NoSePudo('Esa app trae enlaces a otras carpetas, y Puzel no los abre por seguridad.')
    }
    if (peso(tmp, o.tope ?? TOPE_BYTES) > (o.tope ?? TOPE_BYTES)) throw new NoSePudo('Esa app es demasiado grande para bajarla entera.')
    const nombre = nombreCarpeta(repo)
    let dir = join(base, nombre)
    for (let i = 2; existsSync(dir); i++) dir = join(base, `${nombre}-${i}`)
    renameSync(tmp, dir)
    return dir
  } catch (e) {
    limpiar()
    throw e instanceof NoSePudo ? e : new NoSePudo('No pude bajar la app. Intenta de nuevo.')
  }
}
