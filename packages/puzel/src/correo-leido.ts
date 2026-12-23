/**
 * La marca «aquí se leyó tu correo», una por app. Vale para toda la app (chat, terminal, «Crear» y «Seguir»), porque
 * todos comparten su carpeta: lo que una conversación leyó y anotó en un archivo, otra lo podría mandar afuera. Queda
 * guardada en <raíz>/.puzel/servicios/correo-leido.json, y solo la persona la quita (Conectar, «Tus cuentas»).
 *
 * Cada asistente encerrado deja además un socket al lado (s…), por el que se le avisa que corte lo que tenía abierto
 * desde antes de la marca. El aviso se contesta: si alguien no contesta, el correo no se entrega.
 * Este archivo no importa el puente: lo usa también el encierro.
 */
import { createHash, randomBytes } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { connect, createServer, type Server } from 'node:net'
import { join } from 'node:path'
import { abiertas } from './abiertas'
import { carpetaSegura, escribirSeguro } from './servicios-cuentas'

const carpetaDe = (raiz: string) => join(raiz, '.puzel', 'servicios')
const archivo = (raiz: string) => join(carpetaDe(raiz), 'correo-leido.json')

/** app → desde cuándo. `null`: el archivo está, pero no se entiende; ahí se supone que todas leyeron. */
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
export const leyoCorreo = (raiz: string, app: string): boolean => {
  const m = marcas(raiz)
  return !m || Object.hasOwn(m, app)
}
/** Con el archivo dañado, todas las que hay: así la persona las ve y las puede quitar. */
function todas(raiz: string): Record<string, string> {
  const ids = readdirSync(raiz, { withFileTypes: true }).filter((e) => e.isDirectory() && /^[a-z0-9][a-z0-9-]{0,60}$/.test(e.name)).map((e) => e.name)
  return Object.fromEntries([...ids, ...abiertas(raiz).map((a) => a.id)].map((id) => [id, '']))
}
/** Las apps marcadas, para mostrarlas. */
export const appsQueLeyeron = (raiz: string): { app: string; cuando: string }[] => Object.entries(marcas(raiz) ?? todas(raiz)).map(([app, cuando]) => ({ app, cuando }))
/** Si no se puede guardar, falla: quien llama no entrega el correo. */
export function marcarLeido(raiz: string, app: string): void {
  if (leyoCorreo(raiz, app)) return
  escribirSeguro(archivo(raiz), JSON.stringify({ ...marcas(raiz), [app]: new Date().toISOString() }))
}
export function quitarMarca(raiz: string, app: string): void {
  const m = marcas(raiz) ?? todas(raiz)
  if (!Object.hasOwn(m, app)) return
  delete m[app]
  escribirSeguro(archivo(raiz), JSON.stringify(m))
}

// ---------- cortar lo que estaba abierto ----------

/** El nombre es corto a propósito: un socket no admite rutas largas, y así mide lo mismo que puente.sock. */
const deApp = (app: string) => `s${createHash('sha256').update(app).digest('hex').slice(0, 6)}`

/**
 * Se queda atento a que esta app lea un correo, para cortar en ese momento. Hay que llamarlo antes de dejar salir nada.
 * Si no se puede escuchar aquí, tampoco puede haber puente ni correo (su socket está en la misma carpeta).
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
  if (!srv) return () => {}
  srv.unref()
  return () => (srv.close(), rmSync(f, { force: true }))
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
