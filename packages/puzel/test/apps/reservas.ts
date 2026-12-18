/** App de reservas de referencia. */
import { randomBytes } from 'node:crypto'
import type { Hono } from 'hono'
import { z } from 'zod'
import { enviarCorreo } from './base/correo.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, validar } from './base/errores.ts'

migrar('reservas_1', `
  CREATE TABLE horario (id INTEGER PRIMARY KEY CHECK (id = 1), datos TEXT NOT NULL);
  CREATE TABLE servicios (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, minutos INTEGER NOT NULL, precio INTEGER NOT NULL, margen INTEGER NOT NULL);
  CREATE TABLE reservas (id INTEGER PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, servicio_id INTEGER NOT NULL REFERENCES servicios(id), inicio INTEGER NOT NULL, fin INTEGER NOT NULL, estado TEXT NOT NULL CHECK (estado IN ('apartada','confirmada','cancelada','atendida','no_vino')), vence INTEGER);
  CREATE INDEX reservas_cuenta ON reservas (cuenta_id); CREATE INDEX reservas_servicio ON reservas (servicio_id); CREATE INDEX reservas_inicio ON reservas (inicio);
  CREATE UNIQUE INDEX reservas_unica ON reservas (inicio) WHERE estado = 'confirmada';
  CREATE TABLE eventos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, cupos INTEGER NOT NULL, inicio INTEGER NOT NULL);
  CREATE TABLE entradas (codigo TEXT PRIMARY KEY, evento_id INTEGER NOT NULL REFERENCES eventos(id), cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, estado TEXT NOT NULL DEFAULT 'vigente' CHECK (estado IN ('vigente','usada','cancelada')));
  CREATE INDEX entradas_evento ON entradas (evento_id); CREATE INDEX entradas_cuenta ON entradas (cuenta_id);
  CREATE TABLE espera (id INTEGER PRIMARY KEY, evento_id INTEGER NOT NULL REFERENCES eventos(id), cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, ofrecido INTEGER, UNIQUE (evento_id, cuenta_id));
  CREATE INDEX espera_cuenta ON espera (cuenta_id);`)
interface Horario { zona: string; dias: Record<string, string[][]>; descansos: string[][]; anticipacionMinutos: number }
interface Servicio { id: number; minutos: number; margen: number }
const MIN = 60_000
/** Hora local de una zona → instante. */
function instante(fecha: string, hora: string, zona: string): number {
  const base = Date.parse(`${fecha}T${hora}:00Z`)
  const corr = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).map((x) => [x.type, x.value]))
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - t
  }
  return base - corr(base - corr(base))
}
const horario = (): Horario => JSON.parse(uno<{ datos: string }>('SELECT datos FROM horario')?.datos ?? '{"zona":"America/Santiago","dias":{},"descansos":[],"anticipacionMinutos":60}')
const servicio = (id: unknown): Servicio => {
  const s = uno<Servicio>('SELECT * FROM servicios WHERE id = ?', String(id))
  if (!s) throw noExiste('El servicio')
  return s
}
/** Horas que se pueden ofrecer según el horario (sin mirar las reservas). */
function posibles(s: Servicio, fecha: string): number[] {
  const h = horario()
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay()
  const desc = h.descansos.map(([x, y]) => [instante(fecha, x!, h.zona), instante(fecha, y!, h.zona)] as const)
  const out: number[] = []
  for (const [x, y] of h.dias[dia] ?? [])
    for (let t = instante(fecha, x!, h.zona); t + s.minutos * MIN <= instante(fecha, y!, h.zona); t += 30 * MIN)
      if (!desc.some(([i, f]) => t < f && t + s.minutos * MIN > i) && t >= Date.now() + h.anticipacionMinutos * MIN) out.push(t)
  return out
}
/** ¿Choca con otra reserva o con una hora apartada por otra persona? */
const choca = (s: Servicio, t: number, yo: number) => !!uno("SELECT 1 FROM reservas r JOIN servicios v ON v.id = r.servicio_id WHERE r.inicio < ? AND r.fin > ? AND (r.estado IN ('confirmada','atendida') OR (r.estado = 'apartada' AND r.vence > ? AND r.cuenta_id <> ?))", t + (s.minutos + s.margen) * MIN, t - s.margen * MIN, Date.now(), yo)
function tomar(cuenta: number, s: Servicio, inicio: string, estado: 'apartada' | 'confirmada') {
  const t = Date.parse(inicio)
  const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: horario().zona }).format(new Date(t))
  if (!posibles(s, fecha).includes(t)) throw new ErrorApp(400, 'hora_invalida', 'Esa hora no está disponible.')
  return transaccion(() => {
    if (choca(s, t, cuenta)) throw conflicto('hora_tomada', 'Alguien acaba de tomar esa hora. Elige otra.')
    correr("DELETE FROM reservas WHERE cuenta_id = ? AND estado = 'apartada'", cuenta)
    const vence = estado === 'apartada' ? Date.now() + 10 * MIN : null
    const { id } = correr('INSERT INTO reservas (cuenta_id, servicio_id, inicio, fin, estado, vence) VALUES (?, ?, ?, ?, ?, ?)', cuenta, s.id, t, t + s.minutos * MIN, estado, vence)
    return { id, estado, inicio: new Date(t).toISOString(), vence: vence && new Date(vence).toISOString() }
  })
}
const Tomar = z.strictObject({ servicioId: z.int(), inicio: z.iso.datetime({ offset: true }) })
const vigentes = (evento: number) => uno<{ n: number }>("SELECT count(*) n FROM entradas WHERE evento_id = ? AND estado <> 'cancelada'", evento)!.n
const ofrecidos = (evento: number, salvo: number) => uno<{ n: number }>('SELECT count(*) n FROM espera WHERE evento_id = ? AND ofrecido > ? AND cuenta_id <> ?', evento, Date.now(), salvo)!.n

