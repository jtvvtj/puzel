// Corre dentro del encierro del asistente: ofrece un proxy en 127.0.0.1 que sale por el socket de salida-red.ts, y lanza
// al asistente con él.   node salida.mjs comando args…
import { spawn } from 'node:child_process'
import { connect, createServer } from 'node:net'

// en una terminal, Ctrl+C es para el asistente
if (process.stdin.isTTY) process.on('SIGINT', () => {})
const [cmd, ...args] = process.argv.slice(2)
const s = createServer((a) => {
  const b = connect('/tmp/red/red.sock')
  a.pipe(b).pipe(a)
  for (const [x, y] of [[a, b], [b, a]]) x.on('error', () => y.destroy()).on('close', () => y.destroy())
})
s.listen(0, '127.0.0.1', () => {
  const p = `http://127.0.0.1:${s.address().port}`
  const no = 'localhost,127.0.0.1,::1'
  const h = spawn(cmd, args, { stdio: 'inherit', env: { ...process.env, HTTPS_PROXY: p, https_proxy: p, HTTP_PROXY: p, http_proxy: p, NO_PROXY: no, no_proxy: no, NODE_USE_ENV_PROXY: '1' } })
  h.on('error', (e) => (console.error(e.message), process.exit(1)))
  h.on('exit', (c) => process.exit(c ?? 1))
})
