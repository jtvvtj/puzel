/**
 * La marca «aquí se leyó tu correo», una por app. Vale para toda la app (chat, terminal, «Crear» y «Seguir»), porque
 * todos comparten su carpeta: lo que una conversación leyó y anotó en un archivo, otra lo podría mandar afuera. Queda
 * guardada en <raíz>/.puzel/servicios/correo-leido.json, y solo la persona la quita (Conectar, «Tus cuentas»). Una app de
 * Puzel se anota por su nombre y se olvida al borrarla. Una carpeta de la persona, por su ruta: quitarla de la lista no
 * borra sus archivos, así que la marca sigue ahí si la vuelve a abrir, ella o una carpeta de más arriba o más adentro.
 *
 * Cada asistente encerrado deja además un socket al lado (s…), por el que se le avisa que corte lo que tenía abierto
 * desde antes de la marca. El aviso se contesta: si alguien no contesta, el correo no se entrega.
 * Este archivo no importa el puente: lo usa también el encierro.
 */
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, lstatSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { connect, createServer, type Server } from 'node:net'
import { join } from 'node:path'
import { abiertaDe, abiertas } from './abiertas'
import { t as tr } from './idioma'
import { carpetaSegura, escribirSeguro } from './servicios-cuentas'

const carpetaDe = (raiz: string) => join(raiz, '.puzel', 'servicios')
const archivo = (raiz: string) => join(carpetaDe(raiz), 'correo-leido.json')

/** app, o ruta de una carpeta de la persona → desde cuándo. `null`: el archivo está, pero no se entiende; ahí se supone que todas leyeron. */
function marcas(raiz: string): Record<string, string> | null {
  const f = archivo(raiz)
  try {
    if (!lstatSync(f).isFile()) return null
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'ENOENT' ? {} : null
  }
  try {
    const x: unknown = JSON.parse(readFileSync(f, 'utf8'))
    return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, String(v)])) : null
  } catch {
    return null
  }
}
const dentro = (a: string, b: string) => a === b || a.startsWith(`${b}/`)
/** Las marcas que alcanzan a esta app: la de su nombre y las de su carpeta, si es de la persona. */
function suyas(m: Record<string, string>, raiz: string, app: string): string[] {
  const ruta = abiertaDe(raiz, app)?.ruta
  return Object.keys(m).filter((k) => k === app || (ruta && k.startsWith('/') && (dentro(k, ruta) || dentro(ruta, k))))
}
export const leyoCorreo = (raiz: string, app: string): boolean => {
  const m = marcas(raiz)
  return !m || suyas(m, raiz, app).length > 0
}
/** Con el archivo dañado, todas las que hay: así la persona las ve y las puede quitar. */
function todas(raiz: string): Record<string, string> {
  const ids = readdirSync(raiz, { withFileTypes: true }).filter((e) => e.isDirectory() && /^[a-z0-9][a-z0-9-]{0,60}$/.test(e.name)).map((e) => e.name)
  return Object.fromEntries([...ids, ...abiertas(raiz).map((a) => a.ruta)].map((k) => [k, '']))
}
/** Las apps marcadas, para mostrarlas. Una carpeta que ya no está en la lista no sale aquí, pero su marca queda. */
export function appsQueLeyeron(raiz: string): { app: string; cuando: string }[] {
  const m = marcas(raiz) ?? todas(raiz)
  const deAfuera = abiertas(raiz).flatMap(({ id }) => suyas(m, raiz, id).slice(0, 1).map((k) => ({ app: id, cuando: m[k]! })))
  return [...Object.entries(m).filter(([k]) => !k.startsWith('/') && !deAfuera.some((x) => x.app === k)).map(([app, cuando]) => ({ app, cuando })), ...deAfuera]
}
/** Si no se puede guardar, falla: quien llama no entrega el correo. */
export function marcarLeido(raiz: string, app: string): void {
  if (leyoCorreo(raiz, app)) return
  escribirSeguro(archivo(raiz), JSON.stringify({ ...marcas(raiz), [abiertaDe(raiz, app)?.ruta ?? app]: new Date().toISOString() }))
}
/** La quita la persona, o el borrado de los archivos de una app de Puzel. Nunca al sacar una carpeta de la lista. */
export function quitarMarca(raiz: string, app: string): void {
  const m = marcas(raiz) ?? todas(raiz)
  const quita = suyas(m, raiz, app)
  if (!quita.length) return
  for (const k of quita) delete m[k]
  escribirSeguro(archivo(raiz), JSON.stringify(m))
}

