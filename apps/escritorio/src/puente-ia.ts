/**
 * El lado de Windows (y de Mac) del puente a la IA del computador. El motor vive en Linux y no llega al 127.0.0.1 de
 * afuera: este programa lanza ahí un ayudante (packages/puzel/comprobar/puente-ia.mjs) y se hablan por su entrada y
 * salida, con HTTP/2. No se abre ningún puerto ni se toca el firewall: solo se CONECTA a 127.0.0.1.
 *
 * Existe solo mientras la persona tiene activada la IA local. Si se corta, vuelve solo; se cierra con Puzel. Aquí se
 * repite el filtro del motor: aunque el otro lado fallara, de aquí no sale otra cosa.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { request } from 'node:http'
import { performServerHandshake, type ServerHttp2Session, type ServerHttp2Stream, type IncomingHttpHeaders } from 'node:http2'
import { Duplex } from 'node:stream'
import { destinoLocal, permitida } from '../../../packages/puzel/src/ia-local/destino'

/** Cuánto se espera antes de volver a lanzarlo; después del último, siempre ese. */
export const ESPERAS = [2_000, 5_000, 15_000, 60_000]
/** Si estuvo andando este rato, la cuenta parte de nuevo. */
const SANO = 60_000
/** Tras suspender el computador la tubería puede quedar muda sin cerrarse: se le pregunta cada tanto si sigue ahí. */
const LATIDO = 30_000

export interface PuenteIaOpciones {
  /** el ayudante: programa y argumentos, ya para correr dentro de Linux */
  comando: () => [string, string[]]
  /** la carpeta de Puzel en Linux: ahí queda el socket */
  carpeta: () => string
  /** le entrega la llave al motor ('' : ya no hay puente) */
  avisa: (llave: string) => Promise<unknown>
  lanza?: typeof spawn
  latido?: number
  esperas?: readonly number[]
}

export class PuenteIa {
  private h: ChildProcess | null = null
  private quiere = false
  private fallos = 0
  private espera: ReturnType<typeof setTimeout> | undefined
  constructor(private readonly o: PuenteIaOpciones) {}
  get andando() {
    return this.h !== null
  }
  enciende() {
    if (this.quiere) return
    this.quiere = true
    this.fallos = 0
    this.parte()
  }
  apaga() {
    this.quiere = false
    clearTimeout(this.espera)
    const h = this.h
    this.h = null
    if (!h) return
    // al cerrarle la entrada sale solo y borra su socket; si no hace caso, se corta
    h.stdin?.end()
    const reloj = setTimeout(() => h.kill('SIGKILL'), 2000)
    reloj.unref()
    h.once('exit', () => clearTimeout(reloj))
  }
  private parte() {
    const llave = randomBytes(32).toString('base64url')
    const [cmd, args] = this.o.comando()
    const h = (this.o.lanza ?? spawn)(cmd, args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true })
    this.h = h
    const desde = Date.now()
    let latido: ReturnType<typeof setInterval> | undefined
    let fin = false
    const termino = () => {
      if (fin) return
      fin = true
      clearInterval(latido)
      // apagado a propósito: de eso se encarga apaga()
      if (this.h !== h) return
      // sin pedir por favor: si quedó colgado, no contestaría
      h.kill('SIGKILL')
      this.h = null
      if (!this.quiere) return
      void this.o.avisa('').catch(() => {})
      if (Date.now() - desde > SANO) this.fallos = 0
      const es = this.o.esperas ?? ESPERAS
      this.espera = setTimeout(() => this.quiere && this.parte(), es[Math.min(this.fallos++, es.length - 1)])
    }
    h.on('error', termino).on('exit', termino)
    h.stdin!.on('error', termino)
    // la llave va por la entrada, nunca como argumento: los argumentos los ve cualquier programa del computador
    h.stdin!.write(`${JSON.stringify({ llave, carpeta: this.o.carpeta() })}\n`)
    const s: ServerHttp2Session = performServerHandshake(Duplex.from({ readable: h.stdout!, writable: h.stdin! } as never))
    s.on('error', termino).on('close', termino)
    // el ayudante se conecta cuando su socket ya atiende: recién ahí el motor puede usarlo
    s.once('remoteSettings', () => void this.o.avisa(llave).catch(termino))
    s.on('stream', atiende)
    let sin = 0
    latido = setInterval(() => {
      if (sin++ >= 2) return termino()
      if (!s.destroyed) s.ping(() => void (sin = 0))
    }, this.o.latido ?? LATIDO)
  }
}

/** Un pedido que llega de Linux: se revisa entero otra vez y se hace en este computador. */
export function atiende(st: ServerHttp2Stream, c: IncomingHttpHeaders) {
  st.on('error', () => {})
  // con close() Node manda primero un final normal, y del otro lado parecería una respuesta entera
  const cortado = () => void st.destroy(new Error('cortado'))
  const no = (estado: number) => {
    if (st.destroyed) return
    if (st.headersSent) return cortado()
    st.respond({ ':status': estado })
    st.end()
  }
  const metodo = String(c[':method'])
  const ruta = String(c[':path'])
  const d = destinoLocal(c['x-puzel-destino'])
  if (!d || !permitida(metodo, ruta)) return no(403)
  const p = request({ host: d.host, port: d.puerto, method: metodo, path: ruta, agent: false, headers: { accept: 'application/json, text/event-stream', ...(metodo === 'POST' ? { 'content-type': 'application/json' } : {}), ...(typeof c.authorization === 'string' ? { authorization: c.authorization } : {}) } }, (a) => {
    // las redirecciones no se siguen: el motor las cuenta como error
    if (st.destroyed) return void a.destroy()
    st.respond({ ':status': a.statusCode ?? 502, 'content-type': String(a.headers['content-type'] ?? 'application/json') })
    // cortado a la mitad: se corta también, no se termina como si estuviera entero
    a.on('error', cortado).on('close', () => a.complete || cortado())
    a.pipe(st)
  })
  p.on('error', () => no(502))
  st.on('close', () => p.destroy())
  st.pipe(p)
}
