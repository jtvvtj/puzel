/** App de delivery de referencia. */
import { randomInt } from 'node:crypto'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { cada } from './base/cola.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, prohibido, validar } from './base/errores.ts'
import { usar } from './base/seguridad.ts'

migrar('delivery_1', `
  CREATE TABLE reparto (id INTEGER PRIMARY KEY CHECK (id = 1), datos TEXT NOT NULL);
  CREATE TABLE repartidoras (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, activa INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE pedidos (id INTEGER PRIMARY KEY AUTOINCREMENT, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, detalle TEXT NOT NULL, direccion TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL, envio INTEGER NOT NULL, codigo TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'buscando' CHECK (estado IN ('buscando','asignado','en_camino','entregado','cancelado')), repartidora_id INTEGER REFERENCES cuentas(id) ON DELETE SET NULL, ult_lat REAL, ult_lon REAL, ult_hora INTEGER, creado INTEGER NOT NULL);
  CREATE INDEX pedidos_cuenta ON pedidos (cuenta_id); CREATE INDEX pedidos_repartidora ON pedidos (repartidora_id, estado);
  CREATE TABLE ofertas (id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE, repartidora_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aceptada','rechazada','vencida')), vence INTEGER NOT NULL);
  CREATE UNIQUE INDEX ofertas_una ON ofertas (pedido_id) WHERE estado = 'pendiente'; CREATE INDEX ofertas_repartidora ON ofertas (repartidora_id, estado);
  CREATE TABLE posiciones (id TEXT PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE, lat REAL NOT NULL, lon REAL NOT NULL, hora INTEGER NOT NULL);
  CREATE INDEX posiciones_pedido ON posiciones (pedido_id, hora); CREATE INDEX posiciones_hora ON posiciones (hora);`)
interface Pedido { id: number; cuenta_id: number; detalle: string; direccion: string; lat: number; lon: number; envio: number; codigo: string; estado: string; repartidora_id: number | null; ult_lat: number | null; ult_lon: number | null; ult_hora: number | null }
interface Punto { lat: number; lon: number }
const OFERTA = 60_000
const MAX_KMH = 160
const Coord = { lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }
const Config = z.strictObject({ local: z.strictObject(Coord), zona: z.array(z.tuple([Coord.lat, Coord.lon])).min(3).max(500), base: z.int().min(0), porKm: z.int().min(0) })
const config = () => {
  const r = uno<{ datos: string }>('SELECT datos FROM reparto')
  if (!r) throw conflicto('sin_reparto', 'Todavía no hay reparto.')
  return Config.parse(JSON.parse(r.datos))
}
function km(a: Punto, b: Punto): number {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
  return 12_742 * Math.asin(Math.sqrt(h))
}
/** ¿El punto está dentro del polígono? Cuenta cuántos bordes cruza una línea hacia un lado. */
function dentro(p: Punto, zona: number[][]): boolean {
  let si = false
  for (let i = 0, j = zona.length - 1; i < zona.length; j = i++) {
    const [a, b] = [zona[i]!, zona[j]!]
    if (a[1]! > p.lon !== b[1]! > p.lon && p.lat < ((b[0]! - a[0]!) * (p.lon - a[1]!)) / (b[1]! - a[1]!) + a[0]!) si = !si
  }
  return si
}
function cotizar(p: Punto) {
  const c = config()
  if (!dentro(p, c.zona)) throw new ErrorApp(400, 'fuera_de_zona', 'Todavía no llegamos a esa dirección.')
  const d = km(c.local, p)
  return { km: Math.round(d * 10) / 10, envio: c.base + Math.ceil(d * c.porKm) }
}
/** Ofrece el pedido a la siguiente persona en turno que aún no lo ha visto; si ya lo vieron todas, empieza de nuevo. */
function ofrecer(pedidoId: number) {
  const libre = (vista: string) => uno<{ cuenta_id: number }>(`SELECT r.cuenta_id FROM repartidoras r WHERE r.activa = 1 AND NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.repartidora_id = r.cuenta_id AND p.estado IN ('asignado','en_camino')) AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.repartidora_id = r.cuenta_id AND o.estado = 'pendiente') ${vista} ORDER BY (SELECT max(id) FROM ofertas o WHERE o.repartidora_id = r.cuenta_id) LIMIT 1`, ...(vista ? [pedidoId] : []))
  const r = libre('AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.repartidora_id = r.cuenta_id AND o.pedido_id = ?)') ?? libre('')
  if (r) correr('INSERT INTO ofertas (pedido_id, repartidora_id, vence) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', pedidoId, r.cuenta_id, Date.now() + OFERTA)
}
/** Vence las ofertas sin respuesta y reparte lo que está esperando. */
const repartir = () => transaccion(() => {
  correr("UPDATE ofertas SET estado = 'vencida' WHERE estado = 'pendiente' AND vence < ?", Date.now())
  for (const p of todos<{ id: number }>("SELECT id FROM pedidos p WHERE estado = 'buscando' AND NOT EXISTS (SELECT 1 FROM ofertas o WHERE o.pedido_id = p.id AND o.estado = 'pendiente') ORDER BY id LIMIT 50")) ofrecer(p.id)
})
function repartidora(c: Context) {
  const p = exigirPersona(c)
  if (!uno('SELECT 1 FROM repartidoras WHERE cuenta_id = ?', p.id)) throw prohibido()
  return p
}
const pedido = (id: string | undefined): Pedido => {
  const p = uno<Pedido>('SELECT * FROM pedidos WHERE id = ?', id ?? '')
  if (!p) throw noExiste('El pedido')
  return p
}
function llega(p: Pedido): string | undefined {
  if (p.estado !== 'en_camino' || p.ult_lat === null) return undefined
  return new Date(p.ult_hora! + (3 + (km({ lat: p.ult_lat, lon: p.ult_lon! }, p) * 1.4 * 60) / 22) * 60_000).toISOString()
}

