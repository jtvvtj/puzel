/**
 * Arma el programa. Las páginas no van aquí: las entrega el motor.
 *   tsx armar.mts [carpeta con electron/] [plataforma]      plataforma: win32-x64 (si no se dice), linux-x64, darwin-arm64…
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { build } from 'esbuild'

const aqui = import.meta.dirname
const app = join(process.argv[2] ?? join(aqui, 'dist'), 'app')
const plataforma = process.argv[3] ?? 'win32-x64'
rmSync(app, { recursive: true, force: true })
mkdirSync(app, { recursive: true })
for (const f of ['principal', 'terminales', 'puente'])
  await build({ entryPoints: [join(aqui, 'src', `${f}.ts`)], outfile: join(app, `${f}.cjs`), bundle: true, platform: 'node', format: 'cjs', target: 'node24', external: ['electron', 'node-pty'], legalComments: 'none', logLevel: 'warning' })
for (const f of ['puzel.bashrc', plataforma.startsWith('win32') ? 'puzel.ico' : 'puzel.png']) cpSync(join(aqui, 'recursos', f), join(app, f))
// la página de partida solo corre su propio programa
// con sus letras adentro (Inter y JetBrains Mono, solo las latinas): la página no puede bajar nada
const letra = (familia: string, paquete: string, archivo: string) => `@font-face{font-family:"${familia}";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${readFileSync(join(dirname(createRequire(import.meta.url).resolve(`${paquete}/package.json`)), 'files', archivo)).toString('base64')}) format("woff2")}`
const p = readFileSync(join(aqui, 'recursos', 'partida.html'), 'utf8').replace(/\r\n/g, '\n').replace('/*LETRAS*/', () => letra('Inter Variable', '@fontsource-variable/inter', 'inter-latin-wght-normal.woff2') + letra('JetBrains Mono Variable', '@fontsource-variable/jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2'))
writeFileSync(join(app, 'partida.html'), p.replace('HUELLA', `sha256-${createHash('sha256').update(/<script>([\s\S]*)<\/script>/.exec(p)![1]!).digest('base64')}`))
// node-pty trae sus partes de Windows y Mac ya hechas; la de Linux se compila una vez aquí
const pty = dirname(createRequire(import.meta.url).resolve('node-pty/package.json'))
const va = join(app, 'node_modules', 'node-pty')
// sin sus pruebas, mapas de código ni símbolos de depuración (.pdb): no hacen falta para correr
const sinSobras = (x: string) => !/\.(test\.js|map|pdb)$/.test(x)
for (const f of ['package.json', 'lib', 'LICENSE']) cpSync(join(pty, f), join(va, f), { recursive: true, dereference: true, filter: sinSobras })
if (existsSync(join(pty, 'prebuilds', plataforma))) cpSync(join(pty, 'prebuilds', plataforma), join(va, 'prebuilds', plataforma), { recursive: true, dereference: true, filter: sinSobras })
else if (plataforma === `${process.platform}-${process.arch}`) cpSync(ptyCompilado(), join(va, 'build', 'Release', 'pty.node'))
else throw new Error(`node-pty para ${plataforma} solo se puede compilar en ${plataforma}.`)
writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'puzel', productName: 'Puzel', version: (JSON.parse(readFileSync(join(aqui, 'package.json'), 'utf8')) as { version: string }).version, main: 'principal.cjs' }))
console.log('armado en', app)

/** Compila node-pty en una copia aparte (el original no se toca) con el node-gyp que trae npm. Usa node-addon-api: sirve igual para Electron. */
function ptyCompilado(): string {
  const v = (JSON.parse(readFileSync(join(pty, 'package.json'), 'utf8')) as { version: string }).version
  const listo = join(homedir(), '.cache', 'puzel-escritorio', `node-pty-${v}-${plataforma}`, 'pty.node')
  if (existsSync(listo)) return listo
  const t = join(dirname(listo), 'fuente')
  rmSync(t, { recursive: true, force: true })
  for (const f of ['package.json', 'binding.gyp', 'src', 'deps', 'scripts', 'third_party']) if (existsSync(join(pty, f))) cpSync(join(pty, f), join(t, f), { recursive: true, dereference: true })
  const addon = dirname(createRequire(join(pty, 'package.json')).resolve('node-addon-api/package.json'))
  cpSync(addon, join(t, 'node_modules', 'node-addon-api'), { recursive: true, dereference: true })
  const gyp = join(dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'node_modules', 'node-gyp', 'bin', 'node-gyp.js')
  execFileSync(process.execPath, [gyp, 'rebuild', '--release'], { cwd: t, stdio: ['ignore', 'ignore', 'inherit'] })
  cpSync(join(t, 'build', 'Release', 'pty.node'), listo)
  rmSync(t, { recursive: true, force: true })
  return listo
}
