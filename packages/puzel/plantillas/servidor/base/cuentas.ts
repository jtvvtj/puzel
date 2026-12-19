/**
 * Cuentas y sesiones listas para usar, en /api/cuentas: registro (con correo por confirmar), confirmar, entrar, codigo
 * (segundo paso de administración), salir, yo, recuperar, nueva-clave, cambiar-clave, mis-datos y borrar la cuenta.
 *
 * En tus rutas: `persona(c)` (o null), `exigirPersona(c)`, `exigirAdmin(c)`, `visitante(c)` (id estable de quien aún no
 * entra, p. ej. para su carrito), `alEntrar(f)`, `anotar(c, accion, detalle)`, `alExportar(f)`, `alBorrarCuenta(f)`.
 */
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { type Context, Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { z } from 'zod'
import { cada } from './cola.ts'
import { config } from './config.ts'
import { enviarCorreo } from './correo.ts'
import { correr, migrar, todos, transaccion, uno } from './db.ts'
import { ErrorApp, prohibido, validar } from './errores.ts'
import { contar } from './registro.ts'
import { ip, usar } from './seguridad.ts'

migrar(
  'base_cuentas',
  `CREATE TABLE cuentas (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE COLLATE NOCASE, nombre TEXT NOT NULL, clave TEXT NOT NULL, rol TEXT NOT NULL DEFAULT 'persona',
     confirmada INTEGER NOT NULL DEFAULT 0, activa INTEGER NOT NULL DEFAULT 1, creada INTEGER NOT NULL);
   CREATE TABLE base_sesiones (token TEXT PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, codigo TEXT, fallos INTEGER NOT NULL DEFAULT 0, clave_vista INTEGER NOT NULL, vence INTEGER NOT NULL);
   CREATE INDEX sesiones_cuenta ON base_sesiones (cuenta_id);
   CREATE TABLE base_enlaces (token TEXT PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, tipo TEXT NOT NULL, vence INTEGER NOT NULL);
   CREATE INDEX enlaces_cuenta ON base_enlaces (cuenta_id);
   CREATE TABLE base_intentos (quien TEXT PRIMARY KEY, fallos INTEGER NOT NULL, hasta INTEGER NOT NULL);
   CREATE TABLE bitacora (id INTEGER PRIMARY KEY, cuenta_id INTEGER, accion TEXT NOT NULL, detalle TEXT NOT NULL, ip TEXT, hora INTEGER NOT NULL);
   CREATE TRIGGER bitacora_fija_u BEFORE UPDATE ON bitacora BEGIN SELECT RAISE(ABORT, 'la bitácora no se cambia'); END;
   CREATE TRIGGER bitacora_fija_d BEFORE DELETE ON bitacora BEGIN SELECT RAISE(ABORT, 'la bitácora no se borra'); END;`,
)
export interface Persona {
  id: number
  email: string
  nombre: string
  rol: string
}
interface Cuenta extends Persona {
  clave: string
  confirmada: number
  activa: number
}
const DIA = 86_400_000
const sha = (t: string) => createHash('sha256').update(t).digest('hex')
const derivar = (clave: string, sal: Buffer) => new Promise<Buffer>((ok, mal) => scrypt(clave, sal, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 }, (e, k) => (e ? mal(e) : ok(k))))
export async function cifrarClave(clave: string) {
  const sal = randomBytes(16)
  return `scrypt$${sal.toString('base64')}$${(await derivar(clave, sal)).toString('base64')}`
}
const NINGUNA = await cifrarClave(randomBytes(12).toString('hex'))
async function claveCorrecta(clave: string, guardada: string) {
  const [, sal, hash] = guardada.split('$')
  return timingSafeEqual(await derivar(clave, Buffer.from(sal!, 'base64')), Buffer.from(hash!, 'base64'))
}

const HTTPS = config.url.startsWith('https:')
// con https, __Host- impide que otro subdominio ponga o cambie la cookie
const GALLETA = HTTPS ? '__Host-sesion' : 'sesion'
const galleta = (c: Context, nombre: string, valor: string, dias: number) => setCookie(c, nombre, valor, { httpOnly: true, sameSite: 'Lax', secure: config.url.startsWith('https:'), path: '/', maxAge: dias * 86_400 })
const alEntrarF: ((p: Persona, visitante: string) => void)[] = []
/** Al iniciar sesión: p. ej. pasar el carrito de la visita a la cuenta. */
export const alEntrar = (f: (p: Persona, visitante: string) => void) => void alEntrarF.push(f)
const exportadores: [string, (id: number) => unknown][] = []
/** Suma datos a «mis datos»: alExportar('pedidos', (id) => todos('SELECT … WHERE cuenta_id = ?', id)) */
export const alExportar = (nombre: string, f: (id: number) => unknown) => void exportadores.push([nombre, f])
const borradores: ((id: number) => void)[] = []
/** Al borrar una cuenta (dentro de la misma transacción): borra o deja sin nombre lo suyo. */
export const alBorrarCuenta = (f: (id: number) => void) => void borradores.push(f)

