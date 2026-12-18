/** Servicio por suscripción de referencia: empresas, equipo, planes, llaves y consumo. */
import { createHash, randomBytes } from 'node:crypto'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { alTrabajar, cada, encolar } from './base/cola.ts'
import { config } from './base/config.ts'
import { enviarCorreo } from './base/correo.ts'
import { exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, prohibido, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'
import { alLlegarAviso, recibirAviso } from './base/idempotencia.ts'
import { ip, usar } from './base/seguridad.ts'

const DIA = 86_400_000
const PLANES: Record<string, { precio: number; proyectos: number; consumo: number; sms: number }> = { gratis: { precio: 0, proyectos: 3, consumo: 1000, sms: 20 }, pro: { precio: 10_000, proyectos: 100, consumo: 50_000, sms: 200 }, empresa: { precio: 30_000, proyectos: 10_000, consumo: 1_000_000, sms: 2000 } }
const RANGO: Record<string, number> = { miembro: 1, admin: 2, dueno: 3 }
migrar('sus_1', `
  CREATE TABLE empresas (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'gratis', estado TEXT NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa','por_terminar','en_mora')), hasta INTEGER, desde INTEGER, mora INTEGER, avisado TEXT);
  CREATE TABLE miembros (empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, rol TEXT NOT NULL CHECK (rol IN ('miembro','admin','dueno')), PRIMARY KEY (empresa_id, cuenta_id));
  CREATE INDEX miembros_cuenta ON miembros (cuenta_id);
  CREATE TABLE invitaciones (token TEXT PRIMARY KEY, empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, email TEXT NOT NULL COLLATE NOCASE, rol TEXT NOT NULL, vence INTEGER NOT NULL);
  CREATE INDEX invitaciones_empresa ON invitaciones (empresa_id);
  CREATE TABLE proyectos (id INTEGER PRIMARY KEY, empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, nombre TEXT NOT NULL);
  CREATE INDEX proyectos_empresa ON proyectos (empresa_id);
  CREATE TABLE cobros (id INTEGER PRIMARY KEY, empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, plan TEXT NOT NULL, monto INTEGER NOT NULL, tipo TEXT NOT NULL, periodo TEXT NOT NULL UNIQUE, cobro_id TEXT UNIQUE, url TEXT, estado TEXT NOT NULL DEFAULT 'pendiente');
  CREATE INDEX cobros_empresa ON cobros (empresa_id);
  CREATE TABLE llaves_api (id INTEGER PRIMARY KEY, empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, nombre TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, termina TEXT NOT NULL, anulada INTEGER);
  CREATE INDEX llaves_api_empresa ON llaves_api (empresa_id);
  CREATE TABLE consumos (empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, id TEXT NOT NULL, cantidad INTEGER NOT NULL CHECK (cantidad > 0), mes TEXT NOT NULL, PRIMARY KEY (empresa_id, id));
  CREATE TABLE envios_sms (id INTEGER PRIMARY KEY, empresa_id INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, dia TEXT NOT NULL);
  CREATE INDEX envios_sms_dia ON envios_sms (empresa_id, dia);
  CREATE TABLE visitas (id INTEGER PRIMARY KEY, ruta TEXT NOT NULL, hora INTEGER NOT NULL);`)
const sha = (t: string) => createHash('sha256').update(t).digest('hex')
interface Empresa { id: number; nombre: string; plan: string; estado: string; hasta: number | null; desde: number | null; avisado: string | null }
/** La empresa, solo si quien pide es de su equipo y tiene al menos ese rol. */
function empresa(c: Context, minimo = 'miembro') {
  const p = exigirPersona(c)
  const e = uno<Empresa & { rol: string }>('SELECT e.*, m.rol FROM empresas e JOIN miembros m ON m.empresa_id = e.id WHERE e.id = ? AND m.cuenta_id = ?', c.req.param('id') ?? '', p.id)
  if (!e) throw noExiste('La empresa')
  if (RANGO[e.rol]! < RANGO[minimo]!) throw prohibido()
  return { p, e }
}
const duenos = (id: number) => todos<{ email: string }>("SELECT u.email FROM miembros m JOIN cuentas u ON u.id = m.cuenta_id WHERE m.empresa_id = ? AND m.rol = 'dueno'", id)
/** Un cobro por período: la clave única impide cobrar dos veces lo mismo, también con varias copias de la app. */
function cobrar(e: Empresa, plan: string, monto: number, tipo: string, periodo: string): number | null {
  const r = correr('INSERT INTO cobros (empresa_id, plan, monto, tipo, periodo) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', e.id, plan, monto, tipo, `${e.id}:${periodo}`)
  if (!r.cambios) return null
  encolar('cobrar', { id: r.id }, { clave: `cobrar:${r.id}` })
  return r.id
}
alTrabajar('cobrar', async ({ id }: { id: number }) => {
  const k = uno<{ monto: number }>('SELECT monto FROM cobros WHERE id = ?', id)
  if (!k) return
  const r = await llamar(`${process.env.PAGO_URL}/cobros`, z.object({ id: z.string(), url: z.string() }), { cuerpo: { pedidoId: `plan-${id}`, monto: k.monto, moneda: 'CLP' }, llave: `plan-${id}` })
  correr('UPDATE cobros SET cobro_id = ?, url = ? WHERE id = ?', r.id, r.url, id)
})
alLlegarAviso((a: { tipo: string; cobroId: string; monto: number }) => transaccion(() => {
  const k = uno<{ id: number; empresa_id: number; plan: string; tipo: string; monto: number }>("SELECT * FROM cobros WHERE cobro_id = ?", a.cobroId)
  if (!k) throw new Error('cobro desconocido')
  if (a.tipo === 'pago.aprobado' && a.monto === k.monto) {
    if (!correr("UPDATE cobros SET estado = 'pagado' WHERE id = ? AND estado <> 'pagado'", k.id).cambios) return
    const ahora = Date.now()
    if (k.tipo === 'cambio') correr("UPDATE empresas SET plan = ? WHERE id = ?", k.plan, k.empresa_id)
    else correr("UPDATE empresas SET plan = ?, estado = 'activa', mora = NULL, desde = ?, hasta = ? WHERE id = ?", k.plan, ahora, ahora + 30 * DIA, k.empresa_id)
  } else if (a.tipo === 'pago.rechazado') {
    correr("UPDATE cobros SET estado = 'rechazado' WHERE id = ?", k.id)
    if (k.tipo === 'renovacion') correr("UPDATE empresas SET estado = 'en_mora', mora = coalesce(mora, ?) WHERE id = ?", Date.now(), k.empresa_id)
    for (const d of duenos(k.empresa_id)) enviarCorreo(d.email, 'No pudimos cobrar tu plan', 'Revisa tu medio de pago. Tienes 14 días antes de volver al plan gratis.', `rechazo:${k.id}:${d.email}`)
  }
}))
const renovar = () => {
  const ahora = Date.now()
  for (const e of todos<Empresa>("SELECT * FROM empresas WHERE plan <> 'gratis' AND hasta < ?", ahora)) transaccion(() => {
    if (e.estado === 'activa') cobrar(e, e.plan, PLANES[e.plan]!.precio, 'renovacion', `renueva-${e.hasta}`)
    correr("UPDATE empresas SET plan = 'gratis', estado = 'activa', hasta = NULL, mora = NULL WHERE id = ? AND (estado = 'por_terminar' OR (estado = 'en_mora' AND mora < ?) OR hasta < ?)", e.id, ahora - 14 * DIA, ahora - 25 * DIA)
  })
}
const mes = () => new Date().toISOString().slice(0, 7)
const gastado = (id: number) => uno<{ n: number }>('SELECT coalesce(sum(cantidad), 0) n FROM consumos WHERE empresa_id = ? AND mes = ?', id, mes())!.n
function conLlave(c: Context): Empresa {
  const t = /^Bearer (\S+)$/.exec(c.req.header('authorization') ?? '')?.[1]
  const e = t && uno<Empresa>('SELECT e.* FROM llaves_api k JOIN empresas e ON e.id = k.empresa_id WHERE k.hash = ? AND k.anulada IS NULL', sha(t))
  if (!e) throw new ErrorApp(401, 'llave_invalida', 'La llave no es válida.')
  usar(`llave:${e.id}`, 600, 60)
  return e
}
export function rutas(app: Hono) {
  cada(300, 'renovar', renovar)
  app.post('/api/empresas', async (c) => {
    const p = exigirPersona(c)
    const { nombre } = await validar(c, z.strictObject({ nombre: z.string().trim().min(1).max(100) }))
    return c.json(transaccion(() => {
      const { id } = correr('INSERT INTO empresas (nombre) VALUES (?)', nombre)
      correr("INSERT INTO miembros VALUES (?, ?, 'dueno')", id, p.id)
      return { id }
    }), 201)
  })
  app.get('/api/empresas', (c) => c.json({ empresas: todos('SELECT e.id, e.nombre, e.plan, m.rol FROM empresas e JOIN miembros m ON m.empresa_id = e.id WHERE m.cuenta_id = ? LIMIT 100', exigirPersona(c).id) }))
  app.get('/api/empresas/:id', (c) => {
    const { e } = empresa(c)
    return c.json({ id: e.id, nombre: e.nombre, plan: e.plan, estado: e.estado, hasta: e.hasta && new Date(e.hasta).toISOString() })
  })
  app.get('/api/empresas/:id/miembros', (c) => c.json({ miembros: todos('SELECT u.id, u.nombre, u.email, m.rol FROM miembros m JOIN cuentas u ON u.id = m.cuenta_id WHERE m.empresa_id = ? LIMIT 500', empresa(c).e.id) }))
  app.post('/api/empresas/:id/invitaciones', async (c) => {
    const { p, e } = empresa(c, 'admin')
    const d = await validar(c, z.strictObject({ email: z.email(), rol: z.enum(['miembro', 'admin']) }))
    usar(`invitar:${e.id}`, 50, 3600)
    const t = randomBytes(24).toString('base64url')
    transaccion(() => {
      correr('INSERT INTO invitaciones VALUES (?, ?, ?, ?, ?)', sha(t), e.id, d.email, d.rol, Date.now() + 7 * DIA)
      enviarCorreo(d.email, `Invitación a ${e.nombre}`, `${p.nombre} te invitó. Acepta aquí (vence en 7 días): ${config.url}/invitacion?token=${t}`)
    })
    return c.json({ ok: true }, 201)
  })
  app.post('/api/invitaciones/aceptar', async (c) => {
    const p = exigirPersona(c)
    const { token } = await validar(c, z.strictObject({ token: z.string().max(200) }))
    return c.json(transaccion(() => {
      const i = uno<{ empresa_id: number; rol: string }>('DELETE FROM invitaciones WHERE token = ? AND email = ? AND vence > ? RETURNING empresa_id, rol', sha(token), p.email, Date.now())
      if (!i) throw new ErrorApp(400, 'invitacion_vencida', 'La invitación venció o es para otro correo.')
      correr('INSERT INTO miembros VALUES (?, ?, ?) ON CONFLICT DO NOTHING', i.empresa_id, p.id, i.rol)
      return { empresaId: i.empresa_id }
    }))
  })
  const otro = (c: Context) => {
    const { p, e } = empresa(c, 'admin')
    const m = uno<{ cuenta_id: number; rol: string }>('SELECT * FROM miembros WHERE empresa_id = ? AND cuenta_id = ?', e.id, c.req.param('cuenta') ?? '')
    if (!m) throw noExiste('La persona')
    if (m.cuenta_id === p.id || RANGO[m.rol]! >= RANGO[e.rol]!) throw prohibido('No puedes cambiar a alguien de tu mismo rango o superior.')
    return { e, m }
  }
  app.delete('/api/empresas/:id/miembros/:cuenta', (c) => {
    const { e, m } = otro(c)
    correr('DELETE FROM miembros WHERE empresa_id = ? AND cuenta_id = ?', e.id, m.cuenta_id)
    return c.json({ ok: true })
  })
  app.patch('/api/empresas/:id/miembros/:cuenta', async (c) => {
    const { e, m } = otro(c)
    const { rol } = await validar(c, z.strictObject({ rol: z.enum(['miembro', 'admin']) }))
    correr('UPDATE miembros SET rol = ? WHERE empresa_id = ? AND cuenta_id = ?', rol, e.id, m.cuenta_id)
    return c.json({ rol })
  })
  app.post('/api/empresas/:id/proyectos', async (c) => {
    const { e } = empresa(c)
    const { nombre } = await validar(c, z.strictObject({ nombre: z.string().trim().min(1).max(100) }))
    return c.json(transaccion(() => {
      if (uno<{ n: number }>('SELECT count(*) n FROM proyectos WHERE empresa_id = ?', e.id)!.n >= PLANES[e.plan]!.proyectos) throw new ErrorApp(403, 'limite_del_plan', 'Llegaste al máximo de proyectos de tu plan.')
      return { id: correr('INSERT INTO proyectos (empresa_id, nombre) VALUES (?, ?)', e.id, nombre).id }
    }), 201)
  })
  app.get('/api/empresas/:id/proyectos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ proyectos: todos('SELECT id, nombre FROM proyectos WHERE empresa_id = ? ORDER BY id LIMIT ? OFFSET ?', empresa(c).e.id, limite, desde) })
  })
  app.post('/api/empresas/:id/suscripcion', async (c) => {
    const { e } = empresa(c, 'dueno')
    const { plan } = await validar(c, z.strictObject({ plan: z.enum(['pro', 'empresa']) }))
    if (plan === e.plan) throw conflicto('mismo_plan', 'Ya tienes ese plan.')
    const ahora = Date.now()
    transaccion(() => {
      if (e.plan !== 'gratis' && e.hasta && e.hasta > ahora) {
        const resta = (e.hasta - ahora) / (30 * DIA)
        const monto = Math.max(0, Math.round((PLANES[plan]!.precio - PLANES[e.plan]!.precio) * resta))
        if (monto) cobrar(e, plan, monto, 'cambio', `cambio-${plan}-${e.hasta}`)
        else correr('UPDATE empresas SET plan = ? WHERE id = ?', plan, e.id)
      } else cobrar(e, plan, PLANES[plan]!.precio, 'alta', `alta-${plan}-${Math.floor(ahora / 60_000)}`)
    })
    return c.json({ estado: 'pago_pendiente' }, 202)
  })
  app.post('/api/empresas/:id/suscripcion/cancelar', (c) => {
    const { e } = empresa(c, 'dueno')
    if (!correr("UPDATE empresas SET estado = 'por_terminar' WHERE id = ? AND plan <> 'gratis'", e.id).cambios) throw conflicto('sin_plan', 'No tienes un plan pagado.')
    return c.json({ hasta: e.hasta && new Date(e.hasta).toISOString() })
  })
  app.post('/api/empresas/:id/llaves', async (c) => {
    const { e } = empresa(c, 'admin')
    const { nombre } = await validar(c, z.strictObject({ nombre: z.string().min(1).max(100) }))
    const llave = `emp_${randomBytes(24).toString('base64url')}`
    const { id } = correr('INSERT INTO llaves_api (empresa_id, nombre, hash, termina) VALUES (?, ?, ?, ?)', e.id, nombre, sha(llave), llave.slice(-4))
    return c.json({ id, llave }, 201)
  })
  app.get('/api/empresas/:id/llaves', (c) => c.json({ llaves: todos('SELECT id, nombre, termina FROM llaves_api WHERE empresa_id = ? AND anulada IS NULL LIMIT 100', empresa(c, 'admin').e.id) }))
  app.delete('/api/empresas/:id/llaves/:llave', (c) => {
    if (!correr('UPDATE llaves_api SET anulada = ? WHERE id = ? AND empresa_id = ?', Date.now(), c.req.param('llave'), empresa(c, 'admin').e.id).cambios) throw noExiste('La llave')
    return c.json({ ok: true })
  })
  app.get('/api/v1/proyectos', (c) => c.json({ proyectos: todos('SELECT id, nombre FROM proyectos WHERE empresa_id = ? LIMIT 100', conLlave(c).id) }))
  app.post('/api/v1/consumos', async (c) => {
    const e = conLlave(c)
    const d = await validar(c, z.strictObject({ id: z.string().min(8).max(100), cantidad: z.int().positive() }))
    const tope = PLANES[e.plan]!.consumo
    transaccion(() => {
      if (uno('SELECT 1 FROM consumos WHERE empresa_id = ? AND id = ?', e.id, d.id)) return
      const van = gastado(e.id) + d.cantidad
      if (van > tope) throw new ErrorApp(402, 'limite_del_plan', 'Llegaste al máximo de consumo de tu plan.')
      correr('INSERT INTO consumos VALUES (?, ?, ?, ?)', e.id, d.id, d.cantidad, mes())
      if (van >= tope * 0.8) for (const x of duenos(e.id)) enviarCorreo(x.email, 'Vas en el 80 % de tu plan', `Usaste ${van} de ${tope} este mes.`, `limite:${e.id}:${e.plan}:${mes()}:${x.email}`)
    })
    return c.json({ ok: true }, 201)
  })
  app.get('/api/empresas/:id/consumo', (c) => {
    const { e } = empresa(c)
    return c.json({ total: gastado(e.id), limite: PLANES[e.plan]!.consumo })
  })
  app.post('/api/empresas/:id/sms', async (c) => {
    const { e } = empresa(c)
    const d = await validar(c, z.strictObject({ telefono: z.string().regex(/^\+\d{8,15}$/), texto: z.string().min(1).max(160) }))
    const dia = new Date().toISOString().slice(0, 10)
    transaccion(() => {
      if (uno<{ n: number }>('SELECT count(*) n FROM envios_sms WHERE empresa_id = ? AND dia = ?', e.id, dia)!.n >= PLANES[e.plan]!.sms) throw new ErrorApp(429, 'tope_diario', 'Llegaste al máximo de mensajes por hoy.')
      correr('INSERT INTO envios_sms (empresa_id, dia) VALUES (?, ?)', e.id, dia)
      encolar('sms', d)
    })
    return c.json({ ok: true }, 202)
  })
  alTrabajar('sms', async (d: object, id) => void (await llamar(process.env.SMS_URL ?? '', z.unknown(), { cuerpo: d, llave: `sms-${id}` })))
  app.post('/api/visitas', async (c) => {
    usar(`visitas:${ip(c)}`, 60, 60)
    const { ruta } = await validar(c, z.strictObject({ ruta: z.string().max(200) }))
    correr('INSERT INTO visitas (ruta, hora) VALUES (?, ?)', ruta, Date.now())
    return c.json({ ok: true }, 201)
  })
  app.post('/api/pagos/aviso', (c) => recibirAviso(c, { secreto: process.env.PAGO_SECRETO ?? '', firma: c.req.header('x-firma') }))
}
