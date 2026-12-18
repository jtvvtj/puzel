/** Las rutas de tu app. Lo genérico (cuentas, errores, límites, cola, correos…) ya está en servidor/base: úsalo. */
import type { Hono } from 'hono'

export function rutas(app: Hono) {
  app.get('/api/hola', (c) => c.json({ hola: 'mundo' }))
}
