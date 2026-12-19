// Vista previa sin red: la app corre en su propio espacio de red y solo se comunica por dos sockets que abre quien la
// lanzó (montados en solo lectura en /tmp/puente). Este programa corre adentro: levanta la app, ofrece conexiones hacia
// afuera para el navegador (app.sock) y deja llegar a los servicios de mentira (serv.sock).
//   node puente.mjs <puerto de la app> <puerto de los servicios | 0> comando args…
import { spawn } from 'node:child_process'
import { connect, createServer } from 'node:net'

const [puerto, servicios, cmd, ...args] = process.argv.slice(2)
const unir = (a, b) => {
  a.pipe(b).pipe(a)
  for (const [x, y] of [[a, b], [b, a]]) x.on('error', () => y.destroy()).on('close', () => y.destroy())
}
function ofrecer() {
  const s = connect('/tmp/puente/app.sock')
  let usada = false
  s.on('error', () => {})
  s.on('close', () => usada || setTimeout(ofrecer, 200))
  s.once('readable', () => {
    if (usada || s.readableLength === 0) return
    usada = true
    ofrecer()
    unir(s, connect(Number(puerto), '127.0.0.1'))
  })
}
for (let i = 0; i < 24; i++) ofrecer()
if (servicios !== '0') createServer((c) => unir(c, connect('/tmp/puente/serv.sock'))).listen(Number(servicios), '127.0.0.1')
const h = spawn(cmd, args, { stdio: 'inherit' })
h.on('exit', (c) => process.exit(c ?? 1))