// ---------- cortar lo que estaba abierto ----------

/** El nombre es corto a propósito: un socket no admite rutas largas, y así mide lo mismo que puente.sock. */
const deApp = (app: string) => `s${createHash('sha256').update(app).digest('hex').slice(0, 6)}`

/**
 * Se queda atento a que esta app lea un correo, para cortar en ese momento. Hay que llamarlo antes de dejar salir nada.
 * Si no se puede escuchar, falla: un asistente al que no se le puede avisar seguiría conectado después de que otro lea el
 * correo, y nadie se enteraría. Quien llama no lo abre.
 */
export async function atenderCorte(raiz: string, app: string, cortar: () => void): Promise<() => void> {
  const d = carpetaDe(raiz)
  carpetaSegura(d)
  let srv: Server | null = null
  let f = ''
  for (let n = 0; n < 5 && !srv; n++) {
    f = join(d, `${deApp(app)}${randomBytes(2).toString('hex')}`)
    const s = createServer((c) => {
      c.on('error', () => c.destroy())
      cortar()
      c.end('ya\n')
    })
    srv = await new Promise<Server | null>((ok) => s.once('error', () => ok(null)).listen(f, () => ok(s)))
  }
  if (!srv) throw new Error(tr('correo.sin_corte', { carpeta: d }))
  srv.unref()
  return () => (srv.close(), rmSync(f, { force: true }))
}
/**
 * ¿Hay un asistente abierto en esta app (chat, terminal, «Crear», «Seguir»)? Se mira en la lista de sockets del sistema, sin
 * conectarse, porque conectarse le corta la salida. Uno que se cerró de golpe deja el archivo, pero ya no está en la lista.
 */
export function hayAbiertos(raiz: string, app: string): boolean {
  try {
    const suyos = readdirSync(carpetaDe(raiz)).filter((x) => x.startsWith(deApp(app)) && x.length === 11)
    if (!suyos.length) return false
    const vivos = readFileSync('/proc/net/unix', 'utf8').split('\n')
    return suyos.some((x) => vivos.some((l) => l.endsWith(`/.puzel/servicios/${x}`)))
  } catch (e) {
    // sin carpeta no hay nadie; si no se puede saber, se cuenta como abierto
    return (e as NodeJS.ErrnoException).code !== 'ENOENT' || existsSync(carpetaDe(raiz))
  }
}
/** Le avisa a cada asistente abierto de la app. true: todos cortaron. */
export async function cortarSalidas(raiz: string, app: string, espera = 3000): Promise<boolean> {
  const d = carpetaDe(raiz)
  const suyos = readdirSync(d).filter((x) => x.startsWith(deApp(app)) && x.length === 11)
  const r = await Promise.all(
    suyos.map(
      (x) =>
        new Promise<boolean>((ok) => {
          const f = join(d, x)
          const c = connect(f)
          let dijo = ''
          const reloj = setTimeout(() => (ok(false), c.destroy()), espera)
          c.on('data', (b) => (dijo += String(b)))
          c.on('error', (e: NodeJS.ErrnoException) => {
            // quedó de un asistente que se cerró de golpe: ya no hay nadie
            const nadie = e.code === 'ECONNREFUSED' || e.code === 'ENOENT'
            if (e.code === 'ECONNREFUSED') rmSync(f, { force: true })
            clearTimeout(reloj)
            ok(nadie)
          })
          c.on('close', () => (clearTimeout(reloj), ok(dijo === 'ya\n')))
        }),
    ),
  )
  return r.every(Boolean)
}
