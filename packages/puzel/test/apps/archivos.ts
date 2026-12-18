/** Archivos y fotos de referencia. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Context, Hono } from 'hono'
import sharp from 'sharp'
import { z } from 'zod'
import { cada } from './base/cola.ts'
import { config } from './base/config.ts'
import { exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, validar } from './base/errores.ts'
import { permitirGrande } from './base/seguridad.ts'

migrar('archivos_1', `
  CREATE TABLE archivos (id INTEGER PRIMARY KEY AUTOINCREMENT, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, nombre TEXT NOT NULL, version INTEGER NOT NULL, borrado INTEGER);
  CREATE INDEX archivos_cuenta ON archivos (cuenta_id);
  CREATE TABLE versiones (archivo_id INTEGER NOT NULL REFERENCES archivos(id) ON DELETE CASCADE, version INTEGER NOT NULL, llave TEXT NOT NULL UNIQUE, hash TEXT NOT NULL, tamano INTEGER NOT NULL, tipo TEXT NOT NULL, hora INTEGER NOT NULL, PRIMARY KEY (archivo_id, version));
  CREATE TABLE enlaces_compartidos (token TEXT PRIMARY KEY, archivo_id INTEGER NOT NULL REFERENCES archivos(id) ON DELETE CASCADE, vence INTEGER NOT NULL);
  CREATE INDEX enlaces_compartidos_archivo ON enlaces_compartidos (archivo_id);
  CREATE TABLE subidas (id TEXT PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, nombre TEXT NOT NULL, tamano INTEGER NOT NULL, parte INTEGER NOT NULL, vence INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX subidas_cuenta ON subidas (cuenta_id);`)
const CUOTA = 5_000_000
const DIA = 86_400_000
const ruta = (llave: string) => join(config.archivos, llave)
const sha = (t: string | Uint8Array) => createHash('sha256').update(t).digest('hex')
mkdirSync(config.archivos, { recursive: true })

/** Tipo según el contenido, nunca según el nombre. Solo las imágenes conocidas se muestran; el resto se descarga. */
function tipoReal(b: Buffer): string {
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp'
  return 'application/octet-stream'
}
/** Saca los datos ocultos (EXIF, XMP, comentarios) de un JPEG sin tocar la imagen. */
function sinDatosOcultos(b: Buffer): Buffer {
  const partes = [b.subarray(0, 2)]
  let i = 2
  while (i < b.length - 4 && b[i] === 0xff && b[i + 1] !== 0xda) {
    const n = 2 + b.readUInt16BE(i + 2)
    const m = b[i + 1]!
    if (!((m >= 0xe1 && m <= 0xef && m !== 0xe2) || m === 0xfe)) partes.push(b.subarray(i, i + n))
    i += n
  }
  return Buffer.concat([...partes, b.subarray(i)])
}
const usado = (cuenta: number) => uno<{ n: number }>('SELECT coalesce(sum(v.tamano), 0) n FROM versiones v JOIN archivos a ON a.id = v.archivo_id WHERE a.cuenta_id = ?', cuenta)!.n
const limpiarNombre = (n: string) => n.replace(/[\u0000-\u001f\u007f]/g, '').split(/[\\/]/).at(-1)!.trim().slice(0, 200) || 'sin nombre'
/** Escribe primero en un archivo aparte y lo pone en su lugar al final: nunca queda a medias. */
function guardar(b: Buffer): { llave: string; tipo: string; tamano: number; hash: string } {
  const tipo = tipoReal(b)
  const limpio = tipo === 'image/jpeg' ? sinDatosOcultos(b) : b
  const llave = randomBytes(16).toString('hex')
  writeFileSync(`${ruta(llave)}.tmp`, limpio)
  renameSync(`${ruta(llave)}.tmp`, ruta(llave))
  return { llave, tipo, tamano: limpio.length, hash: sha(limpio) }
}
const soltar = (llaves: { llave: string }[]) => llaves.forEach((x) => rmSync(ruta(x.llave), { force: true }))
function crear(cuenta: number, nombre: string, b: Buffer) {
  const g = guardar(b)
  try {
    const r = transaccion(() => {
      const ya = uno<{ id: number; version: number }>('SELECT a.id, a.version FROM archivos a JOIN versiones v ON v.archivo_id = a.id AND v.version = a.version WHERE a.cuenta_id = ? AND v.hash = ? AND a.borrado IS NULL', cuenta, g.hash)
      if (ya) return { ...ya, repetido: true }
      if (usado(cuenta) + g.tamano > CUOTA) throw new ErrorApp(413, 'sin_espacio', 'No te queda espacio. Borra algo o vacía la papelera.')
      const { id } = correr('INSERT INTO archivos (cuenta_id, nombre, version) VALUES (?, ?, 1)', cuenta, limpiarNombre(nombre))
      correr('INSERT INTO versiones VALUES (?, 1, ?, ?, ?, ?, ?)', id, g.llave, g.hash, g.tamano, g.tipo, Date.now())
      return { id, version: 1, repetido: false }
    })
    if (r.repetido) soltar([g])
    return r
  } catch (e) {
    soltar([g])
    throw e
  }
}
interface Archivo { id: number; nombre: string; version: number }
function mio(c: Context, borrado = false): Archivo {
  const a = uno<Archivo>(`SELECT * FROM archivos WHERE id = ? AND cuenta_id = ? AND borrado IS ${borrado ? 'NOT ' : ''}NULL`, c.req.param('id') ?? '', exigirPersona(c).id)
  if (!a) throw noExiste('El archivo')
  return a
}
const cuerpo = async (c: Context) => Buffer.from(await c.req.arrayBuffer())
async function entregar(c: Context, id: number, nombre: string, version: number) {
  const v = uno<{ llave: string; tipo: string }>('SELECT llave, tipo FROM versiones WHERE archivo_id = ? AND version = ?', id, version)
  if (!v || !existsSync(ruta(v.llave))) throw noExiste('El archivo')
  let b: Buffer = readFileSync(ruta(v.llave))
  let tipo = v.tipo
  const ancho = Number(c.req.query('ancho') ?? 0)
  const imagen = tipo.startsWith('image/')
  if (ancho && imagen) {
    const cerca = [160, 320, 640, 1280].find((x) => x >= ancho) ?? 1280
    b = await sharp(b, { limitInputPixels: 50_000_000 }).rotate().resize({ width: cerca, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
    tipo = 'image/webp'
  }
  c.header('Content-Type', tipo)
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Content-Security-Policy', "default-src 'none'; sandbox")
  c.header('Content-Disposition', `${imagen ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(nombre)}`)
  return c.body(new Uint8Array(b))
}
const firma = (t: string) => createHmac('sha256', config.secreto).update(t).digest('base64url')
export function rutas(app: Hono) {
  for (const p of ['/api/archivos', '/api/subidas']) permitirGrande(p, 6 * 1024)
  cada(3600, 'vaciar_papelera', () => {
    const viejos = todos<{ id: number }>('SELECT id FROM archivos WHERE borrado < ?', Date.now() - 30 * DIA)
    for (const { id } of viejos) soltar(transaccion(() => {
      const l = todos<{ llave: string }>('SELECT llave FROM versiones WHERE archivo_id = ?', id)
      correr('DELETE FROM archivos WHERE id = ?', id)
      return l
    }))
    for (const s of todos<{ id: string; tamano: number; parte: number }>('SELECT * FROM subidas WHERE vence < ?', Date.now())) {
      for (let i = 0; i * s.parte < s.tamano; i++) rmSync(ruta(`${s.id}-${i}`), { force: true })
      correr('DELETE FROM subidas WHERE id = ?', s.id)
    }
  })
  app.post('/api/archivos', async (c) => {
    const p = exigirPersona(c)
    const b = await cuerpo(c)
    if (!b.length) throw new ErrorApp(400, 'vacio', 'El archivo está vacío.')
    const r = crear(p.id, c.req.query('nombre') ?? '', b)
    return c.json(r, r.repetido ? 200 : 201)
  })
  app.get('/api/archivos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ archivos: todos('SELECT a.id, a.nombre, a.version, v.tamano, v.tipo FROM archivos a JOIN versiones v ON v.archivo_id = a.id AND v.version = a.version WHERE a.cuenta_id = ? AND a.borrado IS NULL ORDER BY a.id DESC LIMIT ? OFFSET ?', exigirPersona(c).id, limite, desde) })
  })
  app.get('/api/archivos/:id', (c) => c.json(mio(c)))
  app.get('/api/archivos/:id/contenido', async (c) => {
    const a = mio(c)
    return entregar(c, a.id, a.nombre, Number(c.req.query('ver') ?? a.version))
  })
  app.put('/api/archivos/:id/contenido', async (c) => {
    const p = exigirPersona(c)
    const a = mio(c)
    const b = await cuerpo(c)
    const g = guardar(b)
    const v = Number(c.req.query('version'))
    try {
      soltar(transaccion(() => {
        if (!correr('UPDATE archivos SET version = version + 1 WHERE id = ? AND version = ?', a.id, v).cambios) throw conflicto('cambio_antes', 'Otro equipo guardó antes. Baja la última versión.')
        correr('INSERT INTO versiones VALUES (?, ?, ?, ?, ?, ?, ?)', a.id, v + 1, g.llave, g.hash, g.tamano, g.tipo, Date.now())
        const viejas = todos<{ llave: string }>('DELETE FROM versiones WHERE archivo_id = ? AND version <= ? RETURNING llave', a.id, v + 1 - 10)
        if (usado(p.id) > CUOTA) throw new ErrorApp(413, 'sin_espacio', 'No te queda espacio.')
        return viejas
      }))
    } catch (e) {
      soltar([g])
      throw e
    }
    return c.json({ version: v + 1 })
  })
  app.get('/api/archivos/:id/versiones', (c) => c.json({ versiones: todos('SELECT version, tamano, hora FROM versiones WHERE archivo_id = ? ORDER BY version DESC', mio(c).id) }))
  app.delete('/api/archivos/:id', (c) => {
    correr('UPDATE archivos SET borrado = ? WHERE id = ?', Date.now(), mio(c).id)
    return c.json({ ok: true })
  })
  app.get('/api/papelera', (c) => c.json({ archivos: todos('SELECT id, nombre, borrado FROM archivos WHERE cuenta_id = ? AND borrado IS NOT NULL ORDER BY borrado DESC LIMIT 100', exigirPersona(c).id) }))
  app.post('/api/archivos/:id/recuperar', (c) => {
    correr('UPDATE archivos SET borrado = NULL WHERE id = ?', mio(c, true).id)
    return c.json({ ok: true })
  })
  app.post('/api/archivos/:id/compartir', async (c) => {
    const a = mio(c)
    const { dias } = await validar(c, z.strictObject({ dias: z.int().min(1).max(90) }))
    const enlace = randomBytes(24).toString('base64url')
    correr('INSERT INTO enlaces_compartidos VALUES (?, ?, ?)', sha(enlace), a.id, Date.now() + dias * DIA)
    return c.json({ enlace }, 201)
  })
  app.get('/api/compartidos/:token', (c) => {
    const a = uno<Archivo>('SELECT a.* FROM enlaces_compartidos e JOIN archivos a ON a.id = e.archivo_id WHERE e.token = ? AND e.vence > ? AND a.borrado IS NULL', sha(c.req.param('token')), Date.now())
    if (!a) throw noExiste('El enlace')
    return entregar(c, a.id, a.nombre, a.version)
  })
  app.post('/api/subidas', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ nombre: z.string().min(1).max(300), tamano: z.int().positive().max(CUOTA) }))
    const id = randomBytes(12).toString('hex')
    const vence = Date.now() + 15 * 60_000
    correr('INSERT INTO subidas (id, cuenta_id, nombre, tamano, parte, vence) VALUES (?, ?, ?, ?, ?, ?)', id, p.id, d.nombre, d.tamano, d.tamano, vence)
    return c.json({ url: `/api/subidas/directa/${id}?f=${firma(`subir:${id}`)}`, vence: new Date(vence).toISOString() }, 201)
  })
  app.put('/api/subidas/directa/:id', async (c) => {
    const id = c.req.param('id')
    const [x, y] = [Buffer.from(firma(`subir:${id}`)), Buffer.from(c.req.query('f') ?? '')]
    if (x.length !== y.length || !timingSafeEqual(x, y)) throw new ErrorApp(403, 'permiso_invalido', 'El permiso para subir no es válido.')
    const b = await cuerpo(c)
    const s = uno<{ cuenta_id: number; nombre: string }>('UPDATE subidas SET usada = 1 WHERE id = ? AND usada = 0 AND vence > ? AND tamano = ? RETURNING cuenta_id, nombre', id, Date.now(), b.length)
    if (!s) throw new ErrorApp(403, 'permiso_invalido', 'El permiso venció, ya se usó o el tamaño no coincide.')
    return c.json(crear(s.cuenta_id, s.nombre, b), 201)
  })
  app.post('/api/subidas/partes', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ nombre: z.string().min(1).max(300), tamano: z.int().positive().max(CUOTA), parte: z.int().min(100_000).max(5_000_000) }))
    const id = randomBytes(12).toString('hex')
    correr('INSERT INTO subidas (id, cuenta_id, nombre, tamano, parte, vence) VALUES (?, ?, ?, ?, ?, ?)', id, p.id, d.nombre, d.tamano, d.parte, Date.now() + DIA)
    return c.json({ id }, 201)
  })
  const porPartes = (c: Context) => {
    const s = uno<{ id: string; cuenta_id: number; nombre: string; tamano: number; parte: number }>('SELECT * FROM subidas WHERE id = ? AND cuenta_id = ? AND vence > ? AND usada = 0', c.req.param('id') ?? '', exigirPersona(c).id, Date.now())
    if (!s) throw noExiste('La subida')
    const n = Math.ceil(s.tamano / s.parte)
    return { s, n, recibidas: Array.from({ length: n }, (_, i) => i).filter((i) => existsSync(ruta(`${s.id}-${i}`))) }
  }
  app.put('/api/subidas/partes/:id/:n', async (c) => {
    const { s, n } = porPartes(c)
    const i = Number(c.req.param('n'))
    const b = await cuerpo(c)
    if (!(Number.isInteger(i) && i >= 0 && i < n) || b.length !== Math.min(s.parte, s.tamano - i * s.parte)) throw new ErrorApp(400, 'parte_invalida', 'Esa parte no corresponde.')
    writeFileSync(`${ruta(`${s.id}-${i}`)}.tmp`, b)
    renameSync(`${ruta(`${s.id}-${i}`)}.tmp`, ruta(`${s.id}-${i}`))
    return c.json({ ok: true })
  })
  app.get('/api/subidas/partes/:id', (c) => {
    const { n, recibidas } = porPartes(c)
    return c.json({ partes: n, recibidas })
  })
  app.post('/api/subidas/partes/:id/completar', (c) => {
    const { s, n, recibidas } = porPartes(c)
    if (recibidas.length < n) throw conflicto('faltan_partes', `Faltan ${n - recibidas.length} partes.`)
    const r = crear(s.cuenta_id, s.nombre, Buffer.concat(recibidas.map((i) => readFileSync(ruta(`${s.id}-${i}`)))))
    correr('UPDATE subidas SET usada = 1 WHERE id = ?', s.id)
    for (const i of recibidas) rmSync(ruta(`${s.id}-${i}`), { force: true })
    return c.json(r, 201)
  })
}
