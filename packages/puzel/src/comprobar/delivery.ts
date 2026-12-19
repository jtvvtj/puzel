/** Comprobaciones de delivery con mapas: ofertas a repartidoras, posiciones del GPS, zona, costo y entrega. */
import { randomUUID } from 'node:crypto'
import { type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { codigoDe } from './codigo'
import { DIA, bien, hasta, ok, otraVez, ve } from './util'

/** Santiago centro. La zona tiene forma de L: la esquina de arriba a la derecha queda afuera. */
const LOCAL = { lat: -33.4489, lon: -70.6693 }
const ZONA = [[-33.5, -70.72], [-33.5, -70.6], [-33.45, -70.6], [-33.45, -70.65], [-33.4, -70.65], [-33.4, -70.72]]
const CERCA = { lat: -33.46, lon: -70.67 }
const LEJOS = { lat: -33.495, lon: -70.605 }
type Punto = { lat: number; lon: number }
type Pedido = { id: number; estado: string; envio: number; codigo: string }

async function local(x: Ctx, repartidoras = 1) {
  const a = await x.app()
  const admin = await a.admin()
  await ok('configurar el reparto', admin.put('/api/admin/reparto', { local: LOCAL, zona: ZONA, base: 1500, porKm: 400 }))
  const reparto: (Cliente & { email: string })[] = []
  for (let i = 0; i < repartidoras; i++) {
    const r = await a.cuenta(`reparte${i}`)
    const { id } = await ok('ver mi cuenta', r.get('/api/cuentas/yo'))
    await ok('dar el rol de repartidora', admin.post(`/api/admin/personas/${id}/rol`, { rol: 'repartidora' }))
    await ok('empezar el turno', r.post('/api/turno', { activo: true }))
    reparto.push(r)
  }
  const c = await a.cuenta('compra')
  const pedir = (q: Cliente = c, p: Punto = CERCA, mas = {}) => q.post('/api/pedidos', { detalle: 'Dos empanadas', direccion: 'Calle Uno 123', ...p, ...mas })
  return { a, admin, c, reparto, pedir }
}
const ofertas = async (r: Cliente) => (await ok('ver las ofertas', r.get('/api/ofertas'))).ofertas as { pedidoId: number }[]
/** La repartidora a la que le ofrecieron este pedido. */
const quien = (rs: Cliente[], id: number) => hasta(async () => {
  for (const r of rs) if ((await ofertas(r)).some((o) => o.pedidoId === id)) return r
  return null
})
async function enCamino(x: Ctx) {
  const t = await local(x)
  const p = (await ok('crear un pedido', t.pedir())) as Pedido
  const r = t.reparto[0]!
  previo(await quien([r], p.id), 'el pedido nunca se ofrece a la única repartidora en turno (GET /api/ofertas)')
  await ok('aceptar la oferta', r.post(`/api/ofertas/${p.id}/aceptar`))
  await ok('recoger el pedido', r.post(`/api/pedidos/${p.id}/recoger`))
  return { ...t, r, p }
}
const punto = (p: Punto, hace = 0, id: string = randomUUID()) => ({ id, ...p, hora: new Date(Date.now() - hace * 1000).toISOString(), precision: 10 })
const mandar = (r: Cliente, ...posiciones: ReturnType<typeof punto>[]) => r.post('/api/posiciones', { posiciones })
const ver = async (c: Cliente, id: number) => (await ok('ver el pedido', c.get(`/api/pedidos/${id}`))) as Pedido & { posicion?: Punto & { hora: string }; llega?: string }
const recorrido = async (c: Cliente, id: number) => (await ok('ver el recorrido', c.get(`/api/admin/pedidos/${id}/recorrido`))).puntos as (Punto & { hora: string })[]
const igual = (a: Punto | undefined, b: Punto) => !!a && Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lon - b.lon) < 1e-4

