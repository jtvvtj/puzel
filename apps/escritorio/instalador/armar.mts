/**
 * Arma los instaladores de Puzel: Electron oficial (con su huella), el programa, el motor y el ícono.
 *   tsx instalador/armar.mts [--para windows,linux,mac] [--arch x64|arm64] [--carpeta] [--mismo-motor] [--sin-deb]
 *     --para        qué instaladores (si no se dice: windows y linux desde Linux o WSL; mac desde un Mac)
 *     --arch        para Linux y Mac (si no se dice: la de este computador). Windows es siempre x64
 *     --carpeta     deja además el programa suelto, para probarlo sin instalar
 *     --mismo-motor usa el motor ya armado en dist/motor (o dist/motor-arm64)
 * Salen en apps/escritorio/dist, con SHA256SUMS.txt (la huella de cada uno, para publicarla al lado):
 *   Windows  Puzel-Instalador.exe                               necesita `makensis` (o la variable MAKENSIS)
 *   Linux    Puzel-x86_64.AppImage y Puzel-amd64.deb            necesita mksquashfs, dpkg-deb y objdump
 *   Mac      Puzel-Mac-AppleSilicon.dmg o Puzel-Mac-Intel.dmg   solo en un Mac (codesign, hdiutil)
 * El motor se arma en Linux (instalador/motor.mts); en un Mac o en Windows hay que traerlo ya armado y usar --mismo-motor.
 */
import { bajar } from './bajar.mts'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'

const aqui = resolve(import.meta.dirname, '..')
const dist = join(aqui, 'dist')
const version = (JSON.parse(readFileSync(join(aqui, 'package.json'), 'utf8')) as { version: string }).version
const ELECTRON = '45.8.2'
/** Herramientas de afuera, con versión y huella fijas. */
const FIJAS = {
  // el arranque de los AppImage (AppImage/type2-runtime, MIT): monta el archivo y abre el programa
  'runtime-x86_64': ['https://github.com/AppImage/type2-runtime/releases/download/20251108/runtime-x86_64', '2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d'],
  'runtime-aarch64': ['https://github.com/AppImage/type2-runtime/releases/download/20251108/runtime-aarch64', '00cbdfcf917cc6c0ff6d3347d59e0ca1f7f45a6df1a428a0d6d8a78664d87444'],
  // Lima 2.3.1 (Apache-2.0): crea y maneja la máquina Linux de los Mac
  'lima-arm64': ['https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-arm64.tar.gz', '79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1'],
  'lima-x64': ['https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-x86_64.tar.gz', '56a2c9f6a78267d333ebd48da3e254898dc5dce81eb16757e8908404de909baf'],
} as const
const guardado = join(homedir(), '.cache', 'puzel-escritorio')
const corre = (c: string, a: string[], cwd = aqui) => execFileSync(c, a, { cwd, stdio: ['ignore', 'inherit', 'inherit'] })
const arg = (n: string) => (process.argv.indexOf(n) > 0 ? process.argv[process.argv.indexOf(n) + 1] : undefined)
const para = (arg('--para') ?? (process.platform === 'darwin' ? 'mac' : 'windows,linux')).split(',')
const arch = arg('--arch') ?? process.arch
if (!['x64', 'arm64'].includes(arch)) throw new Error(`No sé armar Puzel para ${arch}.`)
const huella = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex')
const hechos: string[] = []
const listo = (f: string, nota = '') => (hechos.push(f), console.log(`${basename(f)}: ${Math.round(statSync(f).size / 1e6)} MB · sha256 ${huella(f)}${nota}`))
mkdirSync(guardado, { recursive: true })