/** Id estable de quien todavía no entra. */
export function visitante(c: Context): string {
  const v = (c.get('visitante') as string | undefined) ?? getCookie(c, 'visita')
  if (v && /^[\w-]{20,60}$/.test(v)) return v
  const nuevo = randomBytes(24).toString('base64url')
  c.set('visitante', nuevo)
  galleta(c, 'visita', nuevo, 60)
  return nuevo
}
interface Sesion {
  token: string
  codigo: string | null
  clave_vista: number
}
function sesion(c: Context): (Sesion & Persona) | null {
  const t = getCookie(c, GALLETA)
  if (!t) return null
  return uno<Sesion & Persona>('SELECT s.token, s.codigo, s.clave_vista, u.id, u.email, u.nombre, u.rol FROM base_sesiones s JOIN cuentas u ON u.id = s.cuenta_id WHERE s.token = ? AND s.vence > ? AND u.activa = 1', sha(t), Date.now()) ?? null
}
/** Quién está usando la app, según su sesión (nunca según lo que diga el cuerpo o la dirección). */
export function persona(c: Context): Persona | null {
  const s = sesion(c)
  return s && !s.codigo ? { id: s.id, email: s.email, nombre: s.nombre, rol: s.rol } : null
}
export function exigirPersona(c: Context): Persona {
  const p = persona(c)
  if (!p) throw new ErrorApp(401, 'sin_sesion', 'Inicia sesión para continuar.')
  return p
}
export function exigirRol(c: Context, ...roles: string[]): Persona {
  const p = exigirPersona(c)
  if (!roles.includes(p.rol)) throw prohibido()
  return p
}
export const exigirAdmin = (c: Context) => exigirRol(c, 'admin')
/** Para cambios delicados: pide la clave otra vez si pasaron más de 10 minutos desde que se escribió. */
export async function exigirClave(c: Context, clave?: string) {
  const s = sesion(c)
  // con el segundo paso pendiente todavía no hay sesión: solo sirve para /codigo
  if (!s || s.codigo) throw new ErrorApp(401, 'sin_sesion', 'Inicia sesión para continuar.')
  if (clave !== undefined) {
    usar(`clave:${s.id}`, 10, 900)
    const u = uno<Cuenta>('SELECT * FROM cuentas WHERE id = ?', s.id)!
    if (!(await claveCorrecta(clave, u.clave))) throw new ErrorApp(403, 'clave_incorrecta', 'La clave no es correcta.', { clave: 'No es correcta.' })
    correr('UPDATE base_sesiones SET clave_vista = ? WHERE token = ?', Date.now(), s.token)
  } else if (s.clave_vista < Date.now() - 600_000) throw new ErrorApp(403, 'pide_clave', 'Por seguridad, escribe tu clave de nuevo.')
  return s
}
/** Bitácora de administración: quién hizo qué. La base no deja cambiarla ni borrarla. */
export const anotar = (c: Context, accion: string, detalle: object = {}) => void correr('INSERT INTO bitacora (cuenta_id, accion, detalle, ip, hora) VALUES (?, ?, ?, ?, ?)', persona(c)?.id ?? null, accion, JSON.stringify(detalle), ip(c), Date.now())

