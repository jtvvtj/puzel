/** Diario de referencia: versiones, programación, direcciones, contenido pagado y boletín. */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { alTrabajar, cada, encolar } from './base/cola.ts'
import { config } from './base/config.ts'
import { enviarCorreo } from './base/correo.ts'
import { anotar, exigirAdmin, persona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, sinCambios, validar } from './base/errores.ts'
import { alLlegarAviso, recibirAviso } from './base/idempotencia.ts'
import { ip, usar } from './base/seguridad.ts'

migrar('diario_1', `
  CREATE TABLE categorias (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL UNIQUE);
  CREATE TABLE articulos (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, categoria_id INTEGER NOT NULL REFERENCES categorias(id), acceso TEXT NOT NULL CHECK (acceso IN ('todos','pago')), version INTEGER NOT NULL, publicar INTEGER NOT NULL, boletin INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX articulos_categoria ON articulos (categoria_id); CREATE INDEX articulos_publicar ON articulos (publicar);
  CREATE TABLE versiones (articulo_id INTEGER NOT NULL REFERENCES articulos(id), version INTEGER NOT NULL, titulo TEXT NOT NULL, cuerpo TEXT NOT NULL, hora INTEGER NOT NULL, PRIMARY KEY (articulo_id, version));
  CREATE TABLE slugs (slug TEXT PRIMARY KEY, articulo_id INTEGER NOT NULL REFERENCES articulos(id));
  CREATE INDEX slugs_articulo ON slugs (articulo_id);
  CREATE TABLE suscriptores (email TEXT PRIMARY KEY COLLATE NOCASE);
  CREATE TABLE boletin (email TEXT PRIMARY KEY COLLATE NOCASE, token TEXT NOT NULL UNIQUE, confirmado INTEGER NOT NULL DEFAULT 0, activo INTEGER NOT NULL DEFAULT 1);`)