/** Baja (una vez) y comprueba una herramienta fija. */
async function fija(n: keyof typeof FIJAS): Promise<string> {
  const [url, h] = FIJAS[n]
  const f = join(guardado, `${n}-${h.slice(0, 12)}`)
  if (!existsSync(f)) writeFileSync(f, Buffer.from(await (await bajar(url)).arrayBuffer()))
  if (huella(f) !== h) {
    rmSync(f)
    throw new Error(`${n} no llegó bien: vuelve a intentar.`)
  }
  return f
}
/** Electron oficial para esa plataforma, comprobado contra la lista de huellas de su versión, y descomprimido en `en`. */
async function electron(plat: string, en: string) {
  const nombre = `electron-v${ELECTRON}-${plat}.zip`
  const zip = join(guardado, nombre)
  const base = `https://github.com/electron/electron/releases/download/v${ELECTRON}`
  if (!existsSync(zip)) writeFileSync(zip, Buffer.from(await (await bajar(`${base}/${nombre}`)).arrayBuffer()))
  const huellas = await (await bajar(`${base}/SHASUMS256.txt`)).text()
  if (!huellas.includes(`${huella(zip)} *${nombre}`)) throw new Error('Electron no llegó bien: borra el zip y vuelve a intentar.')
  rmSync(en, { recursive: true, force: true })
  mkdirSync(en, { recursive: true })
  // los de Linux y Mac traen permisos y enlaces que hay que respetar
  if (process.platform === 'darwin') corre('ditto', ['-x', '-k', zip, en])
  // el tar de Windows (bsdtar) abre .zip; el de Git Bash, que puede ir antes en el PATH, confunde «C:» con un servidor
  else if (process.platform === 'win32') corre(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', en])
  else if (plat.startsWith('win32')) corre('python3', ['-I', '-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, en])
  else corre('unzip', ['-q', zip, '-d', en])
}
/** El motor de esa arquitectura de Linux, armado aquí o traído ya armado. */
function motor(a: string): string {
  const m = join(dist, a === 'x64' ? 'motor' : `motor-${a}`)
  if (existsSync(join(m, 'motor.tar.gz')) && process.argv.includes('--mismo-motor')) return m
  if (process.platform !== 'linux') throw new Error(`El motor se arma en Linux: tráelo a ${m} y usa --mismo-motor.`)
  corre(process.execPath, ['--import', 'tsx', 'instalador/motor.mts', dist, '--arch', a])
  return m
}
/** El programa (esbuild) dentro de `recursos`, con el motor. */
function programa(recursos: string, plat: string, a: string) {
  corre(process.execPath, ['--import', 'tsx', 'armar.mts', recursos, plat])
  cpSync(motor(a), join(recursos, 'app', 'motor'), { recursive: true })
}
/** La versión más nueva de glibc que pide lo compilado aquí: un Linux más viejo que eso no lo abre. */
function glibc(f: string): string {
  const t = execFileSync('objdump', ['-T', f], { encoding: 'utf8' })
  return [...new Set(t.match(/GLIBC_[\d.]+/g) ?? [])].map((x) => x.slice(6)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? '?'
}

if (para.includes('windows')) {
  const va = join(dist, 'Puzel')
  await electron('win32-x64', va)
  for (const f of ['resources/default_app.asar', 'version']) rmSync(join(va, f), { force: true })
  renameSync(join(va, 'electron.exe'), join(va, 'Puzel.exe'))
  programa(join(va, 'resources'), 'win32-x64', 'x64')
  const { rcedit } = createRequire(import.meta.url)('rcedit') as { rcedit: (exe: string, o: object) => Promise<void> }
  await rcedit(join(va, 'Puzel.exe'), { icon: join(aqui, 'recursos', 'puzel.ico'), 'file-version': version, 'product-version': version, 'version-string': { ProductName: 'Puzel', FileDescription: 'Puzel', CompanyName: 'Puzel', LegalCopyright: 'Licencia MIT', OriginalFilename: 'Puzel.exe', InternalName: 'Puzel' } }).catch((e: unknown) => console.warn('sin ícono propio:', e instanceof Error ? e.message : e))
  const sale = join(dist, 'Puzel-Instalador.exe')
  corre(process.env.MAKENSIS ?? 'makensis', ['-V2', `-DVERSION=${version}`, `-DDE=${va}`, `-DICONO=${join(aqui, 'recursos', 'puzel.ico')}`, `-DSALE=${sale}`, join(aqui, 'instalador', 'puzel.nsi')])
  listo(sale)
  if (!process.argv.includes('--carpeta')) rmSync(va, { recursive: true, force: true })
}

if (para.includes('linux')) {
  const [ai, deb] = arch === 'arm64' ? ['aarch64', 'arm64'] : ['x86_64', 'amd64']
  const raiz = join(dist, `linux-${arch}`)
  const appdir = join(raiz, 'Puzel.AppDir')
  const va = join(appdir, 'puzel')
  await electron(`linux-${arch}`, va)
  for (const f of ['resources/default_app.asar', 'version']) rmSync(join(va, f), { force: true })
  renameSync(join(va, 'electron'), join(va, 'puzel'))
  programa(join(va, 'resources'), `linux-${arch}`, arch)
  const piso = ` · pide glibc ${glibc(join(va, 'resources', 'app', 'node_modules', 'node-pty', 'build', 'Release', 'pty.node'))} o más nuevo`
  const escritorio = (exec: string) => `[Desktop Entry]\nType=Application\nName=Puzel\nComment=Crea apps con IA, por piezas\nExec=${exec} %U\nIcon=puzel\nTerminal=false\nCategories=Development;\nStartupWMClass=Puzel\n`
  // AppImage: un solo archivo que se abre con doble clic, sin instalar ni pedir clave
  writeFileSync(join(appdir, 'AppRun'), `#!/bin/sh
# Abre Puzel desde el AppImage.
d=$(dirname "$(readlink -f "$0")")
# Electron aísla sus páginas con los espacios de nombres de Linux. Donde el sistema no los deja usar (Ubuntu 23.10 o más
# nuevo, sin el permiso que explica la guía de instalación), abre sin ese aislamiento para no cerrarse al partir.
# Tiene que decidirse aquí: Chromium lo lee solo al arrancar.
if unshare -Ur true 2> /dev/null; then exec "$d/puzel/puzel" "$@"; fi
exec "$d/puzel/puzel" --no-sandbox "$@"
`)
  chmodSync(join(appdir, 'AppRun'), 0o755)
  writeFileSync(join(appdir, 'puzel.desktop'), escritorio('puzel'))
  cpSync(join(aqui, 'recursos', 'puzel.png'), join(appdir, 'puzel.png'))
  rmSync(join(appdir, '.DirIcon'), { force: true })
  symlinkSync('puzel.png', join(appdir, '.DirIcon'))
  const cuerpo = join(raiz, 'cuerpo.squashfs')
  rmSync(cuerpo, { force: true })
  corre('mksquashfs', [appdir, cuerpo, '-root-owned', '-noappend', '-comp', 'zstd', '-quiet'])
  const imagen = join(dist, `Puzel-${ai}.AppImage`)
  writeFileSync(imagen, Buffer.concat([readFileSync(await fija(`runtime-${ai}` as keyof typeof FIJAS)), readFileSync(cuerpo)]))
  chmodSync(imagen, 0o755)
  rmSync(cuerpo)
  listo(imagen, piso)
  // .deb: para instalarlo con el instalador de programas (Ubuntu, Debian, Mint). Queda en /opt/Puzel
  if (!process.argv.includes('--sin-deb')) {
    const d = join(raiz, 'deb')
    rmSync(d, { recursive: true, force: true })
    mkdirSync(join(d, 'DEBIAN'), { recursive: true })
    mkdirSync(join(d, 'opt'), { recursive: true })
    corre('cp', ['-a', va, join(d, 'opt', 'Puzel')])
    mkdirSync(join(d, 'usr/share/applications'), { recursive: true })
    writeFileSync(join(d, 'usr/share/applications/puzel.desktop'), escritorio('/opt/Puzel/puzel'))
    // el ícono en cada tamaño del tema (los chicos con su dibujo ajustado, ver icono.mts) y el dibujo escalable
    for (const n of [16, 24, 32, 48, 64, 128, 256, 512]) {
      mkdirSync(join(d, `usr/share/icons/hicolor/${n}x${n}/apps`), { recursive: true })
      cpSync(join(aqui, 'recursos', 'hicolor', `${n}.png`), join(d, `usr/share/icons/hicolor/${n}x${n}/apps/puzel.png`))
    }
    mkdirSync(join(d, 'usr/share/icons/hicolor/scalable/apps'), { recursive: true })
    cpSync(join(aqui, 'recursos', 'puzel.svg'), join(d, 'usr/share/icons/hicolor/scalable/apps/puzel.svg'))
    const kb = execFileSync('du', ['-sk', d], { encoding: 'utf8' }).split('\t')[0]
    writeFileSync(join(d, 'DEBIAN/control'), `Package: puzel\nVersion: ${version}\nArchitecture: ${deb}\nMaintainer: Puzel <noreply@users.noreply.github.com>\nInstalled-Size: ${kb}\nDepends: libgtk-3-0 | libgtk-3-0t64, libnss3, libgbm1, libasound2 | libasound2t64, libxss1, libxtst6, xdg-utils\nSection: devel\nPriority: optional\nHomepage: https://github.com/jtvvtj/puzel\nDescription: Crea apps con IA, por piezas\n Puzel arma tu app con piezas probadas y una IA que trabaja encerrada.\n`)
    // instalado, el aislamiento de Electron funciona siempre: su ayudante tiene que ser del sistema
    writeFileSync(join(d, 'DEBIAN/postinst'), '#!/bin/sh\nset -e\nchown root:root /opt/Puzel/chrome-sandbox\nchmod 4755 /opt/Puzel/chrome-sandbox\n')
    chmodSync(join(d, 'DEBIAN/postinst'), 0o755)
    const sale = join(dist, `Puzel-${deb}.deb`)
    corre('dpkg-deb', ['--root-owner-group', '-Zgzip', '--build', d, sale])
    rmSync(d, { recursive: true, force: true })
    listo(sale, piso)
  }
  if (!process.argv.includes('--carpeta')) rmSync(raiz, { recursive: true, force: true })
}

if (para.includes('mac')) {
  if (process.platform !== 'darwin') throw new Error('El instalador de Mac se arma en un Mac (o en GitHub Actions).')
  const raiz = join(dist, `mac-${arch}`)
  await electron(`darwin-${arch}`, raiz)
  const app = join(raiz, 'Puzel.app')
  rmSync(app, { recursive: true, force: true })
  renameSync(join(raiz, 'Electron.app'), app)
  const r = join(app, 'Contents', 'Resources')
  rmSync(join(r, 'default_app.asar'), { force: true })
  // el ejecutable sigue llamándose Electron: así sus ayudantes (Electron Helper…) se encuentran sin renombrar nada
  const plist = join(app, 'Contents', 'Info.plist')
  for (const [k, v] of [['CFBundleName', 'Puzel'], ['CFBundleDisplayName', 'Puzel'], ['CFBundleIdentifier', 'io.github.puzel.escritorio'], ['CFBundleShortVersionString', version], ['CFBundleVersion', version], ['CFBundleIconFile', 'puzel.icns']] as const) corre('plutil', ['-replace', k, '-string', v, plist])
  cpSync(join(aqui, 'recursos', 'puzel.icns'), join(r, 'puzel.icns'))
  programa(r, `darwin-${arch}`, arch)
  // Lima, para la máquina Linux
  const lima = join(r, 'lima')
  mkdirSync(lima, { recursive: true })
  corre('tar', ['-xzf', await fija(`lima-${arch}` as keyof typeof FIJAS), '-C', lima, 'bin/limactl', 'share/lima'])
  // firma «ad-hoc»: gratis y sin cuenta de Apple. limactl necesita además el permiso de crear máquinas virtuales
  const permiso = join(raiz, 'lima.entitlements')
  writeFileSync(permiso, '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>com.apple.security.virtualization</key><true/></dict></plist>\n')
  const pty = join(r, 'app', 'node_modules', 'node-pty', 'prebuilds', `darwin-${arch}`)
  corre('codesign', ['--force', '-s', '-', join(pty, 'pty.node'), join(pty, 'spawn-helper')])
  corre('codesign', ['--force', '--deep', '-s', '-', app])
  // limactl va firmado al final, con su permiso; y luego la app de nuevo, para que su sello incluya ese cambio
  corre('codesign', ['--force', '-s', '-', '--entitlements', permiso, join(lima, 'bin', 'limactl')])
  corre('codesign', ['--force', '-s', '-', app])
  corre('codesign', ['--verify', '--deep', '--strict', app])
  if (!execFileSync('codesign', ['-d', '--entitlements', '-', '--xml', join(lima, 'bin', 'limactl')], { encoding: 'utf8' }).includes('com.apple.security.virtualization')) throw new Error('limactl perdió el permiso de crear máquinas.')
  // el .dmg: se abre y se arrastra Puzel a Aplicaciones
  const caja = join(raiz, 'dmg')
  rmSync(caja, { recursive: true, force: true })
  mkdirSync(caja)
  corre('ditto', [app, join(caja, 'Puzel.app')])
  symlinkSync('/Applications', join(caja, 'Aplicaciones'))
  const sale = join(dist, arch === 'arm64' ? 'Puzel-Mac-AppleSilicon.dmg' : 'Puzel-Mac-Intel.dmg')
  rmSync(sale, { force: true })
  // hdiutil falla a veces porque el sistema todavía está mirando la carpeta: se espera y se intenta de nuevo
  for (let i = 1; ; i++)
    try {
      corre('hdiutil', ['create', '-quiet', '-volname', 'Puzel', '-srcfolder', caja, '-ov', '-format', 'UDZO', sale])
      break
    } catch (e) {
      if (i === 5) throw e
      await new Promise((ok) => setTimeout(ok, i * 5000))
    }
  rmSync(caja, { recursive: true, force: true })
  listo(sale)
  if (!process.argv.includes('--carpeta')) rmSync(raiz, { recursive: true, force: true })
}
rmSync(join(dist, 'motor-arbol'), { recursive: true, force: true })
// la huella de cada instalador, para publicarla junto a ellos (se revisa con `sha256sum -c SHA256SUMS.txt`)
const sumas = join(dist, 'SHA256SUMS.txt')
const antes = existsSync(sumas) ? readFileSync(sumas, 'utf8').split('\n').filter((l) => l && !hechos.some((f) => l.endsWith(`  ${basename(f)}`))) : []
writeFileSync(sumas, [...antes, ...hechos.map((f) => `${huella(f)}  ${basename(f)}`)].sort((a, b) => a.slice(66).localeCompare(b.slice(66))).join('\n') + '\n')
