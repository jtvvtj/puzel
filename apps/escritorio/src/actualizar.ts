/** «Actualizar Puzel»: mira si hay una versión nueva en GitHub, la baja, comprueba que llegó entera y abre su instalador. */
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { enWsl } from './rutas'

const REPO = 'jtvvtj/puzel'
const ARCHIVO = 'Puzel-Instalador.exe'
interface Salida { tag_name: string; assets: { name: string; digest?: string; browser_download_url: string }[] }
export const masNueva = (a: string, b: string) => {
  const n = (x: string) => x.replace(/^v/, '').split(/[.-]/).map((y) => Number(y) || 0)
  const [x, y] = [n(a), n(b)]
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}
/** Mientras el repositorio sea privado, solo lo alcanza quien entró a GitHub con «gh» en su WSL. */
const gh = (distro: string, args: string[]) => new Promise<string>((ok, mal) => execFile('wsl.exe', [...(distro ? ['-d', distro] : []), '--cd', '~', '--exec', 'bash', '-lc', 'gh "$@"', 'puzel', ...args], { windowsHide: true, timeout: 600_000, maxBuffer: 4e6, encoding: 'utf8' }, (e, t) => (e ? mal(e) : ok(t))))
async function ultima(distro: string): Promise<{ s: Salida; privada: boolean }> {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'Puzel' } }).catch(() => null)
  if (r?.ok) return { s: (await r.json()) as Salida, privada: false }
  const t = await gh(distro, ['api', `repos/${REPO}/releases/latest`]).catch(() => '')
  if (!t) throw new Error(r ? 'Todavía no hay versiones para bajar.' : 'No pude conectarme. Revisa tu internet.')
  return { s: JSON.parse(t) as Salida, privada: true }
}
export async function buscar(actual: string, distro: string): Promise<{ nueva: string | null }> {
  const { s } = await ultima(distro)
  return { nueva: masNueva(s.tag_name, actual) && s.assets.some((x) => x.name === ARCHIVO) ? s.tag_name.replace(/^v/, '') : null }
}
export async function poner(actual: string, distro: string): Promise<void> {
  const { s, privada } = await ultima(distro)
  const a = s.assets.find((x) => x.name === ARCHIVO)
  if (!a || !masNueva(s.tag_name, actual) || !/^v?[\w.-]{1,40}$/.test(s.tag_name)) throw new Error('Ya tienes la última versión.')
  const d = mkdtempSync(join(tmpdir(), 'puzel-'))
  const f = join(d, ARCHIVO)
  if (privada) await gh(distro, ['release', 'download', s.tag_name, '-R', REPO, '-p', ARCHIVO, '-D', enWsl(d)])
  else {
    const r = await fetch(a.browser_download_url)
    if (!r.ok) throw new Error('La descarga se cortó. Intenta de nuevo.')
    writeFileSync(f, Buffer.from(await r.arrayBuffer()))
  }
  // sin la huella que publica GitHub, o si no calza, no se abre
  if (!a.digest || a.digest !== `sha256:${createHash('sha256').update(readFileSync(f)).digest('hex')}`) throw new Error('El archivo no llegó bien, así que no lo abrí. Intenta de nuevo.')
  spawn(f, [], { detached: true, stdio: 'ignore' }).unref()
}
