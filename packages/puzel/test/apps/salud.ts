/** Fichas de salud de referencia. Los datos clínicos se guardan cifrados. */
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { cifrar, descifrar } from './base/cifrado.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { conflicto, noExiste, pagina, prohibido, validar } from './base/errores.ts'

migrar('salud_1', `
  CREATE TABLE roles (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, rol TEXT NOT NULL CHECK (rol IN ('medica','recepcion')));
  CREATE TABLE pacientes (id INTEGER PRIMARY KEY AUTOINCREMENT, version INTEGER NOT NULL, archivado INTEGER);
  CREATE TABLE versiones (paciente_id INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE, version INTEGER NOT NULL, datos TEXT NOT NULL, autor INTEGER NOT NULL, hora INTEGER NOT NULL, PRIMARY KEY (paciente_id, version));
  CREATE TABLE accesos (id INTEGER PRIMARY KEY, paciente_id INTEGER NOT NULL, cuenta_id INTEGER NOT NULL, accion TEXT NOT NULL, hora INTEGER NOT NULL);
  CREATE INDEX accesos_paciente ON accesos (paciente_id);`)
type Rol = 'medica' | 'recepcion' | 'admin' | null
const rolDe = (p: { id: number; rol: string }): Rol => (p.rol === 'admin' ? 'admin' : ((uno<{ rol: string }>('SELECT rol FROM roles WHERE cuenta_id = ?', p.id)?.rol as Rol) ?? null))
const acceso = (id: unknown, quien: number, accion: string) => void correr('INSERT INTO accesos (paciente_id, cuenta_id, accion, hora) VALUES (?, ?, ?, ?)', Number(id), quien, accion, Date.now())
/** Deja registro siempre: también de los intentos sin permiso. */
function con(c: Context, accion: string, roles: Rol[]) {
  const p = exigirPersona(c)
  const rol = rolDe(p)
  const id = Number(c.req.param('id') ?? 0)
  if (!roles.includes(rol)) {
    acceso(id, p.id, `negado: ${accion}`)
    throw prohibido()
  }
  if (id) acceso(id, p.id, accion)
  return { p, rol, id }
}
const digito = (rut: string) => {
  const [n, d] = [rut.slice(0, -1), rut.slice(-1)]
  let s = 0
  ;[...n].reverse().forEach((x, i) => (s += Number(x) * (2 + (i % 6))))
  const r = 11 - (s % 11)
  return d === (r === 11 ? '0' : r === 10 ? 'K' : String(r))
}
const Ficha = z.strictObject({
  nombre: z.string().trim().min(1).max(200),
  rut: z.string().transform((x) => x.replace(/[.\-\s]/g, '').toUpperCase()).refine((x) => /^\d{7,8}[\dK]$/.test(x) && digito(x), 'El RUT no es válido.'),
  nacimiento: z.iso.date().refine((x) => Date.parse(x) <= Date.now(), 'La fecha no puede ser futura.'),
  telefono: z.string().regex(/^\+\d{8,15}$/),
  alergias: z.array(z.string().max(200)).max(50).default([]),
  diagnosticos: z.array(z.strictObject({ codigo: z.string().regex(/^[A-TV-Z]\d[\dAB](\.[\dA-Z]{1,4})?$/, 'Usa un código CIE-10, como E11.9.'), detalle: z.string().max(1000) })).max(100).default([]),
})
type DatosFicha = z.infer<typeof Ficha>
const abrir = (t: string) => JSON.parse(descifrar(t)) as DatosFicha
/** Recepción ve solo lo necesario para atender. */
const visible = (d: DatosFicha, rol: Rol) => (rol === 'recepcion' ? { nombre: d.nombre, rut: d.rut, telefono: d.telefono } : d)
const actual = (id: number) => {
  const f = uno<{ version: number; datos: string }>('SELECT p.version, v.datos FROM pacientes p JOIN versiones v ON v.paciente_id = p.id AND v.version = p.version WHERE p.id = ? AND p.archivado IS NULL', id)
  if (!f) throw noExiste('La ficha')
  return f
}
export function rutas(app: Hono) {
  app.post('/api/admin/personas/:id/rol', async (c) => {
    exigirAdmin(c)
    const { rol } = await validar(c, z.strictObject({ rol: z.enum(['medica', 'recepcion']) }))
    correr('INSERT INTO roles VALUES (?, ?) ON CONFLICT DO UPDATE SET rol = excluded.rol', c.req.param('id'), rol)
    anotar(c, 'dar_rol', { id: c.req.param('id'), rol })
    return c.json({ rol })
  })
  app.get('/api/pacientes', (c) => {
    const { rol } = con(c, 'listar', ['medica', 'recepcion'])
    const { limite, desde } = pagina(c)
    return c.json({ pacientes: todos<{ id: number; datos: string }>('SELECT p.id, v.datos FROM pacientes p JOIN versiones v ON v.paciente_id = p.id AND v.version = p.version WHERE p.archivado IS NULL ORDER BY p.id DESC LIMIT ? OFFSET ?', limite, desde).map((x) => ({ id: x.id, ...visible(abrir(x.datos), rol === 'medica' ? 'recepcion' : rol) })) })
  })
  app.post('/api/pacientes', async (c) => {
    const { p } = con(c, 'crear', ['medica'])
    const d = await validar(c, Ficha)
    const id = transaccion(() => {
      const { id } = correr('INSERT INTO pacientes (version) VALUES (1)')
      correr('INSERT INTO versiones VALUES (?, 1, ?, ?, ?)', id, cifrar(JSON.stringify(d)), p.id, Date.now())
      acceso(id, p.id, 'crear')
      return id
    })
    return c.json({ id, version: 1 }, 201)
  })
  app.get('/api/pacientes/:id', (c) => {
    const { rol, id } = con(c, 'ver', ['medica', 'recepcion'])
    const f = actual(id)
    return c.json({ id, version: f.version, ...visible(abrir(f.datos), rol) })
  })
  app.put('/api/pacientes/:id', async (c) => {
    const { p, id } = con(c, 'cambiar', ['medica'])
    const { version, ...d } = await validar(c, Ficha.extend({ version: z.int() }))
    transaccion(() => {
      if (!correr('UPDATE pacientes SET version = version + 1 WHERE id = ? AND version = ? AND archivado IS NULL', id, version).cambios) throw conflicto('cambio_antes', 'Otra persona cambió la ficha. Ábrela de nuevo.')
      correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?)', id, version + 1, cifrar(JSON.stringify(d)), p.id, Date.now())
    })
    return c.json({ version: version + 1 })
  })
  app.delete('/api/pacientes/:id', (c) => {
    const { id } = con(c, 'archivar', ['medica'])
    if (!correr('UPDATE pacientes SET archivado = ? WHERE id = ? AND archivado IS NULL', Date.now(), id).cambios) throw noExiste('La ficha')
    return c.json({ ok: true })
  })
  app.get('/api/pacientes/:id/historial', (c) => {
    const { id } = con(c, 'ver historial', ['medica', 'admin'])
    return c.json({ versiones: todos<{ version: number; datos: string; autor: number; hora: number }>('SELECT version, datos, autor, hora FROM versiones WHERE paciente_id = ? ORDER BY version', id).map((v) => ({ ...v, datos: abrir(v.datos) })) })
  })
  app.get('/api/pacientes/:id/accesos', (c) => {
    const { id } = con(c, 'ver accesos', ['admin'])
    return c.json({ accesos: todos('SELECT a.accion, a.hora, u.email quien FROM accesos a LEFT JOIN cuentas u ON u.id = a.cuenta_id WHERE a.paciente_id = ? ORDER BY a.id DESC LIMIT 500', id) })
  })
  app.delete('/api/admin/pacientes/:id/definitivo', async (c) => {
    exigirAdmin(c)
    const { motivo } = await validar(c, z.strictObject({ motivo: z.string().min(5).max(300) }))
    const id = Number(c.req.param('id'))
    transaccion(() => {
      if (!correr('DELETE FROM pacientes WHERE id = ?', id).cambios) throw noExiste('La ficha')
      anotar(c, 'borrar_ficha_definitivo', { id, motivo })
    })
    return c.json({ ok: true })
  })
}
