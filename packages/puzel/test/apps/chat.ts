/** Chat y red social de referencia. */
import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import type { Context, Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import { alTrabajar, cada, encolar } from './base/cola.ts'
import { enviarCorreo } from './base/correo.ts'
import { config } from './base/config.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, noExiste, pagina, prohibido, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'
import { ip, usar } from './base/seguridad.ts'

migrar('chat_1', `
  CREATE TABLE ajustes (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, mostrar_visto INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE conversaciones (id INTEGER PRIMARY KEY, a INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, UNIQUE (a, b));
  CREATE INDEX conversaciones_b ON conversaciones (b);
  CREATE TABLE mensajes (id INTEGER PRIMARY KEY AUTOINCREMENT, conversacion_id INTEGER NOT NULL REFERENCES conversaciones(id) ON DELETE CASCADE, de INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, texto TEXT NOT NULL, clave TEXT, vence INTEGER, visto INTEGER, creado INTEGER NOT NULL, UNIQUE (de, clave));
  CREATE INDEX mensajes_conversacion ON mensajes (conversacion_id);
  CREATE TABLE bloqueos (de INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, PRIMARY KEY (de, a));
  CREATE INDEX bloqueos_a ON bloqueos (a);
  CREATE TABLE seguidores (de INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, PRIMARY KEY (de, a));
  CREATE INDEX seguidores_a ON seguidores (a);
  CREATE TABLE publicaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, de INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, html TEXT NOT NULL, oculta INTEGER NOT NULL DEFAULT 0, creada INTEGER NOT NULL);
  CREATE INDEX publicaciones_de ON publicaciones (de);
  CREATE TABLE denuncias (de INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, publicacion_id INTEGER NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE, motivo TEXT NOT NULL, resuelta INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (de, publicacion_id));
  CREATE INDEX denuncias_publicacion ON denuncias (publicacion_id);
  CREATE TABLE equipos (token TEXT PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE);
  CREATE INDEX equipos_cuenta ON equipos (cuenta_id);`)

/** Solo texto y unas pocas etiquetas sin atributos: todo lo demás se muestra como texto. */
const PERMITIDAS = /^\/?(b|i|em|strong|p|br|ul|ol|li)$/i
export const limpiarHtml = (t: string) => t.replace(/<(script|style|iframe|svg)\b[\s\S]*?(<\/\1\s*>|$)/gi, '').replace(/<[^>]*>?/g, (e) => {
  const n = /^<\s*(\/?\w+)/.exec(e)?.[1] ?? ''
  return PERMITIDAS.test(n) ? `<${n.toLowerCase()}>` : ''
})
const bloqueados = (x: number, y: number) => !!uno('SELECT 1 FROM bloqueos WHERE (de = ? AND a = ?) OR (de = ? AND a = ?)', x, y, y, x)
const avisar = (cuentas: number[], texto: string) => {
  for (let i = 0; i < cuentas.length; i += 100) encolar('avisar', { cuentas: cuentas.slice(i, i + 100), texto })
}
alTrabajar('avisar', (d: { cuentas: number[]; texto: string }) => {
  for (const c of d.cuentas) for (const e of todos<{ token: string }>('SELECT token FROM equipos WHERE cuenta_id = ?', c)) encolar('push', { token: e.token, texto: d.texto })
})
alTrabajar('push', async (d: { token: string; texto: string }, id) => {
  if (!uno('SELECT 1 FROM equipos WHERE token = ?', d.token)) return
  const r = await llamar(process.env.AVISOS_URL ?? '', z.object({ invalido: z.boolean().optional() }), { cuerpo: d, llave: `push-${id}`, plazo: 8000 })
  if (r.invalido) correr('DELETE FROM equipos WHERE token = ?', d.token)
})
interface Conversacion { id: number; a: number; b: number }
function conversacion(c: Context) {
  const p = exigirPersona(c)
  const v = uno<Conversacion>('SELECT * FROM conversaciones WHERE id = ? AND (a = ? OR b = ?)', c.req.param('id') ?? '', p.id, p.id)
  if (!v) throw noExiste('La conversación')
  return { p, v, otra: v.a === p.id ? v.b : v.a }
}
const oyentes = new Map<number, Set<() => void>>()
const despertar = (id: number) => oyentes.get(id)?.forEach((f) => f())

const PRIVADAS = new BlockList()
for (const [r, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) PRIVADAS.addSubnet(r, n, 'ipv4')
for (const [r, n] of [['::1', 128], ['::', 128], ['fc00::', 7], ['fe80::', 10], ['64:ff9b::', 96]] as const) PRIVADAS.addSubnet(r, n, 'ipv6')
const interna = (d: string) => {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(d)?.[1] ?? d
  return PRIVADAS.check(v4, isIP(v4) === 6 ? 'ipv6' : 'ipv4')
}
async function permitida(u: string): Promise<URL> {
  const mal = new ErrorApp(400, 'enlace_no_permitido', 'No podemos abrir ese enlace.')
  let url: URL
  try {
    url = new URL(u)
  } catch {
    throw mal
  }
  if (!/^https?:$/.test(url.protocol) || (url.port && !['80', '443'].includes(url.port))) throw mal
  const dirs = await lookup(url.hostname.replace(/^\[|\]$/g, ''), { all: true }).catch(() => [])
  if (!dirs.length || dirs.some((d) => interna(d.address))) throw mal
  return url
}

export function rutas(app: Hono) {
  cada(30, 'borrar_vencidos', () => void correr('DELETE FROM mensajes WHERE vence < ?', Date.now()))
  app.patch('/api/perfil', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ mostrarVisto: z.boolean() }))
    correr('INSERT INTO ajustes VALUES (?, ?) ON CONFLICT DO UPDATE SET mostrar_visto = excluded.mostrar_visto', p.id, d.mostrarVisto)
    return c.json(d)
  })
  app.post('/api/conversaciones', async (c) => {
    const p = exigirPersona(c)
    const { con } = await validar(c, z.strictObject({ con: z.int() }))
    if (con === p.id || !uno('SELECT 1 FROM cuentas WHERE id = ?', con)) throw noExiste('La persona')
    if (bloqueados(p.id, con)) throw prohibido('No puedes escribirle a esta persona.')
    const [a, b] = [Math.min(p.id, con), Math.max(p.id, con)]
    correr('INSERT INTO conversaciones (a, b) VALUES (?, ?) ON CONFLICT DO NOTHING', a, b)
    return c.json(uno('SELECT id FROM conversaciones WHERE a = ? AND b = ?', a, b)!, 201)
  })
  app.get('/api/conversaciones/:id/mensajes', (c) => {
    const { p, v } = conversacion(c)
    const { limite } = pagina(c)
    return c.json({ mensajes: todos('SELECT id, de, texto, creado, CASE WHEN de = ? THEN visto END visto FROM (SELECT * FROM mensajes WHERE conversacion_id = ? AND id > ? AND (vence IS NULL OR vence > ?) ORDER BY id DESC LIMIT ?) ORDER BY id', p.id, v.id, Number(c.req.query('desde') ?? 0) || 0, Date.now(), limite) })
  })
  app.post('/api/conversaciones/:id/mensajes', async (c) => {
    const { p, v, otra } = conversacion(c)
    if (bloqueados(p.id, otra)) throw prohibido('No puedes escribirle a esta persona.')
    usar(`mensajes:${p.id}`, 120, 60)
    const d = await validar(c, z.strictObject({ texto: z.string().trim().min(1).max(4000), claveCliente: z.string().min(8).max(80).optional(), venceEnSegundos: z.int().min(5).max(30 * 86_400).optional() }))
    const id = transaccion(() => {
      const r = correr('INSERT INTO mensajes (conversacion_id, de, texto, clave, vence, creado) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', v.id, p.id, d.texto, d.claveCliente, d.venceEnSegundos && Date.now() + d.venceEnSegundos * 1000, Date.now())
      if (!r.cambios) return uno<{ id: number }>('SELECT id FROM mensajes WHERE de = ? AND clave = ?', p.id, d.claveCliente)!.id
      avisar([otra], `${p.nombre} te escribió`)
      return r.id
    })
    despertar(otra)
    return c.json({ id }, 201)
  })
  app.post('/api/conversaciones/:id/leido', (c) => {
    const { p, v } = conversacion(c)
    if (uno<{ m: number }>('SELECT mostrar_visto m FROM ajustes WHERE cuenta_id = ?', p.id)?.m !== 0) correr('UPDATE mensajes SET visto = ? WHERE conversacion_id = ? AND de <> ? AND visto IS NULL', Date.now(), v.id, p.id)
    return c.json({ ok: true })
  })
  app.get('/api/eventos', (c) => {
    const p = exigirPersona(c)
    const ultimoVisto = Number(c.req.header('last-event-id') ?? c.req.query('desde') ?? Number.NaN)
    return streamSSE(c, async (s) => {
      const maximo = () => uno<{ m: number | null }>('SELECT max(id) m FROM mensajes')!.m ?? 0
      let ultimo = Number.isFinite(ultimoVisto) ? ultimoVisto : maximo()
      let abierta = true
      let tocar = () => {}
      const avisa = () => tocar()
      const grupo = oyentes.get(p.id) ?? new Set()
      oyentes.set(p.id, grupo.add(avisa))
      s.onAbort(() => {
        abierta = false
        grupo.delete(avisa)
        tocar()
      })
      await s.write(': conectado\n\n')
      while (abierta) {
        const espera = new Promise<void>((r) => {
          tocar = r
          setTimeout(r, 20_000).unref()
        })
        for (const m of todos<{ id: number }>('SELECT m.id, m.conversacion_id conversacion, m.de, m.texto, m.creado FROM mensajes m JOIN conversaciones v ON v.id = m.conversacion_id WHERE m.id > ? AND m.de <> ? AND (v.a = ? OR v.b = ?) AND (m.vence IS NULL OR m.vence > ?) ORDER BY m.id LIMIT 200', ultimo, p.id, p.id, p.id, Date.now())) {
          await s.writeSSE({ id: String(m.id), event: 'mensaje', data: JSON.stringify(m) })
          ultimo = m.id
        }
        await espera
        if (abierta) await s.write(': sigo\n\n')
      }
    })
  })
  app.post('/api/publicaciones', async (c) => {
    const p = exigirPersona(c)
    const { texto } = await validar(c, z.strictObject({ texto: z.string().trim().min(1).max(5000) }))
    usar(`publicar:${p.id}`, 20, 600)
    const html = limpiarHtml(texto)
    if (uno<{ n: number }>('SELECT count(*) n FROM publicaciones WHERE de = ? AND html = ? AND creada > ?', p.id, html, Date.now() - 3_600_000)!.n >= 3) throw new ErrorApp(429, 'repetido', 'Ya publicaste esto varias veces.')
    const id = transaccion(() => {
      const { id } = correr('INSERT INTO publicaciones (de, html, creada) VALUES (?, ?, ?)', p.id, html, Date.now())
      encolar('repartir', { de: p.id, nombre: p.nombre })
      return id
    })
    return c.json({ id, html }, 201)
  })
  alTrabajar('repartir', (d: { de: number; nombre: string }) => avisar(todos<{ de: number }>('SELECT de FROM seguidores WHERE a = ?', d.de).map((x) => x.de), `${d.nombre} publicó algo nuevo`))
  const ver = (c: Context, extra: string, ...datos: number[]) => {
    const p = exigirPersona(c)
    const { limite, desde } = pagina(c)
    return c.json({ publicaciones: todos(`SELECT p.id, p.de, u.nombre, p.html, p.creada FROM publicaciones p JOIN cuentas u ON u.id = p.de WHERE p.oculta = 0 AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE (b.de = p.de AND b.a = ?) OR (b.de = ? AND b.a = p.de)) ${extra} ORDER BY p.id DESC LIMIT ? OFFSET ?`, p.id, p.id, ...datos, limite, desde) })
  }
  app.get('/api/publicaciones', (c) => ver(c, ''))
  app.get('/api/inicio', (c) => ver(c, 'AND p.de IN (SELECT a FROM seguidores WHERE de = ?)', exigirPersona(c).id))
  app.post('/api/personas/:id/seguir', (c) => {
    const p = exigirPersona(c)
    const a = Number(c.req.param('id'))
    if (!uno('SELECT 1 FROM cuentas WHERE id = ?', a) || bloqueados(p.id, a)) throw noExiste('La persona')
    correr('INSERT INTO seguidores VALUES (?, ?) ON CONFLICT DO NOTHING', p.id, a)
    return c.json({ ok: true })
  })
  app.post('/api/personas/:id/bloquear', (c) => {
    const p = exigirPersona(c)
    const a = Number(c.req.param('id'))
    transaccion(() => {
      correr('INSERT INTO bloqueos VALUES (?, ?) ON CONFLICT DO NOTHING', p.id, a)
      correr('DELETE FROM seguidores WHERE (de = ? AND a = ?) OR (de = ? AND a = ?)', p.id, a, a, p.id)
    })
    return c.json({ ok: true })
  })
  app.post('/api/denuncias', async (c) => {
    const p = exigirPersona(c)
    usar(`denuncias:${p.id}`, 20, 3600)
    const d = await validar(c, z.strictObject({ publicacionId: z.int(), motivo: z.string().min(3).max(500) }))
    if (!uno('SELECT 1 FROM publicaciones WHERE id = ?', d.publicacionId)) throw noExiste('La publicación')
    correr('INSERT INTO denuncias (de, publicacion_id, motivo) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', p.id, d.publicacionId, d.motivo)
    return c.json({ ok: true }, 201)
  })
  app.get('/api/admin/moderacion', (c) => {
    exigirAdmin(c)
    return c.json({ pendientes: todos('SELECT d.publicacion_id publicacionId, min(d.motivo) motivo, count(*) denuncias, p.html FROM denuncias d JOIN publicaciones p ON p.id = d.publicacion_id WHERE d.resuelta = 0 GROUP BY d.publicacion_id ORDER BY denuncias DESC LIMIT 100') })
  })
  app.post('/api/admin/moderacion/:id', async (c) => {
    exigirAdmin(c)
    const { accion } = await validar(c, z.strictObject({ accion: z.enum(['ocultar', 'aprobar']) }))
    transaccion(() => {
      correr('UPDATE publicaciones SET oculta = ? WHERE id = ?', accion === 'ocultar', c.req.param('id'))
      correr('UPDATE denuncias SET resuelta = 1 WHERE publicacion_id = ?', c.req.param('id'))
      anotar(c, `moderar_${accion}`, { id: c.req.param('id') })
    })
    return c.json({ ok: true })
  })
  app.post('/api/equipos', async (c) => {
    const p = exigirPersona(c)
    const { token } = await validar(c, z.strictObject({ token: z.string().min(1).max(500) }))
    correr('INSERT INTO equipos VALUES (?, ?) ON CONFLICT DO UPDATE SET cuenta_id = excluded.cuenta_id', token, p.id)
    return c.json({ ok: true }, 201)
  })
  app.post('/api/vista-previa', async (c) => {
    exigirPersona(c)
    const { url } = await validar(c, z.strictObject({ url: z.string().max(2000) }))
    const u = await permitida(url)
    const r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(5000) }).catch(() => null)
    if (!r?.ok || !/text\/html/.test(r.headers.get('content-type') ?? '')) throw new ErrorApp(400, 'sin_vista', 'No pudimos leer ese enlace.')
    return c.json({ titulo: limpiarHtml(/<title[^>]*>([^<]{0,200})/i.exec((await r.text()).slice(0, 200_000))?.[1] ?? u.hostname) })
  })
  app.post('/api/contacto', async (c) => {
    usar(`contacto:${ip(c)}`, 5, 600)
    const d = await validar(c, z.strictObject({ nombre: z.string().min(1).max(100), email: z.email(), mensaje: z.string().min(1).max(3000) }))
    enviarCorreo(config.adminEmail, `Mensaje de ${d.nombre}`, d.mensaje)
    return c.json({ ok: true }, 201)
  })
}
