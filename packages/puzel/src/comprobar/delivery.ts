/** Comprobaciones de delivery con mapas: ofertas a repartidoras, posiciones del GPS, zona, costo y entrega. */
import { randomUUID } from 'node:crypto'
import { t } from '../idioma'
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
  await ok(t('comprobar-contenido.ok.configurar_reparto'), admin.put('/api/admin/reparto', { local: LOCAL, zona: ZONA, base: 1500, porKm: 400 }))
  const reparto: (Cliente & { email: string })[] = []
  for (let i = 0; i < repartidoras; i++) {
    const r = await a.cuenta(`reparte${i}`)
    const { id } = await ok(t('comprobar-contenido.ok.ver_mi_cuenta'), r.get('/api/cuentas/yo'))
    await ok(t('comprobar-contenido.ok.dar_rol_repartidora'), admin.post(`/api/admin/personas/${id}/rol`, { rol: 'repartidora' }))
    await ok(t('comprobar-contenido.ok.empezar_turno'), r.post('/api/turno', { activo: true }))
    reparto.push(r)
  }
  const c = await a.cuenta('compra')
  const pedir = (q: Cliente = c, p: Punto = CERCA, mas = {}) => q.post('/api/pedidos', { detalle: 'Dos empanadas', direccion: 'Calle Uno 123', ...p, ...mas })
  return { a, admin, c, reparto, pedir }
}
const ofertas = async (r: Cliente) => (await ok(t('comprobar-contenido.ok.ver_ofertas'), r.get('/api/ofertas'))).ofertas as { pedidoId: number }[]
/** La repartidora a la que le ofrecieron este pedido. */
const quien = (rs: Cliente[], id: number) => hasta(async () => {
  for (const r of rs) if ((await ofertas(r)).some((o) => o.pedidoId === id)) return r
  return null
})
async function enCamino(x: Ctx) {
  const base = await local(x)
  const p = (await ok(t('comprobar-contenido.ok.crear_pedido'), base.pedir())) as Pedido
  const r = base.reparto[0]!
  previo(await quien([r], p.id), t('comprobar-contenido.delivery.unica_repartidora'))
  await ok(t('comprobar-contenido.ok.aceptar_oferta'), r.post(`/api/ofertas/${p.id}/aceptar`))
  await ok(t('comprobar-contenido.ok.recoger_pedido'), r.post(`/api/pedidos/${p.id}/recoger`))
  return { ...base, r, p }
}
const punto = (p: Punto, hace = 0, id: string = randomUUID()) => ({ id, ...p, hora: new Date(Date.now() - hace * 1000).toISOString(), precision: 10 })
const mandar = (r: Cliente, ...posiciones: ReturnType<typeof punto>[]) => r.post('/api/posiciones', { posiciones })
const ver = async (c: Cliente, id: number) => (await ok(t('comprobar-contenido.ok.ver_pedido'), c.get(`/api/pedidos/${id}`))) as Pedido & { posicion?: Punto & { hora: string }; llega?: string }
const recorrido = async (c: Cliente, id: number) => (await ok(t('comprobar-contenido.ok.ver_recorrido'), c.get(`/api/admin/pedidos/${id}/recorrido`))).puntos as (Punto & { hora: string })[]
const igual = (a: Punto | undefined, b: Punto) => !!a && Math.abs(a.lat - b.lat) < 1e-4 && Math.abs(a.lon - b.lon) < 1e-4

