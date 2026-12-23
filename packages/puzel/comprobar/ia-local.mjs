// Corre dentro del encierro, solo con una IA del propio computador: un puerto que nadie más ve (la red de adentro es
// propia) y que lleva al socket del filtro (src/ia-local/filtro.ts).   node ia-local.mjs <puerto> comando args…
import { spawn } from 'node:child_process'
import { connect, createServer } from 'node:net'

const [puerto, cmd, ...args] = process.argv.slice(2)
const s = createServer((a) => {
  const b = connect('/tmp/red/ia.sock')
  a.pipe(b).pipe(a)
  for (const [x, y] of [[a, b], [b, a]]) x.on('error', () => y.destroy()).on('close', () => y.destroy())
})
s.on('error', (e) => (console.error(e.message), process.exit(1)))
s.listen(Number(puerto), '127.0.0.1', () => {
  const h = spawn(cmd, args, { stdio: 'inherit' })
  h.on('error', (e) => (console.error(e.message), process.exit(1)))
  h.on('exit', (c) => process.exit(c ?? 1))
})