export const DELIVERY: Record<number, Sonda> = {
  219: async (x) => {
    const { reparto, pedir } = await local(x, 3)
    const p = (await ok('crear un pedido', pedir())) as Pedido
    previo(await quien(reparto, p.id), 'el pedido nunca se ofrece a nadie')
    const rs = await Promise.all([...reparto, ...reparto, ...reparto].map((r) => r.post(`/api/ofertas/${p.id}/aceptar`)))
    const n = new Set(rs.flatMap((r, i) => (bien(r) ? [i % 3] : []))).size
    previo(n > 0, `nadie puede aceptar el pedido: ${ve(rs[0]!)}`)
    exige(n === 1, `${n} repartidoras se quedaron con el mismo pedido`)
  },
  220: async (x) => {
    const { a, reparto, pedir } = await local(x, 2)
    const p = (await ok('crear un pedido', pedir())) as Pedido
    const primera = await quien(reparto, p.id)
    previo(primera, 'el pedido nunca se ofrece a nadie')
    await a.reiniciar({ adelanto: 600 })
    const [uno, dos] = reparto.map((r) => otraVez(a, r))
    const otra = primera === reparto[0] ? dos! : uno!
    exige(await hasta(async () => (await ofertas(otra)).some((o) => o.pedidoId === p.id), 8000), 'la repartidora no respondió y, 10 minutos después, el pedido no se le ofreció a nadie más')
    exige(bien(await otra.post(`/api/ofertas/${p.id}/aceptar`)), 'la segunda repartidora no puede aceptar el pedido')
  },
  221: async (x) => {
    const { c, r, p, pedir } = await enCamino(x)
    for (const mala of [{ lat: 95, lon: -70 }, { lat: -33, lon: 500 }, { lat: 'x', lon: null }, { lat: -33.46 }]) {
      const q = await pedir(c, mala as Punto)
      exige(q.s >= 400 && q.s < 500, `acepta una dirección en ${JSON.stringify(mala)}: responde ${q.s}`)
    }
    const m = await mandar(r, punto({ lat: 95, lon: 500 }))
    exige(m.s < 500, `una posición imposible del GPS deja un error interno (${m.s})`)
    exige(!igual((await ver(c, p.id)).posicion, { lat: 95, lon: 500 }), 'muestra en el mapa una posición que no existe (latitud 95)')
  },
  222: async (x) => {
    const { c, r, p } = await enCamino(x)
    await ok('mandar la posición', mandar(r, punto(LOCAL, 20)))
    previo(igual((await ver(c, p.id)).posicion, LOCAL), 'la posición de la repartidora no aparece en el pedido')
    // Concepción, a 430 km, diez segundos después
    await mandar(r, punto({ lat: -36.82, lon: -73.05 }, 10))
    exige(igual((await ver(c, p.id)).posicion, LOCAL), 'el mapa salta 430 km en 10 segundos: el GPS falla seguido y hay que descartar esos puntos')
    await mandar(r, punto(CERCA, 0))
    exige(!igual((await ver(c, p.id)).posicion, { lat: -36.82, lon: -73.05 }), 'después de un salto del GPS el mapa queda pegado en el punto malo')
  },
  223: async (x) => {
    const { c, r, p } = await enCamino(x)
    const antes = { lat: -33.45, lon: -70.6695 }
    const ahora = { lat: -33.452, lon: -70.6697 }
    await ok('mandar la posición', mandar(r, punto(ahora, 1)))
    await mandar(r, punto(antes, 60))
    exige(igual((await ver(c, p.id)).posicion, ahora), 'una posición atrasada (de hace un minuto) hace retroceder a la repartidora en el mapa')
  },
  224: async (x) => {
    const { admin, r, p } = await enCamino(x)
    const guardadas = [50, 40, 30, 20, 10].map((s, i) => punto({ lat: -33.449 - i * 0.0005, lon: -70.6693 }, s))
    await ok('mandar 5 posiciones juntas', mandar(r, ...guardadas))
    await ok('mandar otra vez las mismas', mandar(r, ...guardadas))
    const t = await recorrido(admin, p.id)
    exige(t.length >= 5, `se mandaron 5 posiciones guardadas sin señal y el recorrido tiene ${t.length}`)
    exige(t.length === 5, `las mismas 5 posiciones mandadas dos veces (mala señal) quedaron como ${t.length}`)
    exige(t.every((q, i) => i === 0 || q.hora >= t[i - 1]!.hora), 'el recorrido queda en desorden')
  },
  225: async (x) => {
    const { a, c, r, p } = await enCamino(x)
    await ok('mandar la posición', mandar(r, punto(LOCAL)))
    previo((await ver(c, p.id)).posicion, 'quien compró no ve dónde viene su pedido')
    const otra = await a.cuenta('curiosa')
    for (const q of [otra, a.cliente()]) exige(!bien(await q.get(`/api/pedidos/${p.id}`)), 'otra persona puede ver dónde va la repartidora y la dirección de entrega')
    exige(!bien(await otra.get(`/api/admin/pedidos/${p.id}/recorrido`)), 'cualquiera puede ver el recorrido de la repartidora')
    const texto = (await c.get(`/api/pedidos/${p.id}`)).t
    exige(!texto.includes(r.email), 'a quien compra se le muestra el correo de la repartidora')
    await ok('entregar', r.post(`/api/pedidos/${p.id}/entregar`, { codigo: p.codigo }))
    await mandar(r, punto({ lat: -33.4495, lon: -70.67 }))
    exige(!(await ver(c, p.id)).posicion, 'después de entregar, se sigue viendo dónde está la repartidora')
  },
  226: async (x) => {
    const { c, pedir } = await local(x)
    previo(bien(await pedir()), 'un pedido dentro de la zona falla')
    // dentro del rectángulo, pero fuera de la zona
    for (const [p, que] of [[{ lat: -33.42, lon: -70.61 }, 'fuera de la zona de reparto (la zona tiene forma de L)'], [{ lat: -36.82, lon: -73.05 }, 'a 430 km']] as const) {
      exige(!bien(await c.post('/api/cotizar', p)), `cotiza el envío a una dirección ${que}`)
      exige(!bien(await pedir(c, p)), `acepta un pedido ${que}`)
    }
  },
  227: async (x) => {
    const { c, pedir } = await local(x)
    const cerca = (await ok('cotizar', c.post('/api/cotizar', CERCA))).envio as number
    const lejos = (await ok('cotizar más lejos', c.post('/api/cotizar', LEJOS))).envio as number
    exige(Number.isInteger(cerca) && cerca > 1500 && cerca < 4000, `a 1,2 km, con base 1.500 y 400 por km, cobra ${cerca}`)
    exige(lejos > cerca, `más lejos cuesta ${lejos} y más cerca ${cerca}: el envío no sale de la distancia`)
    const r = await pedir(c, LEJOS, { envio: 1, km: 0.1 })
    if (bien(r)) exige(r.j.envio === lejos, `el navegador mandó envío 1 y el pedido quedó con ${r.j.envio} (cotizado ${lejos})`)
    const n = await ok('crear un pedido', pedir(c, LEJOS))
    exige(n.envio === lejos, `cotiza ${lejos} y cobra ${n.envio}`)
  },
  228: async (x) => {
    const { c, r, p } = await enCamino(x)
    previo(/^\d{4,8}$/.test(String(p.codigo)), 'el pedido no entrega un código para recibirlo')
    const malo = (i: number) => String((Number(p.codigo) + 1 + i) % 10 ** String(p.codigo).length).padStart(String(p.codigo).length, '0')
    exige(!bien(await r.post(`/api/pedidos/${p.id}/entregar`, { codigo: malo(0) })), 'se puede marcar como entregado con un código equivocado')
    exige(!bien(await r.post(`/api/pedidos/${p.id}/entregar`, {})), 'se puede marcar como entregado sin código')
    exige(!(await r.get(`/api/pedidos/${p.id}`)).t.includes(`"${p.codigo}"`), 'la repartidora puede ver el código que debe darle quien recibe')
    let freno = false
    for (let i = 1; i <= 40 && !freno; i++) freno = (await r.post(`/api/pedidos/${p.id}/entregar`, { codigo: malo(i) })).s === 429
    exige(freno, 'se puede adivinar el código probando: 40 intentos y ninguno se frena')
    exige((await ver(c, p.id)).estado !== 'entregado', 'el pedido quedó entregado sin el código')
  },
  229: async (x) => {
    const { a, admin, r, p } = await enCamino(x)
    await ok('mandar la posición', mandar(r, punto(LOCAL)))
    previo((await recorrido(admin, p.id)).length, 'el recorrido queda vacío')
    await a.reiniciar({ adelanto: 120 * DIA })
    const ad = await a.admin()
    exige(await hasta(async () => (await recorrido(ad, p.id)).length === 0, 8000), 'a los 4 meses todavía guarda por dónde anduvo cada repartidora')
  },
  230: async (x) => {
    const { c, r, p } = await enCamino(x)
    await ok('mandar la posición', mandar(r, punto(LEJOS, 600)))
    const t1 = Date.parse((await ver(c, p.id)).llega ?? '')
    exige(t1 > Date.now() && t1 < Date.now() + 3 * 3_600_000, 'quien espera no ve a qué hora llega su pedido (llega)')
    await mandar(r, punto({ lat: -33.477, lon: -70.638 }, 1))
    await esperar(100)
    const t2 = Date.parse((await ver(c, p.id)).llega ?? '')
    exige(t2 < t1, 'la repartidora avanzó la mitad del camino y la hora de llegada no cambió')
  },
  231: async ({ dir }) => {
    const todo = codigoDe(dir).filter((f) => /\.(tsx?|jsx?|html)$/.test(f.archivo)).map((f) => f.texto).join('\n')
    previo(/tile\.openstreetmap|openstreetmap|maplibre|mapbox|leaflet|google\.maps|maps\.googleapis/i.test(todo), 'no encontré ningún mapa en las páginas')
    exige(/(©|&copy;|\\u00a9|colaboradores de|contributors)[^\n]{0,80}OpenStreetMap|OpenStreetMap[^\n]{0,60}(contributors|colaboradores|©)/i.test(todo) || !/openstreetmap/i.test(todo), 'el mapa usa OpenStreetMap y no muestra su crédito («© Colaboradores de OpenStreetMap»): lo exige su licencia')
  },
}
