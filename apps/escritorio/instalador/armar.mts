/**
 * Arma Puzel-Instalador.exe desde WSL o Linux: Electron oficial (con su huella), el programa, el motor y el ícono.
 *   tsx instalador/armar.mts [--carpeta]     --carpeta: deja además el programa suelto, para probarlo sin instalar
 * Necesita apps/studio/dist (pnpm --filter @tgh/studio build) y `makensis` (en NSIS, o con la variable MAKENSIS).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const aqui = resolve(import.meta.dirname, '..')
const dist = join(aqui, 'dist')
const va = join(dist, 'Puzel')
const version = (JSON.parse(readFileSync(join(aqui, 'package.json'), 'utf8')) as { version: string }).version
const ELECTRON = '45.8.2'
const guardado = join(homedir(), '.cache', 'puzel-escritorio')
const corre = (c: string, a: string[], cwd = aqui) => execFileSync(c, a, { cwd, stdio: ['ignore', 'inherit', 'inherit'] })

mkdirSync(guardado, { recursive: true })
const zip = join(guardado, `electron-v${ELECTRON}-win32-x64.zip`)
const base = `https://github.com/electron/electron/releases/download/v${ELECTRON}`
if (!existsSync(zip)) writeFileSync(zip, Buffer.from(await (await fetch(`${base}/electron-v${ELECTRON}-win32-x64.zip`)).arrayBuffer()))
const huellas = await (await fetch(`${base}/SHASUMS256.txt`)).text()
if (!huellas.includes(`${createHash('sha256').update(readFileSync(zip)).digest('hex')} *electron-v${ELECTRON}-win32-x64.zip`)) throw new Error('Electron no llegó bien: borra el zip y vuelve a intentar.')

rmSync(va, { recursive: true, force: true })
mkdirSync(va, { recursive: true })
corre('python3', ['-I', '-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', zip, va])
for (const f of ['resources/default_app.asar', 'version']) rmSync(join(va, f), { force: true })
renameSync(join(va, 'electron.exe'), join(va, 'Puzel.exe'))
corre(process.execPath, ['--import', 'tsx', 'armar.mts', join(va, 'resources')])
if (!existsSync(join(dist, 'motor', 'motor.tar.gz')) || !process.argv.includes('--mismo-motor')) corre(process.execPath, ['--import', 'tsx', 'instalador/motor.mts', dist])
cpSync(join(dist, 'motor'), join(va, 'resources', 'app', 'motor'), { recursive: true })
const { rcedit } = createRequire(import.meta.url)('rcedit') as { rcedit: (exe: string, o: object) => Promise<void> }
await rcedit(join(va, 'Puzel.exe'), { icon: join(aqui, 'recursos', 'puzel.ico'), 'file-version': version, 'product-version': version, 'version-string': { ProductName: 'Puzel', FileDescription: 'Puzel', CompanyName: 'Puzel', LegalCopyright: 'Licencia MIT', OriginalFilename: 'Puzel.exe', InternalName: 'Puzel' } }).catch((e: unknown) => console.warn('sin ícono propio:', e instanceof Error ? e.message : e))
const sale = join(dist, 'Puzel-Instalador.exe')
corre(process.env.MAKENSIS ?? 'makensis', ['-V2', `-DVERSION=${version}`, `-DDE=${va}`, `-DICONO=${join(aqui, 'recursos', 'puzel.ico')}`, `-DSALE=${sale}`, join(aqui, 'instalador', 'puzel.nsi')])
console.log(`${sale}: ${Math.round(statSync(sale).size / 1e6)} MB · sha256 ${createHash('sha256').update(readFileSync(sale)).digest('hex')}`)
if (!process.argv.includes('--carpeta')) rmSync(va, { recursive: true, force: true })
rmSync(join(dist, 'motor-arbol'), { recursive: true, force: true })
