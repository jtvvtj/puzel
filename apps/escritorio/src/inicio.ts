/** La primera vez: deja el motor de Puzel dentro de Linux (WSL, este Linux o la máquina del Mac), revisa el computador y pregunta qué IA escribe. */
import { type ChildProcess, execFile, spawn } from 'node:child_process'
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { leerDonde, type Donde } from './motor'
import { enLinux, sistema, type Lima } from './sistema'
import { texto, type Idioma } from './textos'

/** En Mac: con qué Lima se habla con la máquina. Lo pone el programa al partir. */
let LIMA: Lima | undefined
export const usarLima = (l: Lima) => void (LIMA = l)
const lugar = (distro?: string) => ({ ...(distro ? { distro } : {}), ...(LIMA ? { lima: LIMA } : {}) })

export interface Paquete { version: string; archivo: string }
export const paqueteDe = (aqui: string): Paquete | null => {
  try {
    const { version } = JSON.parse(readFileSync(join(aqui, 'motor', 'version.json'), 'utf8')) as { version: string }
    const archivo = join(aqui, 'motor', 'motor.tar.gz')
    return /^[\w.-]{1,40}$/.test(version) && existsSync(archivo) ? { version, archivo } : null
  } catch {
    return null
  }
}
const ejecuta = (cmd: string, args: string[], tope = 20_000) => new Promise<string>((ok, mal) => execFile(cmd, args, { windowsHide: true, timeout: tope, encoding: 'buffer', maxBuffer: 4e6 }, (e, out, err) => {
  // wsl.exe contesta en UTF-16 cuando habla él, y en UTF-8 cuando habla el programa de adentro
  const t = (b: Buffer) => (b.includes(0) ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, '').trim()
  if (e) mal(new Error(t(err) || t(out) || e.message))
  else ok(t(out))
}))
const wsl = (args: string[], tope = 20_000) => ejecuta('wsl.exe', args, tope)
/** Las instalaciones de Linux que sirven: las de Docker no. La primera es la que Windows usa siempre. */
export async function distros(): Promise<string[]> {
  if (sistema() !== 'windows') return ['']
  const r = await wsl(['-l', '-q']).catch(() => '')
  return r.split(/\r?\n/).map((x) => x.replace(/\0/g, '').trim()).filter((x) => x && !/^docker-desktop/i.test(x))
}
/** Pide permiso de administrador y lo hace Windows. Puede hacer falta reiniciar. */
export const prepararWsl = (idioma: Idioma = 'es') => new Promise<void>((ok, mal) => execFile('powershell.exe', ['-NoProfile', '-Command', "$p = Start-Process wsl.exe -ArgumentList '--install','-d','Ubuntu' -Verb RunAs -Wait -PassThru; exit $p.ExitCode"], { windowsHide: true }, (e) => (e ? mal(new Error(texto(idioma, 'inicio.wsl_no_preparado'))) : ok())))

