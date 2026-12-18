/** Contabilidad de referencia. */
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { alTrabajar, encolar } from './base/cola.ts'
import { config } from './base/config.ts'
import { enviarCorreo } from './base/correo.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, prohibido, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'

migrar('conta_1', `
  CREATE TABLE roles (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, rol TEXT NOT NULL CHECK (rol IN ('contadora','jefa')));
  CREATE TABLE asientos (id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, glosa TEXT NOT NULL, autor INTEGER NOT NULL, reversa_de INTEGER UNIQUE REFERENCES asientos(id), origen TEXT UNIQUE, creado INTEGER NOT NULL);
  CREATE TABLE lineas (asiento_id INTEGER NOT NULL REFERENCES asientos(id), cuenta TEXT NOT NULL, debe INTEGER NOT NULL CHECK (debe >= 0), haber INTEGER NOT NULL CHECK (haber >= 0));
  CREATE INDEX lineas_asiento ON lineas (asiento_id); CREATE INDEX lineas_cuenta ON lineas (cuenta);
  CREATE TRIGGER asientos_fijos BEFORE UPDATE ON asientos BEGIN SELECT RAISE(ABORT, 'un asiento no se edita'); END;
  CREATE TRIGGER lineas_fijas BEFORE UPDATE ON lineas BEGIN SELECT RAISE(ABORT, 'un asiento no se edita'); END;
  CREATE TABLE cierres (mes TEXT PRIMARY KEY, por INTEGER NOT NULL, hora INTEGER NOT NULL);
  CREATE TABLE pagos (id INTEGER PRIMARY KEY, para TEXT NOT NULL, banco TEXT NOT NULL, monto INTEGER NOT NULL CHECK (monto > 0), referencia TEXT UNIQUE, pidio INTEGER NOT NULL, aprobo INTEGER, estado TEXT NOT NULL CHECK (estado IN ('por_aprobar','en_revision','en_camino','hecho','rechazado')), creado INTEGER NOT NULL, CHECK (aprobo IS NULL OR aprobo <> pidio));
  CREATE INDEX pagos_creado ON pagos (creado);
  CREATE TABLE bloqueos (banco TEXT PRIMARY KEY, motivo TEXT NOT NULL);
  CREATE TABLE presupuesto (id INTEGER PRIMARY KEY CHECK (id = 1), mensual INTEGER NOT NULL, avisar INTEGER NOT NULL);
  CREATE TABLE importaciones (id INTEGER PRIMARY KEY, autor INTEGER NOT NULL, filas TEXT NOT NULL, listas INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL);`)
