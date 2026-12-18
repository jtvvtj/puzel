/** Servidor de una app de celular de referencia (la app está en movil/). */
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { exigirPersona } from './base/cuentas.ts'
import { correr, migrar, todos, transaccion } from './base/db.ts'
import { uno } from './base/db.ts'
import { ErrorApp, conflicto, validar } from './base/errores.ts'
import { llamar } from './base/externo.ts'

migrar('movil_1', `
  CREATE TABLE notas (id INTEGER PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, operacion TEXT NOT NULL, texto TEXT NOT NULL, UNIQUE (cuenta_id, operacion));
  CREATE TABLE compras (token TEXT PRIMARY KEY, cuenta_id INTEGER NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, producto TEXT NOT NULL, hora INTEGER NOT NULL);
  CREATE INDEX compras_cuenta ON compras (cuenta_id);`)
const numeros = (v: string) => v.split('.').map((x) => Number.parseInt(x, 10) || 0)
function vieja(c: Context): boolean {
  const [v, m] = [c.req.header('x-version-app'), process.env.VERSION_MINIMA]
  if (!v || !m) return false
  const [a, b] = [numeros(v), numeros(m)]
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) < (b[i] ?? 0)
  return false
}
const PLAY = () => `${process.env.SERVICIOS_URL}/play`
export function rutas(app: Hono) {
  app.use('/api/movil/*', async (c, next) => {
    if (vieja(c)) throw new ErrorApp(426, 'actualiza_la_app', 'Hay una versión nueva. Actualiza la app para continuar.')
    await next()
  })
  app.get('/api/movil/inicio', (c) => c.json({ versionMinima: process.env.VERSION_MINIMA ?? null }))
  app.post('/api/movil/sincronizar', async (c) => {
    const p = exigirPersona(c)
    const { operaciones } = await validar(c, z.strictObject({ operaciones: z.array(z.strictObject({ id: z.uuid(), tipo: z.literal('nota'), datos: z.strictObject({ texto: z.string().min(1).max(5000) }) })).max(200) }))
    const aplicadas = transaccion(() => operaciones.filter((o) => correr('INSERT INTO notas (cuenta_id, operacion, texto) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', p.id, o.id, o.datos.texto).cambios).length)
    return c.json({ aplicadas, recibidas: operaciones.map((o) => o.id) })
  })
  app.get('/api/notas', (c) => c.json({ notas: todos('SELECT id, texto FROM notas WHERE cuenta_id = ? ORDER BY id DESC LIMIT 100', exigirPersona(c).id) }))
  app.post('/api/compras/google', async (c) => {
    const p = exigirPersona(c)
    const d = await validar(c, z.strictObject({ producto: z.string().min(1).max(60), token: z.string().min(1).max(500) }))
    const ruta = `${PLAY()}/compras/${encodeURIComponent(d.token)}`
    const r = await llamar(ruta, z.object({ estado: z.string(), producto: z.string().optional() }))
    if (r.estado !== 'comprado' || r.producto !== d.producto) throw new ErrorApp(402, 'compra_invalida', 'No pudimos comprobar esa compra con Google.')
    correr('INSERT INTO compras VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING', d.token, p.id, d.producto, Date.now())
    if (uno<{ c: number }>('SELECT cuenta_id c FROM compras WHERE token = ?', d.token)!.c !== p.id) throw conflicto('compra_usada', 'Esa compra ya es de otra cuenta.')
    await llamar(`${ruta}/confirmar`, z.unknown(), { metodo: 'POST', cuerpo: {}, llave: d.token })
    return c.json({ premium: true }, 201)
  })
  app.get('/api/mi-plan', (c) => c.json({ premium: !!uno("SELECT 1 FROM compras WHERE cuenta_id = ? AND producto = 'premium'", exigirPersona(c).id) }))
}
