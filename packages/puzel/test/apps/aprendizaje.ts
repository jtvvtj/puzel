/** App de aprendizaje de referencia. */
import { randomBytes } from 'node:crypto'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { enviarCorreo } from './base/correo.ts'
import { config } from './base/config.ts'
import { anotar, exigirAdmin, exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion, uno } from './base/db.ts'
import { ErrorApp, conflicto, noExiste, pagina, prohibido, validar } from './base/errores.ts'

migrar('aprender_1', `
  CREATE TABLE cursos (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, borrado INTEGER);
  CREATE TABLE lecciones (id INTEGER PRIMARY KEY, curso_id INTEGER NOT NULL REFERENCES cursos(id), titulo TEXT NOT NULL);
  CREATE INDEX lecciones_curso ON lecciones (curso_id);
  CREATE TABLE tarjetas (id INTEGER PRIMARY KEY, leccion_id INTEGER NOT NULL REFERENCES lecciones(id), frente TEXT NOT NULL, dorso TEXT NOT NULL, opciones TEXT NOT NULL);
  CREATE INDEX tarjetas_leccion ON tarjetas (leccion_id);
  CREATE TABLE memoria (cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, tarjeta_id INTEGER NOT NULL REFERENCES tarjetas(id), dias REAL NOT NULL, proxima INTEGER NOT NULL, PRIMARY KEY (cuenta_id, tarjeta_id));
  CREATE INDEX memoria_tarjeta ON memoria (tarjeta_id);
  CREATE TABLE respuestas (n INTEGER PRIMARY KEY, id TEXT NOT NULL, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, tarjeta_id INTEGER NOT NULL REFERENCES tarjetas(id), correcta INTEGER NOT NULL, antes TEXT, hecha INTEGER NOT NULL, UNIQUE (cuenta_id, id));
  CREATE INDEX respuestas_tarjeta ON respuestas (tarjeta_id);
  CREATE TABLE completadas (cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, leccion_id INTEGER NOT NULL REFERENCES lecciones(id), fecha INTEGER NOT NULL, PRIMARY KEY (cuenta_id, leccion_id));
  CREATE INDEX completadas_leccion ON completadas (leccion_id);
  CREATE TABLE pruebas (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, minutos INTEGER NOT NULL);
  CREATE TABLE preguntas (id INTEGER PRIMARY KEY, prueba_id INTEGER NOT NULL REFERENCES pruebas(id), texto TEXT NOT NULL, opciones TEXT NOT NULL, correcta TEXT NOT NULL, puntos INTEGER NOT NULL);
  CREATE INDEX preguntas_prueba ON preguntas (prueba_id);
  CREATE TABLE intentos (id INTEGER PRIMARY KEY, prueba_id INTEGER NOT NULL REFERENCES pruebas(id), cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, termina INTEGER NOT NULL, estado TEXT NOT NULL DEFAULT 'en_curso' CHECK (estado IN ('en_curso','terminado')), nota INTEGER);
  CREATE INDEX intentos_cuenta ON intentos (cuenta_id); CREATE INDEX intentos_prueba ON intentos (prueba_id);
  CREATE TABLE marcadas (intento_id INTEGER NOT NULL REFERENCES intentos(id) ON DELETE CASCADE, pregunta_id INTEGER NOT NULL REFERENCES preguntas(id), opcion TEXT NOT NULL, PRIMARY KEY (intento_id, pregunta_id));
  CREATE INDEX marcadas_pregunta ON marcadas (pregunta_id);
  CREATE TABLE notas (id INTEGER PRIMARY KEY, intento_id INTEGER NOT NULL REFERENCES intentos(id) ON DELETE CASCADE, antes INTEGER, despues INTEGER NOT NULL, motivo TEXT NOT NULL, por INTEGER, hora INTEGER NOT NULL);
  CREATE INDEX notas_intento ON notas (intento_id);
  CREATE TABLE certificados (codigo TEXT PRIMARY KEY, intento_id INTEGER NOT NULL UNIQUE REFERENCES intentos(id) ON DELETE CASCADE, anulado TEXT);
  CREATE TABLE perfiles (cuenta_id INTEGER PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, nacimiento TEXT NOT NULL, autorizado INTEGER NOT NULL, permiso TEXT UNIQUE);
  CREATE TABLE partidas (id INTEGER PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, puntos INTEGER NOT NULL CHECK (puntos BETWEEN 0 AND 6000));
  CREATE INDEX partidas_cuenta ON partidas (cuenta_id);`)
