/** «Actualizar Puzel»: mira si hay una versión nueva en GitHub, la baja, comprueba que llegó entera y firmada, y abre su instalador. */
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { comprobarFirma, FIRMA, LISTA, LLAVE_PUBLICA } from './firma'
import { enWsl } from './rutas'
import { archivoDe, sistema } from './sistema'
import { texto, type Idioma } from './textos'

const REPO = 'jtvvtj/puzel'
const S = sistema()
/** El AppImage que se está usando (lo dice su propio arranque): se reemplaza por el nuevo. */
const APPIMAGE = S === 'linux' ? process.env.APPIMAGE : undefined
const ARCHIVO = archivoDe(S, process.arch, !!APPIMAGE)
interface Salida { tag_name: string; assets: { name: string; digest?: string; browser_download_url: string }[] }
export const masNueva = (a: string, b: string) => {
  const n = (x: string) => x.replace(/^v/, '').split(/[.-]/).map((y) => Number(y) || 0)
  const [x, y] = [n(a), n(b)]
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}
/** Mientras el repositorio sea privado, solo lo alcanza quien entró a GitHub con «gh» en su WSL. */
const gh = (distro: string, args: string[]) => new Promise<string>((ok, mal) => {
  const [c, a] = S === 'windows' ? ['wsl.exe', [...(distro ? ['-d', distro] : []), '--cd', '~', '--exec', 'bash', '-lc', 'gh "$@"', 'puzel', ...args]] : ['gh', args]
  execFile(c, a, { windowsHide: true, timeout: 600_000, maxBuffer: 4e6, encoding: 'utf8' }, (e, t) => (e ? mal(e) : ok(t)))
})
async function ultima(distro: string, idioma: Idioma = 'es'): Promise<{ s: Salida; privada: boolean }> {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'Puzel' } }).catch(() => null)
  if (r?.ok) return { s: (await r.json()) as Salida, privada: false }
  const t = await gh(distro, ['api', `repos/${REPO}/releases/latest`]).catch(() => '')
  if (!t) throw new Error(r ? texto(idioma, 'actualizar.sin_versiones') : texto(idioma, 'actualizar.sin_conexion'))
  return { s: JSON.parse(t) as Salida, privada: true }
}
export async function buscar(actual: string, distro: string, idioma: Idioma = 'es'): Promise<{ nueva: string | null }> {
  const { s } = await ultima(distro, idioma)
  return { nueva: masNueva(s.tag_name, actual) && s.assets.some((x) => x.name === ARCHIVO) ? s.tag_name.replace(/^v/, '') : null }
}
export async function poner(actual: string, distro: string, idioma: Idioma = 'es'): Promise<void> {
  const { s, privada } = await ultima(distro, idioma)
  const a = s.assets.find((x) => x.name === ARCHIVO)
  if (!a || !masNueva(s.tag_name, actual) || !/^v?[\w.-]{1,40}$/.test(s.tag_name)) throw new Error(texto(idioma, 'actualizar.ya_actualizado'))
  const d = mkdtempSync(join(tmpdir(), 'puzel-'))
  const f = join(d, ARCHIVO)
  const pem = LLAVE_PUBLICA.trim()
  // con llave pública, también la lista de huellas firmada; si falta, no se instala
  const nombres = pem ? [ARCHIVO, LISTA, FIRMA] : [ARCHIVO]
  const assets = nombres.map((n) => s.assets.find((x) => x.name === n))
  const mal = (clave: string, motivo?: string) => {
    if (motivo) console.warn(`Puzel: no se instala ${s.tag_name}: ${motivo}`)
    rmSync(d, { recursive: true, force: true })
    return new Error(texto(idioma, clave))
  }
  if (assets.some((x) => !x)) throw mal('actualizar.firma_mal', `faltan ${LISTA} o ${FIRMA} en la versión`)
  if (privada) await gh(distro, ['release', 'download', s.tag_name, '-R', REPO, ...nombres.flatMap((n) => ['-p', n]), '-D', S === 'windows' ? enWsl(d) : d])
  else for (const x of assets) {
    const r = await fetch(x!.browser_download_url)
    if (!r.ok) throw mal('actualizar.descarga_cortada')
    writeFileSync(join(d, x!.name), Buffer.from(await r.arrayBuffer()))
  }
  // sin la huella que publica GitHub, o si no calza, no se abre
  const huella = createHash('sha256').update(readFileSync(f)).digest('hex')
  if (!a.digest || a.digest !== `sha256:${huella}`) throw mal('actualizar.archivo_mal')
  if (!pem) console.warn('Puzel: esta copia todavía no trae llave pública; la actualización se comprobó solo con la huella que publica GitHub, sin firma.')
  else {
    const motivo = comprobarFirma({ lista: readFileSync(join(d, LISTA)), firma: readFileSync(join(d, FIRMA), 'utf8'), pem, etiqueta: s.tag_name, nombre: ARCHIVO, huella })
    if (motivo) throw mal('actualizar.firma_mal', motivo)
  }
  if (S === 'windows') return void spawn(f, [], { detached: true, stdio: 'ignore' }).unref()
  if (APPIMAGE) {
    // el nuevo queda en el mismo lugar y con el mismo nombre: los accesos directos siguen sirviendo
    const nuevo = join(dirname(APPIMAGE), `.puzel-nuevo-${process.pid}`)
    writeFileSync(nuevo, readFileSync(f))
    chmodSync(nuevo, 0o755)
    renameSync(nuevo, APPIMAGE)
    rmSync(d, { recursive: true, force: true })
    return void spawn(APPIMAGE, [], { detached: true, stdio: 'ignore' }).unref()
  }
  // el .deb se abre con el instalador de programas; el .dmg, para arrastrar Puzel a Aplicaciones
  spawn(S === 'mac' ? 'open' : 'xdg-open', [f], { detached: true, stdio: 'ignore' }).unref()
}
