/** Arma el programa para Windows. Las páginas no van aquí: las entrega el motor. uso: tsx armar.mts [carpeta con electron/] */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { build } from 'esbuild'

const aqui = import.meta.dirname
const app = join(process.argv[2] ?? join(aqui, 'dist'), 'app')
rmSync(app, { recursive: true, force: true })
mkdirSync(app, { recursive: true })
for (const f of ['principal', 'terminales', 'puente'])
  await build({ entryPoints: [join(aqui, 'src', `${f}.ts`)], outfile: join(app, `${f}.cjs`), bundle: true, platform: 'node', format: 'cjs', target: 'node24', external: ['electron', 'node-pty'], legalComments: 'none', logLevel: 'warning' })
for (const f of ['puzel.bashrc', 'puzel.ico']) cpSync(join(aqui, 'recursos', f), join(app, f))
// la página de partida solo corre su propio programa
const p = readFileSync(join(aqui, 'recursos', 'partida.html'), 'utf8').replace(/\r\n/g, '\n')
writeFileSync(join(app, 'partida.html'), p.replace('HUELLA', `sha256-${createHash('sha256').update(/<script>([\s\S]*)<\/script>/.exec(p)![1]!).digest('base64')}`))
// node-pty trae sus partes de Windows ya hechas
const pty = dirname(createRequire(import.meta.url).resolve('node-pty/package.json'))
const va = join(app, 'node_modules', 'node-pty')
for (const f of ['package.json', 'lib', 'LICENSE', join('prebuilds', 'win32-x64')]) if (existsSync(join(pty, f))) cpSync(join(pty, f), join(va, f), { recursive: true, dereference: true })
writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'puzel', productName: 'Puzel', version: (JSON.parse(readFileSync(join(aqui, 'package.json'), 'utf8')) as { version: string }).version, main: 'principal.cjs' }))
console.log('armado en', app)