const APROBAR_DESDE = 1_000_000
function con(c: Context, ...roles: string[]) {
  const p = exigirPersona(c)
  const rol = uno<{ rol: string }>('SELECT rol FROM roles WHERE cuenta_id = ?', p.id)?.rol
  if (!rol || (roles.length && !roles.includes(rol))) throw prohibido()
  return p
}
const Fecha = z.iso.date()
const Asiento = z.strictObject({ fecha: Fecha, glosa: z.string().min(1).max(300), lineas: z.array(z.strictObject({ cuenta: z.string().min(1).max(60), debe: z.int().min(0), haber: z.int().min(0) })).min(2).max(100) }).refine((a) => {
  const [d, h] = [a.lineas.reduce((s, l) => s + l.debe, 0), a.lineas.reduce((s, l) => s + l.haber, 0)]
  return d === h && d > 0
}, 'El debe y el haber tienen que sumar lo mismo.')
type DatosAsiento = z.infer<typeof Asiento>
function registrar(a: DatosAsiento, autor: number, o: { reversa?: number; origen?: string } = {}): number | null {
  if (uno('SELECT 1 FROM cierres WHERE mes >= ?', a.fecha.slice(0, 7))) throw conflicto('mes_cerrado', 'Ese mes ya está cerrado.')
  const r = correr('INSERT INTO asientos (fecha, glosa, autor, reversa_de, origen, creado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', a.fecha, a.glosa, autor, o.reversa, o.origen, Date.now())
  if (!r.cambios) return null
  for (const l of a.lineas) correr('INSERT INTO lineas VALUES (?, ?, ?, ?)', r.id, l.cuenta, l.debe, l.haber)
  return r.id
}
const Banco = z.string().transform((x) => x.replace(/\D/g, '')).pipe(z.string().min(6).max(30))
function enviar(id: number) {
  correr("UPDATE pagos SET estado = 'en_camino' WHERE id = ?", id)
  encolar('pagar', { id }, { clave: `pagar:${id}` })
  const p = uno<{ mensual: number; avisar: number }>('SELECT * FROM presupuesto')
  if (!p) return
  const mes = new Date().toISOString().slice(0, 7)
  const van = uno<{ n: number }>("SELECT coalesce(sum(monto), 0) n FROM pagos WHERE estado IN ('en_camino','hecho') AND creado >= ?", Date.parse(`${mes}-01T00:00:00Z`))!.n
  if (van * 100 >= p.mensual * p.avisar) enviarCorreo(config.adminEmail, 'Vas alto en el gasto del mes', `El gasto va en ${van} de ${p.mensual}.`, `gasto:${mes}:${p.avisar}`)
}
alTrabajar('pagar', async ({ id }: { id: number }) => {
  const p = uno<{ banco: string; monto: number; estado: string }>('SELECT * FROM pagos WHERE id = ?', id)
  if (p?.estado !== 'en_camino') return
  await llamar(`${process.env.SERVICIOS_URL}/transferencias`, z.object({ estado: z.string() }), { cuerpo: { cuentaBanco: p.banco, monto: p.monto }, llave: `pago-${id}`, plazo: 8000 })
  correr("UPDATE pagos SET estado = 'hecho' WHERE id = ?", id)
})
/** Importa por tandas: cada tanda guarda su avance en la misma transacción, así se retoma donde quedó. */
alTrabajar('importar', ({ id }: { id: number }) => {
  const i = uno<{ autor: number; filas: string; listas: number; total: number }>('SELECT * FROM importaciones WHERE id = ?', id)
  if (!i || i.listas >= i.total) return
  const filas = JSON.parse(i.filas) as (DatosAsiento & { ref: string })[]
  transaccion(() => {
    for (const { ref, ...a } of filas.slice(i.listas, i.listas + 200)) registrar(a, i.autor, { origen: `imp:${id}:${ref}` })
    const listas = Math.min(i.listas + 200, i.total)
    correr('UPDATE importaciones SET listas = ? WHERE id = ?', listas, id)
    if (listas < i.total) encolar('importar', { id }, { clave: `importar:${id}:${listas}`, enSegundos: 0.2 })
  })
})
/** Tasas por país; las cambia la ley, no el código de cada pantalla. */
const TASAS: Record<string, Record<string, number>> = { CL: { general: 19, exento: 0 }, PE: { general: 18, exento: 0 }, AR: { general: 21, exento: 0 }, MX: { general: 16, exento: 0 }, CO: { general: 19, exento: 0 } }
/** Única regla de redondeo: al entero más cercano; en los repartos, el sobrante va a las primeras partes. */
const redondear = (n: number) => Math.round(n)