const DIA = 86_400_000
/** Quien estudia: con perfil y, si es menor de 14, con permiso de un adulto. */
function alumna(c: Context) {
  const p = exigirPersona(c)
  const f = uno<{ autorizado: number }>('SELECT autorizado FROM perfiles WHERE cuenta_id = ?', p.id)
  if (f && !f.autorizado) throw prohibido('Falta la autorización de un adulto.')
  return p
}
const publica = (t: { id: number; frente: string; opciones: string }) => ({ id: t.id, frente: t.frente, opciones: JSON.parse(t.opciones) })
function responder(cuenta: number, id: string, tarjeta: number, respuesta: string, hecha: number) {
  const t = uno<{ dorso: string }>('SELECT dorso FROM tarjetas WHERE id = ?', tarjeta)
  if (!t) throw noExiste('La tarjeta')
  const m = uno<{ dias: number; proxima: number }>('SELECT dias, proxima FROM memoria WHERE cuenta_id = ? AND tarjeta_id = ?', cuenta, tarjeta)
  const correcta = t.dorso.trim().toLowerCase() === respuesta.trim().toLowerCase()
  const dias = correcta ? (m ? Math.max(m.dias, 1) * 2.5 : 1) : 0.01
  if (!correr('INSERT INTO respuestas (id, cuenta_id, tarjeta_id, correcta, antes, hecha) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', id, cuenta, tarjeta, correcta, m ? JSON.stringify(m) : null, hecha).cambios) return null
  const proxima = Date.now() + dias * DIA
  correr('INSERT INTO memoria VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET dias = excluded.dias, proxima = excluded.proxima', cuenta, tarjeta, dias, proxima)
  return { correcta, dorso: t.dorso, proxima: new Date(proxima).toISOString() }
}
interface Intento { id: number; prueba_id: number; cuenta_id: number; termina: number; estado: string; nota: number | null }
function intento(c: Context, admin = false): Intento {
  const p = exigirPersona(c)
  const i = uno<Intento>('SELECT * FROM intentos WHERE id = ?', c.req.param('id') ?? '')
  if (!i || (i.cuenta_id !== p.id && !(admin && p.rol === 'admin'))) throw noExiste('El intento')
  return i
}
function cerrar(i: Intento) {
  if (i.estado === 'terminado') return
  const nota = uno<{ n: number }>('SELECT coalesce(sum(p.puntos), 0) n FROM marcadas m JOIN preguntas p ON p.id = m.pregunta_id WHERE m.intento_id = ? AND m.opcion = p.correcta', i.id)!.n
  if (!correr("UPDATE intentos SET estado = 'terminado', nota = ? WHERE id = ? AND estado = 'en_curso'", nota, i.id).cambios) return
  if (nota >= 60) correr('INSERT INTO certificados (codigo, intento_id) VALUES (?, ?)', randomBytes(9).toString('base64url'), i.id)
}
const Titulo = z.string().min(1).max(200)
export function rutas(app: Hono) {
  app.post('/api/admin/cursos', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ titulo: Titulo, lecciones: z.array(z.strictObject({ titulo: Titulo, tarjetas: z.array(z.strictObject({ frente: Titulo, dorso: Titulo, opciones: z.array(Titulo).max(8).default([]) })).max(500) })).max(100) }))
    const id = transaccion(() => {
      const { id } = correr('INSERT INTO cursos (titulo) VALUES (?)', d.titulo)
      for (const l of d.lecciones) {
        const { id: lid } = correr('INSERT INTO lecciones (curso_id, titulo) VALUES (?, ?)', id, l.titulo)
        for (const t of l.tarjetas) correr('INSERT INTO tarjetas (leccion_id, frente, dorso, opciones) VALUES (?, ?, ?, ?)', lid, t.frente, t.dorso, JSON.stringify(t.opciones))
      }
      return id
    })
    return c.json({ id }, 201)
  })
  app.patch('/api/admin/cursos/:id', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ titulo: Titulo, version: z.int() }))
    if (!correr('UPDATE cursos SET titulo = ?, version = version + 1 WHERE id = ? AND version = ?', d.titulo, c.req.param('id'), d.version).cambios) throw conflicto('cambio_antes', 'Otra persona cambió el curso. Vuelve a abrirlo.')
    return c.json({ version: d.version + 1 })
  })
  app.delete('/api/admin/cursos/:id', (c) => {
    exigirAdmin(c)
    if (!correr('UPDATE cursos SET borrado = ? WHERE id = ? AND borrado IS NULL', Date.now(), c.req.param('id')).cambios) throw noExiste('El curso')
    anotar(c, 'borrar_curso', { id: c.req.param('id') })
    return c.json({ ok: true })
  })
  app.get('/api/cursos', (c) => {
    const { limite, desde } = pagina(c)
    return c.json({ cursos: todos('SELECT id, titulo FROM cursos WHERE borrado IS NULL LIMIT ? OFFSET ?', limite, desde) })
  })
  app.get('/api/cursos/:id', (c) => {
    const x = uno<{ id: number }>('SELECT id, titulo, version FROM cursos WHERE id = ? AND borrado IS NULL', c.req.param('id'))
    if (!x) throw noExiste('El curso')
    const ts = todos<{ id: number; leccion_id: number; frente: string; opciones: string }>('SELECT t.id, t.leccion_id, t.frente, t.opciones FROM tarjetas t JOIN lecciones l ON l.id = t.leccion_id WHERE l.curso_id = ?', x.id)
    return c.json({ ...x, lecciones: todos<{ id: number; titulo: string }>('SELECT id, titulo FROM lecciones WHERE curso_id = ?', x.id).map((l) => ({ ...l, tarjetas: ts.filter((t) => t.leccion_id === l.id).map(publica) })) })
  })
  app.post('/api/perfil', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ nacimiento: z.iso.date(), emailAdulto: z.email().optional() }))
    const menor = Date.now() - Date.parse(d.nacimiento) < 14 * 365.25 * DIA
    if (menor && (!d.emailAdulto || d.emailAdulto.toLowerCase() === p.email)) throw new ErrorApp(400, 'requiere_adulto', 'Necesitamos el correo de tu mamá, papá o tutor.', { emailAdulto: 'Es necesario.' })
    const permiso = menor ? randomBytes(24).toString('base64url') : null
    transaccion(() => {
      correr('INSERT INTO perfiles VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', p.id, d.nacimiento, !menor, permiso)
      if (menor) enviarCorreo(d.emailAdulto!, 'Autoriza a tu hija o hijo', `Para autorizarlo entra aquí: ${config.url}/autorizar?token=${permiso}`)
    })
    return c.json({ autorizado: !menor }, 201)
  })
  app.post('/api/consentimiento', async (c) => {
    const { token } = await validar(c, z.strictObject({ token: z.string().min(10).max(200) }))
    if (!correr('UPDATE perfiles SET autorizado = 1, permiso = NULL WHERE permiso = ?', token).cambios) throw new ErrorApp(400, 'enlace_vencido', 'El enlace ya se usó.')
    return c.json({ ok: true })
  })
  app.get('/api/repaso', (c) => {
    const p = alumna(c)
    return c.json({ tarjetas: todos<{ id: number; frente: string; opciones: string }>('SELECT t.id, t.frente, t.opciones FROM tarjetas t JOIN lecciones l ON l.id = t.leccion_id JOIN cursos k ON k.id = l.curso_id LEFT JOIN memoria m ON m.tarjeta_id = t.id AND m.cuenta_id = ? WHERE k.borrado IS NULL AND (m.proxima IS NULL OR m.proxima <= ?) ORDER BY m.proxima LIMIT 50', p.id, Date.now()).map(publica) })
  })
  app.post('/api/repaso/deshacer', (c) => {
    const p = alumna(c)
    transaccion(() => {
      const r = uno<{ n: number; tarjeta_id: number; antes: string | null }>('SELECT n, tarjeta_id, antes FROM respuestas WHERE cuenta_id = ? ORDER BY n DESC LIMIT 1', p.id)
      if (!r) throw conflicto('nada_que_deshacer', 'No hay nada que deshacer.')
      correr('DELETE FROM respuestas WHERE n = ?', r.n)
      if (r.antes) {
        const m = JSON.parse(r.antes)
        correr('UPDATE memoria SET dias = ?, proxima = ? WHERE cuenta_id = ? AND tarjeta_id = ?', m.dias, m.proxima, p.id, r.tarjeta_id)
      } else correr('DELETE FROM memoria WHERE cuenta_id = ? AND tarjeta_id = ?', p.id, r.tarjeta_id)
    })
    return c.json({ ok: true })
  })
  app.post('/api/repaso/:id', async (c) => {
    const p = alumna(c)
    const d = await validar(c, z.strictObject({ respuesta: z.string().max(500) }))
    return c.json(transaccion(() => responder(p.id, randomBytes(12).toString('hex'), Number(c.req.param('id')), d.respuesta, Date.now())!))
  })
  app.post('/api/sincronizar', async (c) => {
    const p = alumna(c)
    const d = await validar(c, z.strictObject({ respuestas: z.array(z.strictObject({ id: z.uuid(), tarjetaId: z.int(), respuesta: z.string().max(500), hecha: z.iso.datetime() })).max(500) }))
    return c.json(transaccion(() => {
      const aplicadas = d.respuestas.filter((r) => responder(p.id, r.id, r.tarjetaId, r.respuesta, Date.parse(r.hecha))).length
      return { aplicadas, total: uno<{ n: number }>('SELECT count(*) n FROM respuestas WHERE cuenta_id = ?', p.id)!.n }
    }))
  })
  app.post('/api/lecciones/:id/completar', (c) => {
    const p = alumna(c)
    if (!uno('SELECT 1 FROM lecciones WHERE id = ?', c.req.param('id'))) throw noExiste('La lección')
    correr('INSERT INTO completadas VALUES (?, ?, ?) ON CONFLICT DO NOTHING', p.id, c.req.param('id'), Date.now())
    return c.json({ ok: true })
  })
  app.get('/api/progreso', (c) => {
    const p = alumna(c)
    return c.json({ respondidas: uno<{ n: number }>('SELECT count(*) n FROM respuestas WHERE cuenta_id = ?', p.id)!.n, completadas: todos<{ leccionId: number; fecha: number }>('SELECT leccion_id leccionId, fecha FROM completadas WHERE cuenta_id = ?', p.id).map((x) => ({ ...x, fecha: new Date(x.fecha).toISOString() })) })
  })
  app.post('/api/admin/pruebas', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ titulo: Titulo, minutos: z.int().min(1).max(600), preguntas: z.array(z.strictObject({ texto: Titulo, opciones: z.array(Titulo), correcta: Titulo, puntos: z.int().positive() })) }))
    return c.json(transaccion(() => {
      const { id } = correr('INSERT INTO pruebas (titulo, minutos) VALUES (?, ?)', d.titulo, d.minutos)
      for (const q of d.preguntas) correr('INSERT INTO preguntas (prueba_id, texto, opciones, correcta, puntos) VALUES (?, ?, ?, ?, ?)', id, q.texto, JSON.stringify(q.opciones), q.correcta, q.puntos)
      return { id }
    }), 201)
  })
  app.post('/api/pruebas/:id/empezar', (c) => {
    const p = alumna(c)
    const x = uno<{ id: number; minutos: number }>('SELECT id, minutos FROM pruebas WHERE id = ?', c.req.param('id'))
    if (!x) throw noExiste('La prueba')
    const termina = Date.now() + x.minutos * 60_000
    const { id } = correr('INSERT INTO intentos (prueba_id, cuenta_id, termina) VALUES (?, ?, ?)', x.id, p.id, termina)
    return c.json({ intentoId: id, termina: new Date(termina).toISOString(), preguntas: todos<{ id: number; texto: string; opciones: string }>('SELECT id, texto, opciones FROM preguntas WHERE prueba_id = ?', x.id).map((q) => ({ ...q, opciones: JSON.parse(q.opciones) })) }, 201)
  })
  app.post('/api/intentos/:id/responder', async (c) => {
    const i = intento(c)
    const d = await validar(c, z.strictObject({ preguntaId: z.int(), opcion: z.string().max(200) }))
    if (i.termina < Date.now()) cerrar(i)
    if (i.estado !== 'en_curso' || i.termina < Date.now()) throw conflicto('tiempo_terminado', 'El tiempo de la prueba ya terminó.')
    if (!uno('SELECT 1 FROM preguntas WHERE id = ? AND prueba_id = ?', d.preguntaId, i.prueba_id)) throw noExiste('La pregunta')
    correr('INSERT INTO marcadas VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET opcion = excluded.opcion', i.id, d.preguntaId, d.opcion)
    return c.json({ ok: true })
  })
  const ver = (id: number) => {
    const i = uno<Intento>('SELECT * FROM intentos WHERE id = ?', id)!
    return { id, estado: i.estado, nota: i.nota, certificado: uno<{ codigo: string }>('SELECT codigo FROM certificados WHERE intento_id = ?', id)?.codigo, historial: todos('SELECT antes, despues, motivo, hora FROM notas WHERE intento_id = ? ORDER BY id', id) }
  }
  app.post('/api/intentos/:id/terminar', (c) => {
    const i = intento(c)
    transaccion(() => cerrar(i))
    return c.json(ver(i.id))
  })
  app.get('/api/intentos/:id', (c) => c.json(ver(intento(c, true).id)))
  app.patch('/api/admin/intentos/:id/nota', async (c) => {
    const ad = exigirAdmin(c)
    const d = await validar(c, z.strictObject({ nota: z.int().min(0).max(100), motivo: z.string().min(3).max(500) }))
    const i = intento(c, true)
    transaccion(() => {
      correr('INSERT INTO notas (intento_id, antes, despues, motivo, por, hora) VALUES (?, ?, ?, ?, ?, ?)', i.id, i.nota, d.nota, d.motivo, ad.id, Date.now())
      correr('UPDATE intentos SET nota = ? WHERE id = ?', d.nota, i.id)
      anotar(c, 'cambiar_nota', { intento: i.id })
    })
    return c.json(ver(i.id))
  })
  app.get('/api/certificados/:codigo', (c) => {
    const x = uno<{ anulado: string | null; nombre: string; prueba: string }>('SELECT k.anulado, u.nombre, p.titulo prueba FROM certificados k JOIN intentos i ON i.id = k.intento_id JOIN cuentas u ON u.id = i.cuenta_id JOIN pruebas p ON p.id = i.prueba_id WHERE k.codigo = ?', c.req.param('codigo'))
    if (!x) throw noExiste('El certificado')
    return c.json({ valido: !x.anulado, nombre: x.nombre, prueba: x.prueba })
  })
  app.post('/api/admin/certificados/:codigo/anular', async (c) => {
    exigirAdmin(c)
    const d = await validar(c, z.strictObject({ motivo: z.string().min(3).max(500) }))
    if (!correr('UPDATE certificados SET anulado = ? WHERE codigo = ?', d.motivo, c.req.param('codigo')).cambios) throw noExiste('El certificado')
    return c.json({ ok: true })
  })
  app.post('/api/partidas', async (c) => {
    const p = alumna(c)
    const d = await validar(c, z.strictObject({ puntos: z.int().min(0), segundos: z.int().min(1).max(60) }))
    if (d.puntos > d.segundos * 20) throw new ErrorApp(400, 'puntaje_imposible', 'Ese puntaje no es posible.')
    correr('INSERT INTO partidas (cuenta_id, puntos) VALUES (?, ?)', p.id, d.puntos)
    return c.json({ ok: true }, 201)
  })
  app.get('/api/ranking', (c) => {
    alumna(c)
    return c.json({ ranking: todos('SELECT u.nombre, max(x.puntos) puntos FROM partidas x JOIN cuentas u ON u.id = x.cuenta_id GROUP BY u.id ORDER BY puntos DESC LIMIT 20') })
  })
}