const slugDe = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'articulo'
interface Articulo { id: number; slug: string; acceso: string; version: number; publicar: number; titulo: string; cuerpo: string; hora: number; categoria: string }
const SQL = 'SELECT a.id, a.slug, a.acceso, a.version, a.publicar, v.titulo, v.cuerpo, v.hora, k.nombre categoria FROM articulos a JOIN versiones v ON v.articulo_id = a.id AND v.version = a.version JOIN categorias k ON k.id = a.categoria_id'
const publicado = (slug: string) => uno<Articulo>(`${SQL} WHERE a.slug = ? AND a.publicar <= ?`, slug, Date.now())
const puede = (c: Context, a: Articulo) => {
  if (a.acceso === 'todos') return true
  const p = persona(c)
  return !!p && (p.rol === 'admin' || !!uno('SELECT 1 FROM suscriptores WHERE email = ?', p.email))
}
const resumen = (a: Articulo) => `${a.cuerpo.slice(0, 160)}…`
const tapar = (t: string) => t.replace(/[&<>"]/g, (x) => `&#${x.charCodeAt(0)};`)
function nuevaVersion(id: number, titulo: string, cuerpo: string) {
  const v = uno<{ v: number }>('UPDATE articulos SET version = version + 1 WHERE id = ? RETURNING version v', id)!.v
  correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?)', id, v, titulo, cuerpo, Date.now())
  return v
}
const porId = (c: Context) => {
  exigirAdmin(c)
  const a = uno<Articulo>(`${SQL} WHERE a.id = ?`, c.req.param('id') ?? '')
  if (!a) throw noExiste('El artículo')
  return a
}
const Texto = { titulo: z.string().trim().min(1).max(200), cuerpo: z.string().min(1).max(100_000) }
/** Un correo por persona y artículo; quien se dio de baja o rebotó no está en la lista. */
alTrabajar('boletin', ({ id }: { id: number }) => {
  const a = uno<Articulo>(`${SQL} WHERE a.id = ?`, id)
  if (a) transaccion(() => {
    for (const s of todos<{ email: string; token: string }>('SELECT email, token FROM boletin WHERE confirmado = 1 AND activo = 1')) enviarCorreo(s.email, a.titulo, `${resumen(a)}\n${config.url}/articulo/${a.slug}\n\nDarme de baja: ${config.url}/baja?token=${s.token}`, `boletin:${a.id}:${s.email}`)
  })
})
alLlegarAviso((a: { tipo: string; email?: string }) => {
  if (a.tipo === 'correo.rebote' && a.email) correr('UPDATE boletin SET activo = 0 WHERE email = ?', a.email)
})
export function rutas(app: Hono) {
  cada(30, 'publicar_programados', () => transaccion(() => {
    for (const { id } of todos<{ id: number }>('UPDATE articulos SET boletin = 2 WHERE boletin = 1 AND publicar <= ? RETURNING id', Date.now())) encolar('boletin', { id }, { clave: `boletin:${id}` })
  }))
  app.post('/api/admin/articulos', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ ...Texto, acceso: z.enum(['todos', 'pago']).default('todos'), categoria: z.string().min(1).max(60).default('General'), publicar: z.iso.datetime().optional(), enviarBoletin: z.boolean().default(false) }))
    const r = transaccion(() => {
      correr('INSERT INTO categorias (nombre) VALUES (?) ON CONFLICT DO NOTHING', d.categoria)
      const base = slugDe(d.titulo)
      let slug = base
      for (let i = 2; uno('SELECT 1 FROM articulos WHERE slug = ? UNION SELECT 1 FROM slugs WHERE slug = ?', slug, slug); i++) slug = `${base}-${i}`
      const cuando = d.publicar ? Date.parse(d.publicar) : Date.now()
      const ya = cuando <= Date.now()
      const { id } = correr('INSERT INTO articulos (slug, categoria_id, acceso, version, publicar, boletin) VALUES (?, (SELECT id FROM categorias WHERE nombre = ?), ?, 1, ?, ?)', slug, d.categoria, d.acceso, cuando, d.enviarBoletin ? (ya ? 2 : 1) : 0)
      correr('INSERT INTO versiones VALUES (?, 1, ?, ?, ?)', id, d.titulo, d.cuerpo, Date.now())
      if (d.enviarBoletin && ya) encolar('boletin', { id }, { clave: `boletin:${id}` })
      return { id, slug }
    })
    return c.json(r, 201)
  })
  app.patch('/api/admin/articulos/:id', async (c) => {
    const a = porId(c)
    const d = await validar(c, z.strictObject({ titulo: Texto.titulo.optional(), cuerpo: Texto.cuerpo.optional(), slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80).optional() }))
    transaccion(() => {
      if (d.slug && d.slug !== a.slug) {
        if (uno('SELECT 1 FROM articulos WHERE slug = ? UNION SELECT 1 FROM slugs WHERE slug = ? AND articulo_id <> ?', d.slug, d.slug, a.id)) throw conflicto('direccion_usada', 'Esa dirección ya es de otro artículo.')
        correr('DELETE FROM slugs WHERE slug = ?', d.slug)
        correr('INSERT INTO slugs VALUES (?, ?) ON CONFLICT DO NOTHING', a.slug, a.id)
        correr('UPDATE articulos SET slug = ? WHERE id = ?', d.slug, a.id)
      }
      if (d.titulo || d.cuerpo) nuevaVersion(a.id, d.titulo ?? a.titulo, d.cuerpo ?? a.cuerpo)
      anotar(c, 'editar_articulo', { id: a.id })
    })
    return c.json({ ok: true })
  })
  app.get('/api/admin/articulos/:id/versiones', (c) => c.json({ versiones: todos('SELECT version, titulo, hora FROM versiones WHERE articulo_id = ? ORDER BY version DESC LIMIT 200', porId(c).id) }))
  app.post('/api/admin/articulos/:id/restaurar', async (c) => {
    const a = porId(c)
    const { version } = await validar(c, z.strictObject({ version: z.int() }))
    const v = uno<{ titulo: string; cuerpo: string }>('SELECT titulo, cuerpo FROM versiones WHERE articulo_id = ? AND version = ?', a.id, version)
    if (!v) throw noExiste('Esa versión')
    return c.json({ version: transaccion(() => nuevaVersion(a.id, v.titulo, v.cuerpo)) })
  })
  app.get('/api/articulos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ articulos: todos<Articulo>(`${SQL} WHERE a.publicar <= ? ORDER BY a.publicar DESC LIMIT ? OFFSET ?`, Date.now(), limite, desde).map((a) => ({ slug: a.slug, titulo: a.titulo, categoria: a.categoria, resumen: resumen(a), publicado: new Date(a.publicar).toISOString() })) })
  })
  app.get('/api/articulos/:slug', (c) => {
    const a = publicado(c.req.param('slug'))
    if (!a) throw noExiste('El artículo')
    const completo = puede(c, a)
    c.header('Vary', 'Cookie')
    const igual = sinCambios(c, `${a.id}:${a.version}:${a.slug}:${completo}`, a.acceso === 'todos')
    if (igual) return igual
    return c.json({ titulo: a.titulo, categoria: a.categoria, acceso: a.acceso, completo, cuerpo: completo ? a.cuerpo : resumen(a), publicado: new Date(a.publicar).toISOString() })
  })
  app.get('/articulo/:slug', (c) => {
    const slug = c.req.param('slug')
    const a = publicado(slug)
    if (!a) {
      const n = uno<{ slug: string }>('SELECT a.slug FROM slugs s JOIN articulos a ON a.id = s.articulo_id WHERE s.slug = ?', slug)
      return n ? c.redirect(`/articulo/${n.slug}`, 301) : c.html(plantilla('No encontramos este artículo', 'Puede que el enlace esté mal escrito.', ''), 404)
    }
    const datos = JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.titulo, datePublished: new Date(a.publicar).toISOString(), dateModified: new Date(a.hora).toISOString(), articleSection: a.categoria, isAccessibleForFree: a.acceso === 'todos', mainEntityOfPage: `${config.url}/articulo/${a.slug}` }).replace(/</g, '\\u003c')
    return c.html(plantilla(a.titulo, resumen(a), `<script type="application/ld+json">${datos}</script>`))
  })
  app.post('/api/admin/suscriptores', async (c) => {
    exigirAdmin(c)
    const { email } = await validar(c, z.strictObject({ email: z.email() }))
    correr('INSERT INTO suscriptores VALUES (?) ON CONFLICT DO NOTHING', email)
    return c.json({ ok: true }, 201)
  })
  app.post('/api/boletin', async (c) => {
    usar(`boletin:${ip(c)}`, 10, 600)
    const { email } = await validar(c, z.strictObject({ email: z.email() }))
    const token = randomBytes(24).toString('base64url')
    transaccion(() => {
      if (correr('INSERT INTO boletin (email, token) VALUES (?, ?) ON CONFLICT DO NOTHING', email, token).cambios) enviarCorreo(email, 'Confirma tu inscripción', `Confirma aquí: ${config.url}/boletin?token=${token}`)
    })
    return c.json({ mensaje: 'Te enviamos un correo para confirmar.' }, 201)
  })
  const conToken = (sql: string) => async (c: Context) => {
    const { token } = await validar(c, z.strictObject({ token: z.string().max(200) }))
    if (!correr(sql, token).cambios) throw new ErrorApp(400, 'enlace_invalido', 'El enlace no es válido.')
    return c.json({ ok: true })
  }
  app.post('/api/boletin/confirmar', conToken('UPDATE boletin SET confirmado = 1 WHERE token = ?'))
  app.post('/api/boletin/baja', conToken('UPDATE boletin SET activo = 0 WHERE token = ?'))
  app.post('/api/correo/aviso', (c) => recibirAviso(c, { secreto: process.env.PAGO_SECRETO ?? '', firma: c.req.header('x-firma') }))
}
/** La página con el título y los datos del artículo ya puestos: los buscadores y las redes no ejecutan la app. */
function plantilla(titulo: string, desc: string, extra: string) {
  const html = existsSync('dist/index.html') ? readFileSync('dist/index.html', 'utf8') : '<!doctype html><html lang="es"><head><title></title></head><body><div id="root"></div></body></html>'
  return html.replace(/<meta name="description"[^>]*>/, '').replace(/<title>[^<]*<\/title>/, () => `<title>${tapar(titulo)}</title><meta name="description" content="${tapar(desc)}"><meta property="og:title" content="${tapar(titulo)}">${extra}`)
}