const DEJAR = `set -e
v=$1; d=$HOME/.local/share/puzel/motor; mkdir -p "$d"; t=$(mktemp -d "$d/.bajando.XXXXXX"); trap 'rm -rf "$t"' EXIT; trap 'exit 1' INT TERM HUP
tar xz -C "$t"; test -x "$t/node/bin/node"; "$t/node/bin/node" -e 0
rm -rf "$d/$v"; mv "$t" "$d/$v"; trap - EXIT
for x in "$d"/*/; do if [ "$x" != "$d/$v/" ]; then rm -rf "$x"; fi; done
echo "LISTO $d/$v"`
let copiando: ChildProcess | null = null
/** Si Puzel se cierra mientras copia el motor, la copia se detiene (y su carpeta temporal se borra) en vez de seguir sola. */
export function detenerCopia() {
  const h = copiando
  if (!h?.pid) return
  copiando = null
  try {
    if (process.platform !== 'win32') process.kill(-h.pid, 'SIGTERM')
    else h.kill()
  } catch {
    h.kill()
  }
}
/** Pone el motor en Linux. Lo nuevo se prepara aparte y recién entonces reemplaza a lo anterior; las apps no se tocan. */
export async function instalarMotor(p: Paquete, datos: string, avisa: (parte: number) => void, idioma: Idioma = 'es'): Promise<Donde> {
  const s = sistema()
  const distro = s === 'windows' ? leerDonde(join(datos, 'motor.json'))?.distro || (await distros())[0] : ''
  if (s === 'windows' && !distro) throw new Error('SIN_WSL')
  const total = statSync(p.archivo).size
  const raiz = await new Promise<string>((ok, mal) => {
    const [cmd, args] = enLinux(s, ['bash', '-c', DEJAR, 'puzel', p.version], lugar(distro))
    // en su propio grupo (Linux y Mac), para poder detenerla entera si se cierra Puzel a la mitad
    const h = spawn(cmd, args, { windowsHide: true, detached: s !== 'windows' })
    copiando = h
    h.on('close', () => { if (copiando === h) copiando = null })
    let van = 0
    let out = ''
    let err = ''
    createReadStream(p.archivo, { highWaterMark: 1 << 20 }).on('data', (b) => avisa((van += b.length) / total)).on('error', mal).pipe(h.stdin)
    h.stdin.on('error', () => {})
    h.stdout.on('data', (b) => (out += b))
    h.stderr.on('data', (b) => (err = (err + String(b).replace(/\0/g, '')).slice(-600)))
    h.on('error', mal)
    h.on('close', () => {
      const m = /^LISTO (\/.+)$/m.exec(out)
      if (m) ok(m[1]!)
      else mal(new Error(/No space/i.test(err) ? texto(idioma, 'comun.sin_espacio') : err.trim() || texto(idioma, 'inicio.no_pude_dejar')))
    })
  })
  const donde: Donde = { ...(distro ? { distro } : {}), node: `${raiz}/node/bin/node`, puzel: `${raiz}/packages/puzel/bin/puzel.mjs`, studio: `${raiz}/studio`, version: p.version }
  writeFileSync(join(datos, 'motor.json'), JSON.stringify(donde, null, 2))
  // para quien desinstala: en qué Linux quedó
  if (distro) writeFileSync(join(datos, 'linux.txt'), distro)
  return donde
}
const dentro = (d: Donde, comando: string, args: string[], tope: number) => ejecuta(...enLinux(sistema(), ['bash', '-lic', comando, 'puzel', ...args], lugar(d.distro)), tope)
/** El navegador con que se prueban las apps (unos 170 MB, una sola vez). */
export const navegador = (d: Donde) => dentro(d, '"$1" "$2" install chromium --only-shell 2>&1 | tail -1', [d.node, `${d.puzel.replace(/\/packages\/puzel\/bin\/puzel\.mjs$/, '')}/node_modules/@playwright/test/cli.js`], 600_000)
export const revisar = async (d: Donde) => {
  const t = await dentro(d, 'PUZEL_ESCRITORIO=1 "$1" "$2" doctor --json || true', [d.node, d.puzel], 90_000)
  return JSON.parse(/^\[\{.*\}\]$/m.exec(t)?.[0] ?? '[]') as { que: string; bien: boolean | null; detalle: string }[]
}
const IAS = ['claude', 'opencode', 'codex'] as const
export const iasPuestas = async (d: Donde) => {
  const t = await dentro(d, 'for x in claude opencode codex; do type -P "$x" > /dev/null && echo "ESTA $x"; done; true', [], 30_000)
  return IAS.filter((x) => t.includes(`ESTA ${x}`))
}
/** Solo OpenCode se instala desde aquí: es el que tiene opciones gratis. Queda en la carpeta de la persona, sin administrador. */
export const ponerOpencode = (d: Donde) => dentro(d, 'PATH="$(dirname "$1"):$PATH"; npm install -g --prefix "$HOME/.local" opencode-ai 2>&1 | tail -2; test -x "$HOME/.local/bin/opencode"', [d.node], 300_000)