export function rutas(app: Hono) {
  cada(2, 'repartir', repartir)
  cada(3600, 'borrar_recorridos', () => void correr('DELETE FROM posiciones WHERE hora < ?', Date.now() - 90 * 86_400_000))
  app.put('/api/admin/reparto', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, Config)
    correr('INSERT INTO reparto VALUES (1, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos', JSON.stringify(d))
    anotar(c, 'cambiar_reparto', { base: d.base, porKm: d.porKm })
    return c.json(d)
  })
  app.post('/api/admin/personas/:id/rol', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ rol: z.enum(['repartidora']) }))
    if (!uno('SELECT 1 FROM cuentas WHERE id = ?', c.req.param('id'))) throw noExiste('La persona')
    correr('INSERT INTO repartidoras (cuenta_id) VALUES (?) ON CONFLICT DO NOTHING', c.req.param('id'))
    anotar(c, 'dar_rol', { id: c.req.param('id'), ...d })
    return c.json(d)
  })
  app.get('/api/mapa', (c) => c.json({ teselas: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', credito: '© Colaboradores de OpenStreetMap' }))
  app.post('/api/cotizar', async (c) => c.json(cotizar(await validar(c, z.strictObject(Coord)))))
  app.post('/api/pedidos', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ detalle: z.string().trim().min(1).max(500), direccion: z.string().trim().min(3).max(200), ...Coord }))
    const { envio } = cotizar(d)
    const codigo = String(randomInt(0, 10_000)).padStart(4, '0')
    const { id } = correr('INSERT INTO pedidos (cuenta_id, detalle, direccion, lat, lon, envio, codigo, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', p.id, d.detalle, d.direccion, d.lat, d.lon, envio, codigo, Date.now())
    repartir()
    return c.json({ id, estado: 'buscando', envio, codigo }, 201)
  })
  app.get('/api/pedidos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ pedidos: todos('SELECT id, estado, detalle, envio, creado FROM pedidos WHERE cuenta_id = ? ORDER BY id DESC LIMIT ? OFFSET ?', exigirPersona(c).id, limite, desde) })
  })
  app.get('/api/pedidos/:id', (c) => {
    const yo = exigirPersona(c)
    const p = pedido(c.req.param('id'))
    const mio = p.cuenta_id === yo.id
    if (!mio && p.repartidora_id !== yo.id) throw noExiste('El pedido')
    const r = p.repartidora_id ? uno<{ nombre: string }>('SELECT nombre FROM cuentas WHERE id = ?', p.repartidora_id) : undefined
    const viaja = p.estado === 'en_camino' && p.ult_lat !== null
    return c.json({ id: p.id, estado: p.estado, detalle: p.detalle, direccion: p.direccion, envio: p.envio, ...(mio ? { codigo: p.codigo } : {}), ...(r ? { repartidora: r } : {}), ...(viaja ? { posicion: { lat: p.ult_lat, lon: p.ult_lon, hora: new Date(p.ult_hora!).toISOString() }, llega: llega(p) } : {}) })
  })
  app.post('/api/pedidos/:id/cancelar', (c) => {
    const yo = exigirPersona(c)
    return transaccion(() => {
      if (!correr("UPDATE pedidos SET estado = 'cancelado' WHERE id = ? AND cuenta_id = ? AND estado IN ('buscando','asignado')", c.req.param('id'), yo.id).cambios) throw conflicto('no_cancelable', 'Ese pedido ya va en camino o no es tuyo.')
      correr("UPDATE ofertas SET estado = 'vencida' WHERE pedido_id = ? AND estado = 'pendiente'", c.req.param('id'))
      return c.json({ estado: 'cancelado' })
    })
  })
  app.post('/api/turno', async (c) => {
    const p = repartidora(c)
    const d = await validar(c, z.strictObject({ activo: z.boolean() }))
    correr('UPDATE repartidoras SET activa = ? WHERE cuenta_id = ?', d.activo ? 1 : 0, p.id)
    repartir()
    return c.json(d)
  })
  app.get('/api/ofertas', (c) => c.json({ ofertas: todos("SELECT o.pedido_id pedidoId, p.direccion, p.envio, o.vence FROM ofertas o JOIN pedidos p ON p.id = o.pedido_id WHERE o.repartidora_id = ? AND o.estado = 'pendiente' AND o.vence > ?", repartidora(c).id, Date.now()) }))
  app.post('/api/ofertas/:id/aceptar', (c) => {
    const yo = repartidora(c)
    const id = c.req.param('id')
    return transaccion(() => {
      if (!correr("UPDATE ofertas SET estado = 'aceptada' WHERE pedido_id = ? AND repartidora_id = ? AND estado = 'pendiente' AND vence > ?", id, yo.id, Date.now()).cambios) throw conflicto('oferta_cerrada', 'Esa oferta ya no está disponible.')
      if (!correr("UPDATE pedidos SET estado = 'asignado', repartidora_id = ? WHERE id = ? AND estado = 'buscando'", yo.id, id).cambios) throw conflicto('ya_tomado', 'Alguien más tomó ese pedido.')
      return c.json({ estado: 'asignado' })
    })
  })
  app.post('/api/ofertas/:id/rechazar', (c) => {
    if (!correr("UPDATE ofertas SET estado = 'rechazada' WHERE pedido_id = ? AND repartidora_id = ? AND estado = 'pendiente'", c.req.param('id'), repartidora(c).id).cambios) throw conflicto('oferta_cerrada', 'Esa oferta ya no está disponible.')
    repartir()
    return c.json({ estado: 'rechazada' })
  })
  app.post('/api/pedidos/:id/recoger', (c) => {
    if (!correr("UPDATE pedidos SET estado = 'en_camino' WHERE id = ? AND repartidora_id = ? AND estado = 'asignado'", c.req.param('id'), repartidora(c).id).cambios) throw conflicto('cambio_invalido', 'Ese pedido no está asignado a ti.')
    return c.json({ estado: 'en_camino' })
  })
  app.post('/api/pedidos/:id/entregar', async (c) => {
    const yo = repartidora(c)
    const d = await validar(c, z.strictObject({ codigo: z.string().regex(/^\d{4}$/) }))
    const p = pedido(c.req.param('id'))
    if (p.repartidora_id !== yo.id) throw noExiste('El pedido')
    usar(`entrega:${p.id}`, 5, 900)
    if (d.codigo !== p.codigo) throw new ErrorApp(400, 'codigo_incorrecto', 'El código no es correcto. Pídeselo a quien recibe.')
    if (!correr("UPDATE pedidos SET estado = 'entregado', ult_lat = NULL, ult_lon = NULL, ult_hora = NULL WHERE id = ? AND estado = 'en_camino'", p.id).cambios) throw conflicto('cambio_invalido', 'Ese pedido no va en camino.')
    return c.json({ estado: 'entregado' })
  })
  app.post('/api/posiciones', async (c) => {
    const yo = repartidora(c)
    const Pos = z.object({ id: z.uuid(), ...Coord, hora: z.iso.datetime(), precision: z.number().min(0).optional() })
    const d = await validar(c, z.strictObject({ posiciones: z.array(z.unknown()).max(500) }))
    // una lectura mala del GPS no bota las buenas que vienen con ella
    const buenas = d.posiciones.flatMap((x) => Pos.safeParse(x).data ?? []).map((x) => ({ ...x, t: Date.parse(x.hora) })).filter((x) => x.t < Date.now() + 120_000 && (x.precision ?? 0) < 200).sort((a, b) => a.t - b.t)
    const aceptadas = transaccion(() => {
      const p = uno<Pedido>("SELECT * FROM pedidos WHERE repartidora_id = ? AND estado = 'en_camino'", yo.id)
      if (!p) return 0
      let n = 0
      for (const x of buenas) {
        const cerca = uno<{ lat: number; lon: number; hora: number }>('SELECT lat, lon, hora FROM posiciones WHERE pedido_id = ? ORDER BY abs(hora - ?) LIMIT 1', p.id, x.t)
        if (cerca && km(cerca, x) > 0.3 && km(cerca, x) / (Math.max(Math.abs(x.t - cerca.hora), 1000) / 3_600_000) > MAX_KMH) continue
        n += correr('INSERT INTO posiciones VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', x.id, p.id, x.lat, x.lon, x.t).cambios
        correr('UPDATE pedidos SET ult_lat = ?, ult_lon = ?, ult_hora = ? WHERE id = ? AND (ult_hora IS NULL OR ult_hora < ?)', x.lat, x.lon, x.t, p.id, x.t)
      }
      return n
    })
    return c.json({ aceptadas })
  })
  app.get('/api/admin/pedidos/:id/recorrido', (c) => {
    exigirAdmin(c)
    pedido(c.req.param('id'))
    anotar(c, 'ver_recorrido', { id: c.req.param('id') })
    return c.json({ puntos: todos<{ lat: number; lon: number; hora: number }>('SELECT lat, lon, hora FROM posiciones WHERE pedido_id = ? ORDER BY hora LIMIT 5000', c.req.param('id')).map((x) => ({ ...x, hora: new Date(x.hora).toISOString() })) })
  })
}
