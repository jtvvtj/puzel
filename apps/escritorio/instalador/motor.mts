/**
 * Arma el motor que va dentro del instalador: Node, Puzel, la biblioteca y las páginas, en un solo archivo para Linux.
 * Corre desde la copia pública del repo, que no trae código de librerías que no se pueden repartir.
 *   tsx instalador/motor.mts <carpeta de salida> [--arch arm64]
 * Con --arch arm64 arma el de Linux arm64 (la máquina de los Mac con Apple Silicon) desde un Linux x64: Node oficial de
 * arm64 con su huella y los paquetes de esa plataforma. Ese no se puede probar aquí: se prueba al abrirlo en el Mac.
 */
import { bajar } from './bajar.mts'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir, userInfo } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '../../..')
const sale = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : join(raiz, 'apps/escritorio/dist'))
const i = process.argv.indexOf('--arch')
const arch = i > 0 ? process.argv[i + 1]! : process.arch
if (!['x64', 'arm64'].includes(arch)) throw new Error(`No sé armar el motor para ${arch}.`)
const cruzado = arch !== process.arch
const destino = join(sale, arch === 'x64' ? 'motor' : `motor-${arch}`)
const t = join(sale, 'motor-arbol')
const version = (JSON.parse(readFileSync(join(raiz, 'apps/escritorio/package.json'), 'utf8')) as { version: string }).version
const corre = (c: string, a: string[], cwd = raiz) => execFileSync(c, a, { cwd, stdio: ['ignore', 'ignore', 'inherit'] })
for (const l of readdirSync(join(raiz, 'packages/registry/items'))) {
  const j = join(raiz, 'packages/registry/items', l, 'library.json')
  if (existsSync(j) && /"distribution": *"download"/.test(readFileSync(j, 'utf8')) && readdirSync(join(raiz, 'packages/registry/items', l), { recursive: true }).some((f) => /\.tsx$/.test(String(f)))) throw new Error(`${l} no se puede repartir: arma el motor desde la copia limpia.`)
}
rmSync(t, { recursive: true, force: true })
mkdirSync(t, { recursive: true })
const lleva = (f: string, sin?: RegExp) => cpSync(join(raiz, f), join(t, f), { recursive: true, filter: (x) => !/(^|\/)(node_modules|test|\.turbo|bench)(\/|$)/.test(relative(raiz, x)) && !sin?.test(x) })
for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'packages/puzel', 'packages/exporter', 'packages/registry', 'packages/catalog/src', 'packages/catalog/package.json', 'data', 'tsconfig.base.json', 'pnpm-workspace.yaml', 'apps/studio/src/styles/theme.css']) if (existsSync(join(raiz, f))) lleva(f)
// la pantalla se compila siempre aquí: un apps/studio/dist viejo dejó una 0.2.0 con la pantalla de la 0.1.x
corre('pnpm', ['--filter', '@puzel/studio', 'build'])
cpSync(join(raiz, 'apps/studio/dist'), join(t, 'studio'), { recursive: true })
// solo los paquetes que el motor usa, con las versiones y huellas fijadas en instalador/motor/package-lock.json
const fijos = JSON.parse(readFileSync(join(import.meta.dirname, 'motor/package.json'), 'utf8')) as { dependencies: Record<string, string> }
// un paquete nuevo del motor que no esté en esa lista lo dejaría sin encender en el computador de la persona
for (const p of ['puzel', 'exporter']) {
  const pideP = Object.keys((JSON.parse(readFileSync(join(raiz, 'packages', p, 'package.json'), 'utf8')) as { dependencies?: Record<string, string> }).dependencies ?? {})
  const sin = pideP.filter((n) => !n.startsWith('@puzel/') && !(n in fijos.dependencies))
  if (sin.length) throw new Error(`packages/${p} usa ${sin.join(', ')}, y falta en instalador/motor/package.json: agrégalo y rehaz su package-lock.json.`)
}
for (const [n, v] of Object.entries(fijos.dependencies)) {
  const donde = ['packages/puzel', 'packages/exporter', '.'].map((d) => join(raiz, d, 'node_modules', n, 'package.json')).find((f) => existsSync(f))
  const probada = donde && (JSON.parse(readFileSync(donde, 'utf8')) as { version: string }).version
  if (probada !== v) throw new Error(`instalador/motor pide ${n} ${v}, pero aquí se prueba ${probada ?? 'ninguna'}: ponlas iguales y rehaz su package-lock.json.`)
}
for (const f of ['package.json', 'package-lock.json']) cpSync(join(import.meta.dirname, 'motor', f), join(t, f))
corre('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--silent', ...(cruzado ? [`--cpu=${arch}`, '--os=linux'] : [])], t)
if (cruzado && !existsSync(join(t, 'node_modules', '@esbuild', `linux-${arch}`))) throw new Error(`npm no dejó las partes de ${arch}.`)
mkdirSync(join(t, 'node_modules/@puzel'), { recursive: true })
for (const p of ['exporter', 'registry', 'puzel', 'catalog']) symlinkSync(`../../packages/${p}`, join(t, 'node_modules/@puzel', p))
// el mismo Node con que se armó (o su gemelo oficial de la otra plataforma), con npm: la persona no tiene que instalar nada
const nodo = cruzado ? await nodeDe(arch) : dirname(dirname(process.execPath))
// LICENSE, README y CHANGELOG: con ellos el encierro reconoce un Node oficial y se lo presta a la app
// sin __pycache__: node-gyp los deja en el npm de quien compiló (al armar node-pty) y llevan la ruta de su carpeta personal
for (const f of ['bin/node', 'LICENSE', 'README.md', 'CHANGELOG.md', 'lib/node_modules/npm']) cpSync(join(nodo, f), join(t, 'node', f), { recursive: true, verbatimSymlinks: true, filter: (x) => !/(^|\/)__pycache__(\/|$)|\.pyc$/.test(x) })
for (const x of ['npm', 'npx']) symlinkSync(`../lib/node_modules/npm/bin/${x}-cli.js`, join(t, 'node/bin', x))
// lo que el código pide de su carpeta tiene que estar: si no, se vería recién en el computador de otra persona
// .git y las fotos solo los usa la versión instalada con git; las marcas de la revisión semanal existen recién cuando corre (sin ellas no hay avisos)
const NO_AQUI = /^(\.git|apps\/studio\/public\/thumbs|data\/apps\/revision-semanal\.json)$/
const pide = ['puzel', 'exporter', 'catalog'].flatMap((p) => readdirSync(join(t, 'packages', p, 'src'), { recursive: true }).filter((f) => /\.ts$/.test(String(f))).map((f) => readFileSync(join(t, 'packages', p, 'src', String(f)), 'utf8')))
const falta = [...new Set(pide.flatMap((c) => [...c.matchAll(/join\(PUZEL_ROOT,\s*((?:'[^']+'(?:,\s*)?)+)\)/g)].map((m) => m[1]!.match(/[^',\s]+/g)!.join('/'))))].filter((f) => !NO_AQUI.test(f) && !existsSync(join(t, f)))
if (falta.length) throw new Error(`Al motor le falta ${falta.join(', ')}.`)
// el motor tiene que encerrar algo de verdad, con su propio Node y sin nada de este repositorio
const prueba = join(sale, 'prueba')
if (!cruzado) {
rmSync(prueba, { recursive: true, force: true })
mkdirSync(prueba)
const dijo = execFileSync(join(t, 'node/bin/node'), ['--import', 'tsx', '--input-type=module', '-e', "const { comando, entornoLimpio } = await import('./packages/puzel/src/comprobar/arnes.ts'); const { spawnSync } = await import('node:child_process'); const [c, a] = comando(process.argv[1], ['node', '-e', 'console.log(\"ENCERRADO\", require(\"fs\").readdirSync(process.env.PUZEL_MIRA).length)'], { red: false }); const r = spawnSync(c, a, { encoding: 'utf8', env: entornoLimpio({ PUZEL_MIRA: '/home' }) }); console.log(r.stdout, r.stderr)", prueba], { cwd: t, encoding: 'utf8', env: { PATH: '/usr/bin:/bin', HOME: process.env.HOME } })
rmSync(prueba, { recursive: true, force: true })
if (!dijo.includes('ENCERRADO')) throw new Error(`El motor no puede encerrar una app: ${dijo.trim()}`)
// y tiene que cargar entero solo con sus paquetes: si falta uno, no enciende
const carga = execFileSync(join(t, 'node/bin/node'), ['--import', 'tsx', '--input-type=module', '-e', "await import('./packages/puzel/src/taller.ts'); console.log('CARGA'); process.exit(0)"], { cwd: t, encoding: 'utf8' })
if (!carga.includes('CARGA')) throw new Error(`El motor no carga: ${carga.trim()}`)
}
// nada de quien lo arma dentro del motor: ni su carpeta personal, ni sus correos, ni carpetas de trabajo, ni .git o .env
const propio = [...new Set([
  '/tmp/' + 'claude-',
  // en el CI la carpeta es /home/runner, que aparece en paquetes de terceros y no es de nadie
  ...(process.env.CI ? [] : [`${homedir()}/`, `/mnt/c/Users/${userInfo().username}/`, `C:\\Users\\${userInfo().username}\\`]),
  ...['--global', '--local'].map((d) => { try { return execFileSync('git', ['config', d, 'user.email'], { cwd: raiz, encoding: 'utf8' }).trim() } catch { return '' } }).filter((c) => c.includes('@') && !c.includes('noreply')),
])]
const filtra = (() => { try { return execFileSync('grep', ['-rlaF', ...propio.flatMap((p) => ['-e', p]), '.'], { cwd: t, encoding: 'utf8', maxBuffer: 1 << 26 }) } catch (e) { if ((e as { status?: number }).status === 1) return ''; throw e } })()
const sobra = readdirSync(t, { recursive: true }).map(String).filter((f) => /(^|\/)(\.git|\.env(\.[\w.-]+)?)$/.test(f) && !/\.env\.example$/.test(f))
if (filtra || sobra.length) throw new Error(`El motor lleva datos de este computador:\n${filtra}${sobra.join('\n')}`)
mkdirSync(destino, { recursive: true })
// dueño 0 en el archivo, no el usuario de quien lo arma (tar guarda su nombre en cada entrada)
corre('tar', ['--owner=0', '--group=0', '--numeric-owner', '-C', t, '-czf', join(destino, 'motor.tar.gz'), '.'])
writeFileSync(join(destino, 'version.json'), JSON.stringify({ version }))
console.log(`motor ${version} ${arch}: ${Math.round(statSync(join(destino, 'motor.tar.gz')).size / 1e6)} MB`)

/** Node oficial de la misma versión para otra plataforma, comprobado contra la lista de huellas de nodejs.org. */
async function nodeDe(a: string): Promise<string> {
  const v = process.version
  const nombre = `node-${v}-linux-${a}`
  const listo = join(homedir(), '.cache', 'puzel-escritorio', nombre)
  if (existsSync(join(listo, 'bin', 'node'))) return listo
  const base = `https://nodejs.org/dist/${v}`
  const archivo = await (await bajar(`${base}/${nombre}.tar.xz`)).arrayBuffer()
  const huellas = await (await bajar(`${base}/SHASUMS256.txt`)).text()
  if (!huellas.includes(`${createHash('sha256').update(Buffer.from(archivo)).digest('hex')}  ${nombre}.tar.xz`)) throw new Error(`Node ${v} para ${a} no llegó bien.`)
  const tar = `${listo}.tar.xz`
  mkdirSync(dirname(listo), { recursive: true })
  writeFileSync(tar, Buffer.from(archivo))
  execFileSync('tar', ['-xJf', tar, '-C', dirname(listo)])
  rmSync(tar)
  return listo
}
