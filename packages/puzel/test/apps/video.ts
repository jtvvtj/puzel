/** App de video de referencia. */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { closeSync, createReadStream, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { alTrabajar, cada, encolar } from './base/cola.ts'
import { config } from './base/config.ts'
import { enviarCorreo } from './base/correo.ts'
import { anotar, exigirAdmin, exigirPersona, persona, visitante } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'
import { permitirGrande, usar } from './base/seguridad.ts'

migrar('video_1', `
  CREATE TABLE videos (id INTEGER PRIMARY KEY AUTOINCREMENT, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, titulo TEXT NOT NULL, descripcion TEXT NOT NULL, visibilidad TEXT NOT NULL CHECK (visibilidad IN ('publico','privado')), tamano INTEGER NOT NULL, llave TEXT NOT NULL UNIQUE, estado TEXT NOT NULL DEFAULT 'subiendo' CHECK (estado IN ('subiendo','procesando','listo','fallo')), duracion INTEGER, visitas INTEGER NOT NULL DEFAULT 0, bloqueado INTEGER NOT NULL DEFAULT 0, creado INTEGER NOT NULL);
  CREATE INDEX videos_cuenta ON videos (cuenta_id); CREATE INDEX videos_publicos ON videos (estado, visibilidad, bloqueado, id);
  CREATE TABLE visitas (video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE, quien TEXT NOT NULL, dia TEXT NOT NULL, PRIMARY KEY (video_id, quien, dia));
  CREATE TABLE avances (cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE, segundos INTEGER NOT NULL, PRIMARY KEY (cuenta_id, video_id));
  CREATE INDEX avances_video ON avances (video_id);
  CREATE TABLE subtitulos (video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE, idioma TEXT NOT NULL, texto TEXT NOT NULL, PRIMARY KEY (video_id, idioma));
  CREATE TABLE denuncias (id INTEGER PRIMARY KEY, video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, motivo TEXT NOT NULL, revisada INTEGER NOT NULL DEFAULT 0, UNIQUE (video_id, cuenta_id));
  CREATE INDEX denuncias_cuenta ON denuncias (cuenta_id);`)
interface Video { id: number; cuenta_id: number; titulo: string; descripcion: string; visibilidad: string; tamano: number; llave: string; estado: string; duracion: number | null; visitas: number; bloqueado: number }
const CUOTA = 20_000_000
const PARTE = 1_000_000
const HORA = 3_600_000
mkdirSync(config.archivos, { recursive: true })
const ruta = (llave: string) => join(config.archivos, llave)
const cuantas = (v: Video) => Math.ceil(v.tamano / PARTE)
const firma = (t: string) => createHmac('sha256', config.secreto).update(t).digest('base64url')
const enlace = (v: Video) => {
  const vence = Date.now() + 6 * HORA
  return `/api/ver/${v.id}?v=${vence}&f=${firma(`ver:${v.id}:${vence}`)}`
}
const borrarArchivos = (v: Video) => {
  rmSync(ruta(v.llave), { force: true })
  for (let i = 0; i < cuantas(v); i++) rmSync(ruta(`${v.llave}-${i}`), { force: true })
}
/** Un MP4 o WebM se reconoce por sus primeros bytes, no por su nombre. */
function tipoDe(f: string): string | null {
  const b = Buffer.alloc(12)
  const fd = openSync(f, 'r')
  readSync(fd, b, 0, 12, 0)
  closeSync(fd)
  if (b.subarray(4, 8).toString() === 'ftyp') return 'video/mp4'
  return b.readUInt32BE(0) === 0x1a45dfa3 ? 'video/webm' : null
}
const buscar = (id: string | undefined) => uno<Video>('SELECT * FROM videos WHERE id = ?', id ?? '')
function visible(c: Context): Video {
  const v = buscar(c.req.param('id'))
  const yo = persona(c)
  if (!v || (v.cuenta_id !== yo?.id && (v.visibilidad !== 'publico' || v.estado !== 'listo' || v.bloqueado))) throw noExiste('El video')
  return v
}
function mio(c: Context): Video {
  const yo = exigirPersona(c)
  const v = buscar(c.req.param('id'))
  if (!v || v.cuenta_id !== yo.id) throw noExiste('El video')
  return v
}
alTrabajar('preparar', async ({ id }: { id: number }) => {
  const v = buscar(String(id))
  if (!v || v.estado !== 'procesando') return
  const r = await llamar(`${process.env.SERVICIOS_URL}/convertidor`, z.object({ estado: z.literal('listo'), duracion: z.number().min(0).max(86_400) }), { cuerpo: { videoId: id, url: config.url + enlace(v) }, llave: `video-${id}` })
  correr("UPDATE videos SET estado = 'listo', duracion = ? WHERE id = ? AND estado = 'procesando'", Math.round(r.duracion), id)
})

export function rutas(app: Hono) {
  permitirGrande('/api/videos', 1100)
  cada(3600, 'subidas_abandonadas', () => {
    for (const v of todos<Video>("SELECT * FROM videos WHERE estado = 'subiendo' AND creado < ? LIMIT 100", Date.now() - 7 * 24 * HORA)) {
      correr('DELETE FROM videos WHERE id = ?', v.id)
      borrarArchivos(v)
    }
  })
  app.post('/api/videos', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ titulo: z.string().trim().min(1).max(120), descripcion: z.string().max(2000).default(''), visibilidad: z.enum(['publico', 'privado']), tamano: z.int().min(12) }))
    const id = transaccion(() => {
      const usado = uno<{ n: number }>('SELECT coalesce(sum(tamano), 0) n FROM videos WHERE cuenta_id = ?', p.id)!.n
      if (usado + d.tamano > CUOTA) throw new ErrorApp(413, 'sin_espacio', 'No te queda espacio para ese video.')
      return correr('INSERT INTO videos (cuenta_id, titulo, descripcion, visibilidad, tamano, llave, creado) VALUES (?, ?, ?, ?, ?, ?, ?)', p.id, d.titulo, d.descripcion, d.visibilidad, d.tamano, randomBytes(16).toString('hex'), Date.now()).id
    })
    return c.json({ id, parte: PARTE, estado: 'subiendo' }, 201)
  })
  const recibidas = (v: Video) => Array.from({ length: cuantas(v) }, (_, i) => i).filter((i) => existsSync(ruta(`${v.llave}-${i}`)))
  app.get('/api/videos/:id/partes', (c) => c.json({ recibidas: recibidas(mio(c)) }))
  app.put('/api/videos/:id/partes/:n', async (c) => {
    const v = mio(c)
    const n = Number(c.req.param('n'))
    if (v.estado !== 'subiendo') throw conflicto('ya_subido', 'Ese video ya terminó de subir.')
    const b = new Uint8Array(await c.req.arrayBuffer())
    if (!Number.isInteger(n) || n < 0 || n >= cuantas(v) || b.length !== Math.min(PARTE, v.tamano - n * PARTE)) throw new ErrorApp(400, 'parte_invalida', 'Esa parte no corresponde a lo avisado.')
    const f = ruta(`${v.llave}-${n}`)
    writeFileSync(`${f}.tmp`, b)
    renameSync(`${f}.tmp`, f)
    return c.json({ recibida: n })
  })
  app.post('/api/videos/:id/completar', (c) => {
    const v = mio(c)
    if (recibidas(v).length < cuantas(v)) throw conflicto('faltan_partes', 'Todavía faltan partes del video.')
    if (!tipoDe(ruta(`${v.llave}-0`))) {
      correr('DELETE FROM videos WHERE id = ?', v.id)
      borrarArchivos(v)
      throw new ErrorApp(400, 'no_es_video', 'Ese archivo no es un video MP4 ni WebM.')
    }
    const f = ruta(v.llave)
    for (let i = 0; i < cuantas(v); i++) writeFileSync(`${f}.tmp`, readFileSync(`${f}-${i}`), { flag: i ? 'a' : 'w' })
    renameSync(`${f}.tmp`, f)
    transaccion(() => {
      if (correr("UPDATE videos SET estado = 'procesando' WHERE id = ? AND estado = 'subiendo'", v.id).cambios) encolar('preparar', { id: v.id }, { clave: `preparar:${v.id}` })
    })
    for (let i = 0; i < cuantas(v); i++) rmSync(`${f}-${i}`, { force: true })
    return c.json({ estado: 'procesando' }, 202)
  })
  app.get('/api/videos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ videos: todos("SELECT id, titulo, duracion, visitas FROM videos WHERE estado = 'listo' AND visibilidad = 'publico' AND bloqueado = 0 ORDER BY id DESC LIMIT ? OFFSET ?", limite, desde) })
  })
  app.get('/api/mis-videos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ videos: todos('SELECT id, titulo, estado, visibilidad, bloqueado, visitas FROM videos WHERE cuenta_id = ? ORDER BY id DESC LIMIT ? OFFSET ?', exigirPersona(c).id, limite, desde) })
  })
  app.get('/api/videos/:id', (c) => {
    const v = visible(c)
    const yo = persona(c)
    const minuto = yo ? uno<{ segundos: number }>('SELECT segundos FROM avances WHERE cuenta_id = ? AND video_id = ?', yo.id, v.id)?.segundos : undefined
    return c.json({ id: v.id, titulo: v.titulo, descripcion: v.descripcion, visibilidad: v.visibilidad, estado: v.estado, bloqueado: !!v.bloqueado, duracion: v.duracion, visitas: v.visitas, subtitulos: todos<{ idioma: string }>('SELECT idioma FROM subtitulos WHERE video_id = ?', v.id).map((s) => s.idioma), ...(minuto ? { minuto } : {}), ...(v.estado === 'listo' && !v.bloqueado ? { url: enlace(v) } : {}) })
  })
  app.get('/api/ver/:id', (c) => {
    const id = c.req.param('id')
    const vence = Number(c.req.query('v'))
    const [x, y] = [Buffer.from(firma(`ver:${id}:${vence}`)), Buffer.from(c.req.query('f') ?? '')]
    if (!(vence > Date.now()) || x.length !== y.length || !timingSafeEqual(x, y)) throw new ErrorApp(403, 'enlace_vencido', 'El enlace venció. Abre el video de nuevo.')
    const v = buscar(id)
    if (!v || v.bloqueado || !existsSync(ruta(v.llave))) throw noExiste('El video')
    const total = statSync(ruta(v.llave)).size
    c.header('Content-Type', tipoDe(ruta(v.llave)) ?? 'application/octet-stream')
    c.header('Accept-Ranges', 'bytes')
    c.header('Cache-Control', 'private, max-age=3600')
    const r = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') ?? '')
    let [a, b] = [0, total - 1]
    if (r && (r[1] || r[2])) {
      a = r[1] ? Number(r[1]) : Math.max(0, total - Number(r[2]))
      b = r[1] && r[2] ? Math.min(Number(r[2]), total - 1) : total - 1
      if (a > b) return c.body(null, 416, { 'Content-Range': `bytes */${total}` })
      c.header('Content-Range', `bytes ${a}-${b}/${total}`)
    }
    c.header('Content-Length', String(b - a + 1))
    return c.body(Readable.toWeb(createReadStream(ruta(v.llave), { start: a, end: b })) as ReadableStream, r ? 206 : 200)
  })
  app.post('/api/videos/:id/visitas', async (c) => {
    const v = visible(c)
    const { segundos } = await validar(c, z.strictObject({ segundos: z.number().min(0).max(86_400) }))
    const quien = persona(c)?.id ?? visitante(c)
    usar(`visitas:${quien}`, 120, 60)
    if (segundos >= 10) transaccion(() => {
      if (correr('INSERT INTO visitas VALUES (?, ?, ?) ON CONFLICT DO NOTHING', v.id, String(quien), new Date().toISOString().slice(0, 10)).cambios) correr('UPDATE videos SET visitas = visitas + 1 WHERE id = ?', v.id)
    })
    return c.json({ ok: true })
  })
  app.put('/api/videos/:id/avance', async (c) => {
    const p = exigirPersona(c)
    const v = visible(c)
    const { segundos } = await validar(c, z.strictObject({ segundos: z.number().min(0).max(v.duracion ?? 86_400) }))
    correr('INSERT INTO avances VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET segundos = excluded.segundos', p.id, v.id, Math.floor(segundos))
    return c.json({ ok: true })
  })
  app.post('/api/videos/:id/subtitulos', async (c) => {
    const v = mio(c)
    const d = await validar(c, z.strictObject({ idioma: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/), texto: z.string().max(200_000).regex(/^\uFEFF?WEBVTT[ \t\r\n]/, 'Los subtítulos tienen que ser un archivo WebVTT.') }))
    correr('INSERT INTO subtitulos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET texto = excluded.texto', v.id, d.idioma, d.texto)
    return c.json({ idioma: d.idioma }, 201)
  })
  app.get('/api/videos/:id/subtitulos/:idioma', (c) => {
    const s = uno<{ texto: string }>('SELECT texto FROM subtitulos WHERE video_id = ? AND idioma = ?', visible(c).id, c.req.param('idioma'))
    if (!s) throw noExiste('El subtítulo')
    return c.body(s.texto, 200, { 'Content-Type': 'text/vtt; charset=utf-8' })
  })
  app.delete('/api/videos/:id', (c) => {
    const v = mio(c)
    correr('DELETE FROM videos WHERE id = ?', v.id)
    borrarArchivos(v)
    return c.json({ ok: true })
  })
  app.post('/api/videos/:id/denunciar', async (c) => {
    const p = exigirPersona(c)
    const v = visible(c)
    const { motivo } = await validar(c, z.strictObject({ motivo: z.string().trim().min(3).max(500) }))
    correr('INSERT INTO denuncias (video_id, cuenta_id, motivo) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', v.id, p.id, motivo)
    return c.json({ ok: true }, 201)
  })
  app.get('/api/admin/denuncias', (c) => {
    exigirAdmin(c)
    const { limite, desde } = pagina(c)
    return c.json({ denuncias: todos('SELECT d.video_id videoId, v.titulo, d.motivo FROM denuncias d JOIN videos v ON v.id = d.video_id WHERE d.revisada = 0 ORDER BY d.id LIMIT ? OFFSET ?', limite, desde) })
  })
  app.post('/api/admin/videos/:id', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ accion: z.enum(['bloquear', 'aprobar']), motivo: z.string().max(500).optional() }))
    const v = buscar(c.req.param('id'))
    if (!v) throw noExiste('El video')
    transaccion(() => {
      correr('UPDATE videos SET bloqueado = ? WHERE id = ?', d.accion === 'bloquear' ? 1 : 0, v.id)
      correr('UPDATE denuncias SET revisada = 1 WHERE video_id = ?', v.id)
      anotar(c, `video_${d.accion}`, { id: v.id, motivo: d.motivo })
      const dueno = uno<{ email: string }>('SELECT email FROM cuentas WHERE id = ?', v.cuenta_id)!
      if (d.accion === 'bloquear') enviarCorreo(dueno.email, 'Bloqueamos tu video', `«${v.titulo}» ya no se muestra. Motivo: ${d.motivo ?? 'no cumple las normas'}. Si crees que es un error, responde este correo.`)
    })
    return c.json({ accion: d.accion })
  })
}