function abrirSesion(c: Context, u: Persona, codigo: string | null) {
  // sesión nueva en cada entrada; la anterior de este navegador deja de servir
  const vieja = getCookie(c, GALLETA)
  if (vieja) correr('DELETE FROM base_sesiones WHERE token = ?', sha(vieja))
  const t = randomBytes(32).toString('base64url')
  correr('INSERT INTO base_sesiones (token, cuenta_id, codigo, clave_vista, vence) VALUES (?, ?, ?, ?, ?)', sha(t), u.id, codigo && sha(codigo), Date.now(), Date.now() + (codigo ? 600_000 : 30 * DIA))
  galleta(c, GALLETA, t, 30)
  if (!codigo) {
    contar('entradas')
    const v = getCookie(c, 'visita')
    if (v) for (const f of alEntrarF) f(u, v)
  }
}
export const cerrarSesiones = (cuentaId: number) => void correr('DELETE FROM base_sesiones WHERE cuenta_id = ?', cuentaId)
function enlace(cuentaId: number, tipo: string, minutos: number) {
  const t = randomBytes(32).toString('base64url')
  correr('DELETE FROM base_enlaces WHERE cuenta_id = ? AND tipo = ?', cuentaId, tipo)
  correr('INSERT INTO base_enlaces VALUES (?, ?, ?, ?)', sha(t), cuentaId, tipo, Date.now() + minutos * 60_000)
  return t
}
/** Reconoce al navegador que se registró; distinta de lo guardado en la base, para que un respaldo no sirva de nada. */
const marcaDe = (token: string) => sha(`registro:${token}`)
/** Un enlace sirve una sola vez y vence. */
function gastarEnlace(token: string, tipo: string): number {
  const e = uno<{ cuenta_id: number }>('DELETE FROM base_enlaces WHERE token = ? AND tipo = ? AND vence > ? RETURNING cuenta_id', sha(token), tipo, Date.now())
  if (!e) throw new ErrorApp(400, 'enlace_vencido', 'El enlace ya se usó o venció. Pide uno nuevo.')
  return e.cuenta_id
}

const Email = z.email('Escribe un correo válido.').max(200).transform((x) => x.trim().toLowerCase())
// las 3.000 más usadas (danielmiessler/SecLists, licencia MIT): es lo primero que prueba quien quiere entrar
const COMUNES = new Set(readFileSync(new URL('./claves-comunes.txt', import.meta.url), 'utf8').split('\n').filter(Boolean))
const Clave = z.string().min(8, 'Usa al menos 8 caracteres.').max(200).refine((x) => !COMUNES.has(x.toLowerCase()), 'Esa clave es muy común: elige otra.')

