// El lado de Linux del puente a la IA del computador, en Windows y Mac. Lo lanza el programa de escritorio
// (apps/escritorio/src/puente-ia.ts) y se hablan por su entrada y salida, con HTTP/2: no se abre ningún puerto.
// Aquí queda un socket (0600, en una carpeta 0700) para el motor de Puzel. Sin la llave no atiende.
// La primera línea de la entrada trae {llave, carpeta}. Si el programa se cierra, esto también.
import { createHash, timingSafeEqual } from 'node:crypto'
import { chmodSync, lstatSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { connect } from 'node:http2'
import { join } from 'node:path'
import { Duplex } from 'node:stream'

// la misma lista de src/ia-local/destino.ts (una prueba revisa que no se separen)
const RUTAS = ['GET /v1/models', 'GET /api/v1/models', 'GET /v1/models/capabilities', 'GET /props', 'GET /api/tags', 'GET /api/ps', 'POST /api/show', 'POST /v1/chat/completions']
const huella = (x) => createHash('sha256').update(String(x ?? '')).digest()

const nada = () => process.exit(0)
const primera = await new Promise((ok, mal) => {
  let b = Buffer.alloc(0)
  const lee = () => {
    for (let x; (x = process.stdin.read()); ) {
      b = Buffer.concat([b, x])
      const i = b.indexOf(10)
      if (i < 0) {
        if (b.length > 10_000) mal(new Error('sin primera línea'))
        continue
      }
      process.stdin.off('readable', lee).off('end', nada)
      if (b.length > i + 1) process.stdin.unshift(b.subarray(i + 1))
      return ok(JSON.parse(b.subarray(0, i).toString()))
    }
  }
  process.stdin.on('readable', lee).once('end', nada)
})
if (typeof primera.llave !== 'string' || primera.llave.length < 32) throw new Error('sin llave')
const llave = huella(primera.llave)
const carpeta = join(primera.carpeta, '.puzel', 'ia-local')
mkdirSync(carpeta, { recursive: true, mode: 0o700 })
if (lstatSync(carpeta).isSymbolicLink()) throw new Error('la carpeta es un enlace')
chmodSync(carpeta, 0o700)
const f = join(carpeta, 'puente.sock')
rmSync(f, { force: true })

let s = null
const srv = createServer({ maxHeaderSize: 16_384 }, (q, r) => {
  r.on('error', () => {})
  const no = (c) => void r.writeHead(c, { connection: 'close' }).end()
  if (!timingSafeEqual(huella(q.headers['x-puzel-llave']), llave)) return no(401)
  if (!RUTAS.includes(`${q.method} ${q.url}`)) return no(403)
  if (!s || s.closed || s.destroyed) return no(502)
  const st = s.request({ ':method': q.method, ':path': q.url, 'x-puzel-destino': String(q.headers['x-puzel-destino'] ?? ''), 'content-type': 'application/json', ...(q.headers.authorization ? { authorization: q.headers.authorization } : {}) })
  st.on('response', (c) => {
    r.writeHead(c[':status'], { 'content-type': c['content-type'] ?? 'application/json' })
    st.pipe(r, { end: false })
  })
  // cortado a la mitad se corta también de este lado: no se hace pasar por una respuesta entera
  st.on('error', () => {}).on('close', () => (!r.headersSent ? no(502) : st.rstCode ? r.destroy() : r.end()))
  r.on('close', () => st.close(8))
  q.pipe(st)
})
srv.requestTimeout = 120_000
srv.timeout = 0
await new Promise((ok, mal) => srv.once('error', mal).listen(f, ok))
chmodSync(f, 0o600)
// solo el suyo: si ya partió otro puente, el socket que está ahí es de ese
const mio = statSync(f).ino
const fin = () => {
  if (statSync(f, { throwIfNoEntry: false })?.ino === mio) rmSync(f, { force: true })
  process.exit(0)
}
// se conecta recién ahora: que el otro lado vea la conexión significa que el socket ya atiende
s = connect('http://puente', { createConnection: () => Duplex.from({ readable: process.stdin, writable: process.stdout }) })
s.on('error', (e) => (console.error(e.message), fin())).on('close', fin)
process.stdin.on('end', fin)
process.on('SIGTERM', fin).on('SIGHUP', fin).on('SIGINT', fin)