export const DELIVERY: Record<number, Sonda> = {
  219: async (x) => {
    const { reparto, pedir } = await local(x, 3)
    const p = (await ok(t('comprobar-contenido.ok.crear_pedido'), pedir())) as Pedido
    previo(await quien(reparto, p.id), t('comprobar-contenido.delivery.nunca_ofrece'))
    const rs = await Promise.all([...reparto, ...reparto, ...reparto].map((r) => r.post(`/api/ofertas/${p.id}/aceptar`)))
    const n = new Set(rs.flatMap((r, i) => (bien(r) ? [i % 3] : []))).size
    previo(n > 0, t('comprobar-contenido.delivery.nadie_acepta', { respuesta: ve(rs[0]!) }))
    exige(n === 1, t('comprobar-contenido.delivery.muchas_aceptan', { n }))
  },
  220: async (x) => {
    const { a, reparto, pedir } = await local(x, 2)
    const p = (await ok(t('comprobar-contenido.ok.crear_pedido'), pedir())) as Pedido
    const primera = await quien(reparto, p.id)
    previo(primera, t('comprobar-contenido.delivery.nunca_ofrece'))
    await a.reiniciar({ adelanto: 600 })
    const [uno, dos] = reparto.map((r) => otraVez(a, r))
    const otra = primera === reparto[0] ? dos! : uno!
    exige(await hasta(async () => (await ofertas(otra)).some((o) => o.pedidoId === p.id), 8000), t('comprobar-contenido.delivery.no_respondio'))
    exige(bien(await otra.post(`/api/ofertas/${p.id}/aceptar`)), t('comprobar-contenido.delivery.segunda_no_acepta'))
  },
  221: async (x) => {
    const { c, r, p, pedir } = await enCamino(x)
    for (const mala of [{ lat: 95, lon: -70 }, { lat: -33, lon: 500 }, { lat: 'x', lon: null }, { lat: -33.46 }]) {
      const q = await pedir(c, mala as Punto)
      exige(q.s >= 400 && q.s < 500, t('comprobar-contenido.delivery.direccion_invalida', { direccion: JSON.stringify(mala), status: q.s }))
    }
    const m = await mandar(r, punto({ lat: 95, lon: 500 }))
    exige(m.s < 500, t('comprobar-contenido.delivery.gps_error_interno', { status: m.s }))
    exige(!igual((await ver(c, p.id)).posicion, { lat: 95, lon: 500 }), t('comprobar-contenido.delivery.gps_latitud_95'))
  },
  222: async (x) => {
    const { c, r, p } = await enCamino(x)
    await ok(t('comprobar-contenido.ok.mandar_posicion'), mandar(r, punto(LOCAL, 20)))
    previo(igual((await ver(c, p.id)).posicion, LOCAL), t('comprobar-contenido.delivery.posicion_no_aparece'))
    // Concepción, a 430 km, diez segundos después
    await mandar(r, punto({ lat: -36.82, lon: -73.05 }, 10))
    exige(igual((await ver(c, p.id)).posicion, LOCAL), t('comprobar-contenido.delivery.salta_430'))
    await mandar(r, punto(CERCA, 0))
    exige(!igual((await ver(c, p.id)).posicion, { lat: -36.82, lon: -73.05 }), t('comprobar-contenido.delivery.pegado_malo'))
  },
  223: async (x) => {
    const { c, r, p } = await enCamino(x)
    const antes = { lat: -33.45, lon: -70.6695 }
    const ahora = { lat: -33.452, lon: -70.6697 }
    await ok(t('comprobar-contenido.ok.mandar_posicion'), mandar(r, punto(ahora, 1)))
    await mandar(r, punto(antes, 60))
    exige(igual((await ver(c, p.id)).posicion, ahora), t('comprobar-contenido.delivery.posicion_atrasada'))
  },
  224: async (x) => {
    const { admin, r, p } = await enCamino(x)
    const guardadas = [50, 40, 30, 20, 10].map((s, i) => punto({ lat: -33.449 - i * 0.0005, lon: -70.6693 }, s))
    await ok(t('comprobar-contenido.ok.mandar_5_posiciones'), mandar(r, ...guardadas))
    await ok(t('comprobar-contenido.ok.mandar_mismas'), mandar(r, ...guardadas))
    const puntos = await recorrido(admin, p.id)
    exige(puntos.length >= 5, t('comprobar-contenido.delivery.recorrido_corto', { n: puntos.length }))
    exige(puntos.length === 5, t('comprobar-contenido.delivery.recorrido_duplicado', { n: puntos.length }))
    exige(puntos.every((q, i) => i === 0 || q.hora >= puntos[i - 1]!.hora), t('comprobar-contenido.delivery.recorrido_desorden'))
  },
  225: async (x) => {
    const { a, c, r, p } = await enCamino(x)
    await ok(t('comprobar-contenido.ok.mandar_posicion'), mandar(r, punto(LOCAL)))
    previo((await ver(c, p.id)).posicion, t('comprobar-contenido.delivery.comprador_no_ve'))
    const otra = await a.cuenta('curiosa')
    for (const q of [otra, a.cliente()]) exige(!bien(await q.get(`/api/pedidos/${p.id}`)), t('comprobar-contenido.delivery.otro_ve'))
    exige(!bien(await otra.get(`/api/admin/pedidos/${p.id}/recorrido`)), t('comprobar-contenido.delivery.cualquiera_recorrido'))
    const texto = (await c.get(`/api/pedidos/${p.id}`)).t
    exige(!texto.includes(r.email), t('comprobar-contenido.delivery.muestra_correo'))
    await ok(t('comprobar-contenido.ok.entregar'), r.post(`/api/pedidos/${p.id}/entregar`, { codigo: p.codigo }))
    await mandar(r, punto({ lat: -33.4495, lon: -70.67 }))
    exige(!(await ver(c, p.id)).posicion, t('comprobar-contenido.delivery.sigue_viendo_posicion'))
  },
  226: async (x) => {
    const { c, pedir } = await local(x)
    previo(bien(await pedir()), t('comprobar-contenido.delivery.pedido_zona_falla'))
    // dentro del rectángulo, pero fuera de la zona
    for (const [p, que] of [[{ lat: -33.42, lon: -70.61 }, t('comprobar-contenido.delivery.fuera_zona')], [{ lat: -36.82, lon: -73.05 }, t('comprobar-contenido.delivery.a_430_km')]] as const) {
      exige(!bien(await c.post('/api/cotizar', p)), t('comprobar-contenido.delivery.cotiza_fuera', { que }))
      exige(!bien(await pedir(c, p)), t('comprobar-contenido.delivery.acepta_fuera', { que }))
    }
  },
  227: async (x) => {
    const { c, pedir } = await local(x)
    const cerca = (await ok(t('comprobar-contenido.ok.cotizar'), c.post('/api/cotizar', CERCA))).envio as number
    const lejos = (await ok(t('comprobar-contenido.ok.cotizar_mas_lejos'), c.post('/api/cotizar', LEJOS))).envio as number
    exige(Number.isInteger(cerca) && cerca > 1500 && cerca < 4000, t('comprobar-contenido.delivery.cobra_cerca', { monto: cerca }))
    exige(lejos > cerca, t('comprobar-contenido.delivery.no_sale_distancia', { lejos, cerca }))
    const r = await pedir(c, LEJOS, { envio: 1, km: 0.1 })
    if (bien(r)) exige(r.j.envio === lejos, t('comprobar-contenido.delivery.envio_manipulado', { envio: r.j.envio, cotizado: lejos }))
    const n = await ok(t('comprobar-contenido.ok.crear_pedido'), pedir(c, LEJOS))
    exige(n.envio === lejos, t('comprobar-contenido.delivery.cotiza_cobra', { cotizado: lejos, cobrado: n.envio }))
  },
  228: async (x) => {
    const { c, r, p } = await enCamino(x)
    previo(/^\d{4,8}$/.test(String(p.codigo)), t('comprobar-contenido.delivery.sin_codigo'))
    const malo = (i: number) => String((Number(p.codigo) + 1 + i) % 10 ** String(p.codigo).length).padStart(String(p.codigo).length, '0')
    exige(!bien(await r.post(`/api/pedidos/${p.id}/entregar`, { codigo: malo(0) })), t('comprobar-contenido.delivery.codigo_equivocado'))
    exige(!bien(await r.post(`/api/pedidos/${p.id}/entregar`, {})), t('comprobar-contenido.delivery.sin_codigo_entregar'))
    exige(!(await r.get(`/api/pedidos/${p.id}`)).t.includes(`"${p.codigo}"`), t('comprobar-contenido.delivery.repartidora_ve_codigo'))
    let freno = false
    for (let i = 1; i <= 40 && !freno; i++) freno = (await r.post(`/api/pedidos/${p.id}/entregar`, { codigo: malo(i) })).s === 429
    exige(freno, t('comprobar-contenido.delivery.adivinar_codigo'))
    exige((await ver(c, p.id)).estado !== 'entregado', t('comprobar-contenido.delivery.entregado_sin_codigo'))
  },
  229: async (x) => {
    const { a, admin, r, p } = await enCamino(x)
    await ok(t('comprobar-contenido.ok.mandar_posicion'), mandar(r, punto(LOCAL)))
    previo((await recorrido(admin, p.id)).length, t('comprobar-contenido.delivery.recorrido_vacio'))
    await a.reiniciar({ adelanto: 120 * DIA })
    const ad = await a.admin()
    exige(await hasta(async () => (await recorrido(ad, p.id)).length === 0, 8000), t('comprobar-contenido.delivery.guarda_4_meses'))
  },
  230: async (x) => {
    const { c, r, p } = await enCamino(x)
    await ok(t('comprobar-contenido.ok.mandar_posicion'), mandar(r, punto(LEJOS, 600)))
    const t1 = Date.parse((await ver(c, p.id)).llega ?? '')
    exige(t1 > Date.now() && t1 < Date.now() + 3 * 3_600_000, t('comprobar-contenido.delivery.sin_llega'))
    await mandar(r, punto({ lat: -33.477, lon: -70.638 }, 1))
    await esperar(100)
    const t2 = Date.parse((await ver(c, p.id)).llega ?? '')
    exige(t2 < t1, t('comprobar-contenido.delivery.hora_no_cambia'))
  },
  231: async ({ dir }) => {
    const todo = codigoDe(dir).filter((f) => /\.(tsx?|jsx?|html)$/.test(f.archivo)).map((f) => f.texto).join('\n')
    previo(/tile\.openstreetmap|openstreetmap|maplibre|mapbox|leaflet|google\.maps|maps\.googleapis/i.test(todo), t('comprobar-contenido.delivery.sin_mapa'))
    exige(/(©|&copy;|\\u00a9|colaboradores de|contributors)[^\n]{0,80}OpenStreetMap|OpenStreetMap[^\n]{0,60}(contributors|colaboradores|©)/i.test(todo) || !/openstreetmap/i.test(todo), t('comprobar-contenido.delivery.sin_credito'))
  },
}