export const cuentas = new Hono()
cuentas.post('/registro', async (c) => {
  usar(`registro:${ip(c)}`, 60, 3600)
  const d = await validar(c, z.strictObject({ email: Email, clave: Clave, nombre: z.string().trim().min(1, 'Escribe tu nombre.').max(100) }))
  const clave = await cifrarClave(d.clave)
  let marca = randomBytes(32).toString('hex') // igual si el correo ya tenía cuenta: la respuesta no lo delata
  transaccion(() => {
    const ya = uno<{ id: number; confirmada: number }>('SELECT id, confirmada FROM cuentas WHERE email = ?', d.email)
    // la respuesta es la misma exista o no: solo quien tiene el correo se entera
    if (ya?.confirmada) return enviarCorreo(d.email, 'Ya tienes una cuenta', `Alguien intentó crear una cuenta con este correo, pero ya tienes una. Si olvidaste tu clave, recupérala en ${config.url}/recuperar`)
    // sin confirmar todavía no es de nadie: vale el último registro y el enlace anterior deja de servir
    if (ya) correr('UPDATE cuentas SET nombre = ?, clave = ? WHERE id = ?', d.nombre, clave, ya.id)
    const id = ya?.id ?? correr('INSERT INTO cuentas (email, nombre, clave, creada) VALUES (?, ?, ?, ?)', d.email, d.nombre, clave, Date.now()).id
    if (!ya) contar('cuentas_creadas')
    const t = enlace(id, 'confirmar', 24 * 60)
    marca = marcaDe(t)
    // sin el nombre: lo escribe cualquiera, y serviría para mandar mensajes ajenos con tu remitente
    enviarCorreo(d.email, 'Confirma tu correo', `Confirma tu correo aquí: ${config.url}/confirmar?token=${t}\n\nSi no creaste esta cuenta, no abras el enlace: otra persona escribió tu correo.`)
  })
  galleta(c, 'registro', marca, 1)
  return c.json({ mensaje: 'Te enviamos un correo para confirmar la cuenta.' }, 201)
})
cuentas.post('/confirmar', async (c) => {
  const { token, clave } = await validar(c, z.strictObject({ token: z.string().max(200), clave: z.string().max(200).optional() }))
  // quien abre el enlace puede no ser quien se registró: alguien pudo escribir un correo ajeno con una clave suya. Si no
  // es el mismo navegador, tiene que saber la clave; así nadie activa sin querer una cuenta que otra persona controla
  if (getCookie(c, 'registro') !== marcaDe(token)) {
    const u = uno<{ id: number; clave: string }>("SELECT u.id, u.clave FROM base_enlaces e JOIN cuentas u ON u.id = e.cuenta_id WHERE e.token = ? AND e.tipo = 'confirmar' AND e.vence > ?", sha(token), Date.now())
    if (u) {
      if (clave === undefined) throw new ErrorApp(403, 'pide_clave', 'Escribe la clave con que creaste la cuenta.')
      usar(`confirmar:${u.id}`, 10, 3600)
      if (!(await claveCorrecta(clave, u.clave))) throw new ErrorApp(403, 'clave_incorrecta', 'Esa no es la clave con que se creó la cuenta. Si el correo es tuyo, usa «Olvidé mi clave» para elegir una.', { clave: 'No es correcta.' })
    }
  }
  correr('UPDATE cuentas SET confirmada = 1 WHERE id = ?', gastarEnlace(token, 'confirmar'))
  return c.json({ confirmada: true })
})
cuentas.post('/entrar', async (c) => {
  const d = await validar(c, z.strictObject({ email: Email, clave: z.string().max(200) }))
  usar(`entrar:${ip(c)}`, 200, 600)
  const quien = `${d.email}|${ip(c)}`
  // el intento se anota antes de revisar la clave (que demora): así cuentan también los que llegan a la vez
  const f = transaccion(() => {
    const antes = uno<{ fallos: number; hasta: number }>('SELECT fallos, hasta FROM base_intentos WHERE quien = ?', quien)
    if (antes && antes.hasta > Date.now()) return antes
    const n = (antes?.fallos ?? 0) + 1
    correr('INSERT INTO base_intentos VALUES (?, ?, ?) ON CONFLICT (quien) DO UPDATE SET fallos = excluded.fallos, hasta = excluded.hasta', quien, n, n < 5 ? 0 : Date.now() + Math.min(2 ** (n - 5) * 5000, 3_600_000))
    return null
  })
  if (f) throw new ErrorApp(429, 'demasiados_intentos', 'Demasiados intentos seguidos. Espera un momento.', { espera: String(Math.ceil((f.hasta - Date.now()) / 1000)) })
  const u = uno<Cuenta>('SELECT * FROM cuentas WHERE email = ?', d.email)
  // se calcula igual aunque la cuenta no exista: el tiempo de respuesta no delata nada
  const ok = await claveCorrecta(d.clave, u?.clave ?? NINGUNA)
  if (!u || !ok || !u.activa) throw new ErrorApp(401, 'datos_incorrectos', 'El correo o la clave no son correctos.')
  correr('DELETE FROM base_intentos WHERE quien = ?', quien)
  if (!u.confirmada) throw new ErrorApp(403, 'sin_confirmar', 'Primero confirma tu correo: te enviamos un enlace.')
  if (u.rol === 'admin') {
    const codigo = String(randomInt(100_000, 1_000_000))
    abrirSesion(c, u, codigo)
    enviarCorreo(u.email, 'Tu código de acceso', `Tu código es ${codigo}. Vence en 10 minutos. Si no fuiste tú, cambia tu clave.`)
    return c.json({ codigo: 'pendiente', mensaje: 'Te enviamos un código de 6 números a tu correo.' })
  }
  abrirSesion(c, u, null)
  return c.json({ id: u.id, email: u.email, nombre: u.nombre, rol: u.rol })
})
cuentas.post('/codigo', async (c) => {
  const { codigo } = await validar(c, z.strictObject({ codigo: z.string().regex(/^\d{6}$/, 'Son 6 números.') }))
  const s = sesion(c)
  if (!s?.codigo) throw new ErrorApp(401, 'sin_sesion', 'Inicia sesión de nuevo.')
  usar(`codigo:${s.id}`, 10, 3600) // por cuenta, no por sesión: abrir otra sesión no da más intentos
  if (s.codigo !== sha(codigo)) {
    if (!correr('UPDATE base_sesiones SET fallos = fallos + 1 WHERE token = ? AND fallos < 4', s.token).cambios) correr('DELETE FROM base_sesiones WHERE token = ?', s.token)
    throw new ErrorApp(401, 'codigo_incorrecto', 'El código no es correcto.')
  }
  abrirSesion(c, s, null)
  return c.json({ id: s.id, email: s.email, nombre: s.nombre, rol: s.rol })
})
cuentas.post('/salir', (c) => {
  const t = getCookie(c, GALLETA)
  if (t) correr('DELETE FROM base_sesiones WHERE token = ?', sha(t))
  deleteCookie(c, GALLETA, { path: '/', secure: HTTPS })
  c.header('Clear-Site-Data', '"cache", "storage"')
  return c.json({ ok: true })
})
cuentas.get('/yo', (c) => c.json(exigirPersona(c)))
cuentas.post('/recuperar', async (c) => {
  const { email } = await validar(c, z.strictObject({ email: Email }))
  usar(`recuperar:${ip(c)}`, 20, 900)
  usar(`recuperar:${email}`, 5, 1800)
  const u = uno<Cuenta>('SELECT * FROM cuentas WHERE email = ? AND activa = 1', email)
  if (u) enviarCorreo(u.email, 'Cambia tu clave', `Para elegir una clave nueva entra aquí (vence en 30 minutos): ${config.url}/nueva-clave?token=${enlace(u.id, 'clave', 30)}`)
  return c.json({ mensaje: 'Si el correo tiene una cuenta, te enviamos un enlace.' })
})
cuentas.post('/nueva-clave', async (c) => {
  usar(`nueva-clave:${ip(c)}`, 60, 900) // calcular el hash cuesta: con enlaces inventados no se abusa
  const d = await validar(c, z.strictObject({ token: z.string().max(200), clave: Clave }))
  const clave = await cifrarClave(d.clave)
  transaccion(() => {
    const id = gastarEnlace(d.token, 'clave')
    correr('UPDATE cuentas SET clave = ?, confirmada = 1 WHERE id = ?', clave, id)
    cerrarSesiones(id)
  })
  return c.json({ ok: true })
})
cuentas.post('/cambiar-clave', async (c) => {
  const d = await validar(c, z.strictObject({ actual: z.string().max(200), nueva: Clave }))
  const s = await exigirClave(c, d.actual)
  const clave = await cifrarClave(d.nueva)
  correr('UPDATE cuentas SET clave = ? WHERE id = ?', clave, s.id)
  cerrarSesiones(s.id)
  abrirSesion(c, s, null)
  enviarCorreo(s.email, 'Cambiaste tu clave', 'Tu clave cambió recién. Si no fuiste tú, recupera tu cuenta de inmediato.')
  return c.json({ ok: true })
})
cuentas.get('/mis-datos', (c) => {
  const p = exigirPersona(c)
  c.header('Content-Disposition', 'attachment; filename="mis-datos.json"')
  return c.json({ generado: new Date().toISOString(), cuenta: p, ...Object.fromEntries(exportadores.map(([k, f]) => [k, f(p.id)])) })
})
cuentas.delete('/yo', async (c) => {
  const { clave } = await validar(c, z.strictObject({ clave: z.string().max(200) }))
  const s = await exigirClave(c, clave)
  transaccion(() => {
    for (const f of borradores) f(s.id)
    // sin LIKE: un «_» en el correo calzaría con cuentas ajenas y les quitaría el freno
    correr('DELETE FROM base_intentos WHERE substr(quien, 1, length(?)) = ?', `${s.email}|`, `${s.email}|`)
    correr('DELETE FROM cuentas WHERE id = ?', s.id)
  })
  deleteCookie(c, GALLETA, { path: '/', secure: HTTPS })
  return c.json({ borrada: true })
})