export function rutas(app: Hono) {
  app.put('/api/admin/horario', async (c) => {
    exigirAdmin(c)
    const tramo = z.array(z.tuple([z.string().regex(/^\d\d:\d\d$/), z.string().regex(/^\d\d:\d\d$/)]))
    const d = await validar(c, z.strictObject({ zona: z.string().max(60), dias: z.record(z.string(), tramo), descansos: tramo, anticipacionMinutos: z.int().min(0) }))
    correr('INSERT INTO horario VALUES (1, ?) ON CONFLICT DO UPDATE SET datos = excluded.datos', JSON.stringify(d))
    return c.json(d)
  })
  app.post('/api/admin/servicios', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ nombre: z.string().min(1).max(100), minutos: z.int().min(5).max(600), precio: z.int().min(0), margen: z.int().min(0).max(120).default(0) }))
    return c.json({ id: correr('INSERT INTO servicios (nombre, minutos, precio, margen) VALUES (?, ?, ?, ?)', d.nombre, d.minutos, d.precio, d.margen).id }, 201)
  })
  app.get('/api/servicios', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ servicios: todos('SELECT * FROM servicios ORDER BY id LIMIT ? OFFSET ?', limite, desde) })
  })
  app.get('/api/servicios/:id/horas', (c) => {
    const s = servicio(c.req.param('id'))
    const fecha = c.req.query('fecha') ?? ''
    if (!/^\d{4}-\d\d-\d\d$/.test(fecha)) throw new ErrorApp(400, 'fecha_invalida', 'Elige una fecha.')
    return c.json({ horas: posibles(s, fecha).filter((t) => !choca(s, t, 0)).map((t) => new Date(t).toISOString()) })
  })
  app.post('/api/apartados', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, Tomar)
    return c.json(tomar(p.id, servicio(d.servicioId), d.inicio, 'apartada'), 201)
  })
  app.post('/api/reservas', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, Tomar)
    const r = tomar(p.id, servicio(d.servicioId), d.inicio, 'confirmada')
    enviarCorreo(p.email, 'Reserva lista', `Te esperamos: ${r.inicio}`, `reserva:${r.id}`)
    return c.json(r, 201)
  })
  app.get('/api/reservas', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ reservas: todos("SELECT id, servicio_id servicioId, inicio, estado FROM reservas WHERE cuenta_id = ? AND estado <> 'apartada' ORDER BY inicio DESC LIMIT ? OFFSET ?", exigirPersona(c).id, limite, desde) })
  })
  app.post('/api/reservas/:id/cancelar', (c) => {
    const p = exigirPersona(c)
    if (!uno('SELECT 1 FROM reservas WHERE id = ? AND cuenta_id = ?', c.req.param('id'), p.id)) throw noExiste('La reserva')
    if (!correr("UPDATE reservas SET estado = 'cancelada' WHERE id = ? AND estado = 'confirmada'", c.req.param('id')).cambios) throw conflicto('no_cancelable', 'Esta reserva ya no se puede cancelar.')
    enviarCorreo(p.email, 'Reserva cancelada', 'Cancelamos tu reserva.')
    return c.json({ estado: 'cancelada' })
  })
  app.post('/api/admin/reservas/:id/estado', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ estado: z.enum(['atendida', 'no_vino', 'cancelada']) }))
    if (!correr("UPDATE reservas SET estado = ? WHERE id = ? AND estado = 'confirmada'", d.estado, c.req.param('id')).cambios) throw conflicto('cambio_invalido', 'Solo cambian las reservas confirmadas.')
    anotar(c, 'estado_reserva', { id: c.req.param('id'), ...d })
    return c.json(d)
  })
  app.post('/api/admin/eventos', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ nombre: z.string().min(1).max(100), cupos: z.int().positive(), inicio: z.iso.datetime() }))
    return c.json({ id: correr('INSERT INTO eventos (nombre, cupos, inicio) VALUES (?, ?, ?)', d.nombre, d.cupos, Date.parse(d.inicio)).id }, 201)
  })
  const evento = (id: string) => {
    const e = uno<{ id: number; cupos: number; nombre: string }>('SELECT * FROM eventos WHERE id = ?', id)
    if (!e) throw noExiste('El evento')
    return e
  }
  app.post('/api/eventos/:id/entradas', (c) => {
    const p = exigirPersona(c)
    const e = evento(c.req.param('id'))
    return c.json(transaccion(() => {
      if (vigentes(e.id) + ofrecidos(e.id, p.id) >= e.cupos) throw conflicto('agotado', 'Se agotaron los cupos.')
      const codigo = randomBytes(12).toString('base64url')
      correr('INSERT INTO entradas (codigo, evento_id, cuenta_id) VALUES (?, ?, ?)', codigo, e.id, p.id)
      correr('DELETE FROM espera WHERE evento_id = ? AND cuenta_id = ?', e.id, p.id)
      return { codigo }
    }), 201)
  })
  app.post('/api/eventos/:id/espera', (c) => {
    const p = exigirPersona(c)
    correr('INSERT INTO espera (evento_id, cuenta_id) VALUES (?, ?) ON CONFLICT DO NOTHING', evento(c.req.param('id')).id, p.id)
    return c.json({ ok: true }, 201)
  })
  app.post('/api/entradas/:codigo/cancelar', (c) => {
    const p = exigirPersona(c)
    transaccion(() => {
      const e = uno<{ evento_id: number }>("UPDATE entradas SET estado = 'cancelada' WHERE codigo = ? AND cuenta_id = ? AND estado = 'vigente' RETURNING evento_id", c.req.param('codigo'), p.id)
      if (!e) throw conflicto('no_cancelable', 'Esa entrada no se puede cancelar.')
      const sig = uno<{ id: number; email: string }>('SELECT e.id, u.email FROM espera e JOIN cuentas u ON u.id = e.cuenta_id WHERE e.evento_id = ? AND e.ofrecido IS NULL ORDER BY e.id LIMIT 1', e.evento_id)
      if (!sig) return
      correr('UPDATE espera SET ofrecido = ? WHERE id = ?', Date.now() + 24 * 60 * MIN, sig.id)
      enviarCorreo(sig.email, 'Se liberó un cupo', 'Tienes 24 horas para tomarlo.')
    })
    return c.json({ ok: true })
  })
  app.post('/api/admin/entradas/:codigo/usar', (c) => {
    exigirAdmin(c)
    if (!correr("UPDATE entradas SET estado = 'usada' WHERE codigo = ? AND estado = 'vigente'", c.req.param('codigo')).cambios) throw conflicto('ya_usada', 'La entrada ya se usó o no es válida.')
    return c.json({ ok: true })
  })
}
