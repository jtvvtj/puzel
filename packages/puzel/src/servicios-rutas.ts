/**
 * Las rutas de «Conectar» para las cuentas de servicios y los permisos del puente. Enchufe en servirTaller, después
 * de revisar la llave:  if (/^\/servicios(\/|$)/.test(ruta)) return void rutasServicios(t.raiz, req, res, ruta)
 *
 *   GET  /servicios                     cuentas conectadas (sin pases) y qué servicios se conectan con un botón
 *   POST /servicios/conectar            {servicio, apodo, de?}  → {espera, url} (la página abre url en el navegador)
 *   GET  /servicios/espera?id=          {fin: esperando | listo | fallo, problema}
 *   POST /servicios/desconectar         {cuenta}
 *   GET  /servicios/app?app=            la cuenta que usa esa app en cada servicio
 *   POST /servicios/app                 {app, servicio, cuenta: id | 'ninguna' | null}
 *   GET  /servicios/correo              las cuentas personales (correo, Google, Notion), qué se permitió y qué apps usan cada una
 *   POST /servicios/google/conectar     {cliente: el JSON de Google, permisos: {correo?, agenda?, drive?, planillas?: leer | escribir}, de?} → {espera, url}
 *   POST /servicios/google/borrar-leido {cuenta}: los chats que leyeron de un Google ya desconectado (lecturas.ts)
 *   POST /servicios/correo/conectar     {proveedor, direccion, secreto, usuario?, imap?, smtp?}: prueba y, si entra, guarda
 *   POST /servicios/correo/probar       {cuenta}
 *   POST /servicios/correo/quitar-marca {app}: la persona quita «aquí se leyó tu correo» (correo-leido.ts)
 *   GET  /servicios/pendientes          lo que la IA quiere hacer y espera permiso
 *   POST /servicios/permiso             {id, si}
 *   GET  /servicios/registro?app=       lo último que la IA hizo con los servicios en esa app
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { appsQueLeyeron } from './correo-leido'
import { puenteDe } from './puente-servicios'
import { borrarLoLeido, porBorrar } from './lecturas'
import { cuentasDe, GOOGLE, PERSONALES } from './servicios-cuentas'
import { t as tr } from './idioma'

async function leer(req: IncomingMessage): Promise<Record<string, unknown>> {
  const p: Buffer[] = []
  let n = 0
  for await (const c of req) {
    n += (c as Buffer).length
    if (n > 10_000) throw new Error(tr('motor-barrido.pedido.grande'))
    p.push(c as Buffer)
  }
  const j = p.length ? JSON.parse(Buffer.concat(p).toString('utf8')) : {}
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error(tr('motor-barrido.pedido.no_entendi'))
  return j
}
const texto = (x: unknown) => (typeof x === 'string' ? x : '')

export async function rutasServicios(raiz: string, req: IncomingMessage, res: ServerResponse, ruta: string, borrar?: Parameters<typeof borrarLoLeido>[2]): Promise<void> {
  const deGoogle = () => porBorrar(raiz, c.personales().flatMap((x) => (x.servicio === GOOGLE ? [x.id, x.apodo] : [])))
  const json = (s: number, x: unknown) => void res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
  const c = cuentasDe(raiz)
  const p = puenteDe(raiz)
  const q = new URL(req.url ?? '/', 'http://x').searchParams
  const GET = req.method === 'GET'
  const POST = req.method === 'POST'
  try {
    // el puente escucha desde que se usa la primera vez (también lo abre servirTaller al partir)
    await p.servir()
    if (GET && ruta === '/servicios') return json(200, { conectables: Object.keys(await c.servidores()).filter((s) => !PERSONALES.has(s)), cuentas: c.lista().filter((x) => !PERSONALES.has(x.servicio)) })
    if (POST && ruta === '/servicios/conectar') {
      const x = await leer(req)
      return json(200, await c.conectar(texto(x.servicio), texto(x.apodo), texto(x.de) || undefined))
    }
    if (POST && ruta === '/servicios/google/conectar') return json(200, await c.conectarGoogle(await leer(req)))
    if (POST && ruta === '/servicios/google/borrar-leido') {
      const cuenta = texto((await leer(req)).cuenta)
      // solo lo de una que ya se desconectó
      if (borrar && deGoogle().some((x) => x.cuenta === cuenta)) borrarLoLeido(raiz, cuenta, borrar)
      return json(200, { porBorrar: deGoogle() })
    }
    if (GET && ruta === '/servicios/espera') return json(200, c.espera(q.get('id') ?? ''))
    if (POST && ruta === '/servicios/desconectar') {
      const confirmado = await c.desconectar(texto((await leer(req)).cuenta))
      return json(200, { cuentas: c.lista(), confirmado, porBorrar: deGoogle() })
    }
    if (GET && ruta === '/servicios/app') {
      const app = q.get('app') ?? ''
      return json(200, { usadas: c.usadas(app), elegidas: c.elegidas(app) })
    }
    if (POST && ruta === '/servicios/app') {
      const x = await leer(req)
      const app = texto(x.app)
      c.elegir(app, texto(x.servicio), x.cuenta === null ? null : texto(x.cuenta))
      return json(200, { usadas: c.usadas(app), elegidas: c.elegidas(app) })
    }
    if (GET && ruta === '/servicios/correo') return json(200, { cuentas: c.personales(), leidas: appsQueLeyeron(raiz), porBorrar: deGoogle() })
    if (POST && ruta === '/servicios/correo/quitar-marca') {
      const app = texto((await leer(req)).app)
      if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(app)) return json(400, { error: tr('servicios-gasto.cuentas.app_no_existe') })
      return (p.olvidarLectura(app), json(200, { leidas: appsQueLeyeron(raiz) }))
    }
    if (POST && ruta === '/servicios/correo/conectar') return (await c.conectarCorreo(await leer(req)), json(200, { cuentas: c.personales() }))
    if (POST && ruta === '/servicios/correo/probar') return (await c.probar(texto((await leer(req)).cuenta)), json(200, { bien: true }))
    if (GET && ruta === '/servicios/pendientes') return json(200, { pendientes: p.pendientes(), leidas: appsQueLeyeron(raiz).map((l) => l.app) })
    if (POST && ruta === '/servicios/permiso') {
      const x = await leer(req)
      // la ventana se entera de la marca antes de que el correo llegue a la IA: desde ya frena la vista de esa app
      const leera = x.si === true ? p.pendientes().filter((y) => y.id === x.id && y.tipo === 'leer').map((y) => y.app) : []
      return json(200, { hecho: p.decidir(texto(x.id), x.si === true), leidas: [...new Set([...appsQueLeyeron(raiz).map((l) => l.app), ...leera])] })
    }
    if (GET && ruta === '/servicios/registro') return json(200, { registro: /^[a-z0-9][a-z0-9-]{0,60}$/.test(q.get('app') ?? '') ? p.registro(q.get('app')!) : [] })
    json(404, { error: tr('motor-barrido.pedido.no_existe') })
  } catch (e) {
    json(400, { error: e instanceof Error ? e.message : tr('motor-barrido.pedido.fallo') })
  }
}