/** Administración de personas y bitácora. */
export const administracion = new Hono()
administracion.get('/bitacora', (c) => {
  exigirAdmin(c)
  return c.json({ bitacora: todos('SELECT b.id, b.accion, b.detalle, b.hora, u.email quien FROM bitacora b LEFT JOIN cuentas u ON u.id = b.cuenta_id ORDER BY b.id DESC LIMIT 100') })
})
administracion.post('/cuentas/:id/desactivar', async (c) => {
  const yo = exigirAdmin(c)
  await exigirClave(c)
  const id = Number(c.req.param('id'))
  if (id === yo.id) throw prohibido('No puedes desactivar tu propia cuenta.')
  transaccion(() => {
    correr('UPDATE cuentas SET activa = 0 WHERE id = ?', id)
    cerrarSesiones(id)
    anotar(c, 'desactivar_cuenta', { id })
  })
  return c.json({ ok: true })
})

/** La cuenta de administración sale de ADMIN_EMAIL y ADMIN_CLAVE; no hay ninguna por defecto. */
export async function crearAdmin() {
  if (config.adminEmail && config.adminClave && !uno('SELECT 1 FROM cuentas WHERE email = ?', config.adminEmail)) correr("INSERT INTO cuentas (email, nombre, clave, rol, confirmada, creada) VALUES (?, 'Administración', ?, 'admin', 1, ?)", config.adminEmail.toLowerCase(), await cifrarClave(config.adminClave), Date.now())
  cada(3600, 'limpiar_sesiones', () => {
    for (const t of ['base_sesiones', 'base_enlaces']) correr(`DELETE FROM ${t} WHERE vence < ?`, Date.now())
    correr('DELETE FROM base_intentos WHERE hasta < ?', Date.now() - DIA)
  })
}