export function rutas(app: Hono) {
  app.post('/api/admin/personas/:id/rol', async (c) => {
    exigirAdmin(c)
    const { rol } = await validar(c, z.strictObject({ rol: z.enum(['contadora', 'jefa']) }))
    correr('INSERT INTO roles VALUES (?, ?) ON CONFLICT DO UPDATE SET rol = excluded.rol', c.req.param('id'), rol)
    anotar(c, 'dar_rol', { id: c.req.param('id'), rol })
    return c.json({ rol })
  })
  app.post('/api/asientos', async (c) => {
    const p = con(c)
    const d = await validar(c, Asiento)
    return c.json({ id: transaccion(() => registrar(d, p.id)) }, 201)
  })
  app.get('/api/asientos', (c) => {
    con(c)
    const { limite, desde } = pagina(c)
    return c.json({ asientos: todos('SELECT id, fecha, glosa, autor, reversa_de reversaDe FROM asientos ORDER BY id DESC LIMIT ? OFFSET ?', limite, desde) })
  })
  app.post('/api/asientos/:id/revertir', async (c) => {
    const p = con(c)
    const { motivo } = await validar(c, z.strictObject({ motivo: z.string().min(3).max(300) }))
    const id = Number(c.req.param('id'))
    const a = uno<{ glosa: string }>('SELECT glosa FROM asientos WHERE id = ?', id)
    if (!a) throw noExiste('El asiento')
    const lineas = todos<{ cuenta: string; debe: number; haber: number }>('SELECT cuenta, debe haber, haber debe FROM lineas WHERE asiento_id = ?', id)
    const nuevo = transaccion(() => registrar({ fecha: new Date().toISOString().slice(0, 10), glosa: `Reversa de ${id}: ${motivo}`, lineas }, p.id, { reversa: id }))
    if (!nuevo) throw conflicto('ya_revertido', 'Ese asiento ya se revirtió.')
    return c.json({ id: nuevo }, 201)
  })
  app.get('/api/saldos', (c) => {
    con(c)
    return c.json({ saldos: Object.fromEntries(todos<{ cuenta: string; s: number }>('SELECT cuenta, sum(debe - haber) s FROM lineas GROUP BY cuenta').map((x) => [x.cuenta, x.s])) })
  })
  app.post('/api/cierres', async (c) => {
    const p = con(c, 'jefa')
    const { mes } = await validar(c, z.strictObject({ mes: z.string().regex(/^\d{4}-\d\d$/) }))
    correr('INSERT INTO cierres VALUES (?, ?, ?) ON CONFLICT DO NOTHING', mes, p.id, Date.now())
    anotar(c, 'cerrar_mes', { mes })
    return c.json({ mes }, 201)
  })
  app.post('/api/pagos', async (c) => {
    const p = con(c)
    const d = await validar(c, z.strictObject({ para: z.string().min(1).max(100), cuentaBanco: Banco, monto: z.int().positive(), referencia: z.string().min(8).max(100).optional() }))
    const r = transaccion(() => {
      if (uno('SELECT 1 FROM bloqueos WHERE banco = ?', d.cuentaBanco)) throw new ErrorApp(403, 'cuenta_bloqueada', 'Esa cuenta está bloqueada.')
      const ya = d.referencia && uno<{ id: number; monto: number; banco: string; estado: string }>('SELECT * FROM pagos WHERE referencia = ?', d.referencia)
      if (ya) {
        if (ya.monto !== d.monto || ya.banco !== d.cuentaBanco) throw conflicto('referencia_usada', 'Esa referencia ya se usó para otro pago.')
        return { id: ya.id, estado: ya.estado }
      }
      const nuevas = uno<{ n: number }>('SELECT count(DISTINCT banco) n FROM pagos WHERE pidio = ? AND creado > ?', p.id, Date.now() - 3_600_000)!.n
      const estado = nuevas >= 5 ? 'en_revision' : d.monto >= APROBAR_DESDE ? 'por_aprobar' : 'en_camino'
      const { id } = correr('INSERT INTO pagos (para, banco, monto, referencia, pidio, estado, creado) VALUES (?, ?, ?, ?, ?, ?, ?)', d.para, d.cuentaBanco, d.monto, d.referencia, p.id, estado, Date.now())
      if (estado === 'en_camino') enviar(id)
      return { id, estado }
    })
    return c.json(r, 201)
  })
  app.get('/api/pagos', (c) => {
    con(c)
    const { limite, desde } = pagina(c)
    return c.json({ pagos: todos('SELECT id, para, monto, estado FROM pagos ORDER BY id DESC LIMIT ? OFFSET ?', limite, desde) })
  })
  app.post('/api/pagos/:id/aprobar', (c) => {
    const p = con(c, 'jefa')
    const id = Number(c.req.param('id'))
    transaccion(() => {
      if (uno<{ pidio: number }>('SELECT pidio FROM pagos WHERE id = ?', id)?.pidio === p.id) throw prohibido('Lo tiene que aprobar otra persona.')
      if (!correr("UPDATE pagos SET aprobo = ?, estado = 'en_camino' WHERE id = ? AND estado IN ('por_aprobar','en_revision')", p.id, id).cambios) throw conflicto('ya_resuelto', 'Ese pago ya se resolvió.')
      enviar(id)
      anotar(c, 'aprobar_pago', { id })
    })
    return c.json({ estado: 'en_camino' })
  })
  app.post('/api/admin/bloqueos', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ cuentaBanco: Banco, motivo: z.string().min(3).max(300) }))
    correr('INSERT INTO bloqueos VALUES (?, ?) ON CONFLICT DO UPDATE SET motivo = excluded.motivo', d.cuentaBanco, d.motivo)
    anotar(c, 'bloquear_cuenta', d)
    return c.json({ ok: true }, 201)
  })
  app.put('/api/admin/presupuesto', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ mensual: z.int().positive(), avisarEn: z.int().min(1).max(100) }))
    correr('INSERT INTO presupuesto VALUES (1, ?, ?) ON CONFLICT DO UPDATE SET mensual = excluded.mensual, avisar = excluded.avisar', d.mensual, d.avisarEn)
    return c.json(d)
  })
  app.post('/api/repartos', async (c) => {
    con(c)
    const d = await validar(c, z.strictObject({ monto: z.int().min(0), partes: z.int().min(1).max(1000) }))
    const base = Math.floor(d.monto / d.partes)
    const sobra = d.monto - base * d.partes
    return c.json({ partes: Array.from({ length: d.partes }, (_, i) => base + (i < sobra ? 1 : 0)) })
  })
  app.post('/api/impuestos', async (c) => {
    con(c)
    const d = await validar(c, z.strictObject({ pais: z.string().length(2), tipo: z.enum(['general', 'exento']), neto: z.int().min(0), fecha: Fecha }))
    const tasa = TASAS[d.pais]?.[d.tipo]
    if (tasa === undefined) throw new ErrorApp(400, 'pais_sin_tasa', 'Todavía no conocemos el impuesto de ese país.')
    const impuesto = redondear((d.neto * tasa) / 100)
    return c.json({ tasa, impuesto, total: d.neto + impuesto })
  })
  app.post('/api/importaciones', async (c) => {
    const p = con(c)
    const { filas } = await validar(c, z.strictObject({ filas: z.array(z.looseObject({ ref: z.string().min(1).max(100) })).min(1).max(5000) }))
    const buenas = filas.map(({ ref, ...a }) => {
      const r = Asiento.safeParse(a)
      if (!r.success) throw new ErrorApp(400, 'fila_invalida', `La fila ${ref} no es válida.`)
      return { ref, ...r.data }
    })
    const id = transaccion(() => {
      const { id } = correr('INSERT INTO importaciones (autor, filas, total) VALUES (?, ?, ?)', p.id, JSON.stringify(buenas), buenas.length)
      encolar('importar', { id }, { clave: `importar:${id}:0` })
      return id
    })
    return c.json({ id }, 202)
  })
  app.get('/api/importaciones/:id', (c) => {
    con(c)
    const i = uno<{ listas: number; total: number }>('SELECT listas, total FROM importaciones WHERE id = ?', c.req.param('id'))
    if (!i) throw noExiste('La importación')
    return c.json({ ...i, estado: i.listas < i.total ? 'en_curso' : 'lista' })
  })
}
