/** Arma la app: barreras, cuentas, salud, tus rutas (servidor/rutas.ts) y las páginas ya compiladas (dist/). */
import { existsSync, readFileSync } from 'node:fs'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { compress } from 'hono/compress'
import { abandonados, detenerCola, iniciarCola, ultimoLatido } from './cola.ts'
import { config } from './config.ts'
import { administracion, crearAdmin, cuentas, exigirAdmin } from './cuentas.ts'
import { db, uno } from './db.ts'
import { noExiste, responderError } from './errores.ts'
import { limpiarLlaves } from './idempotencia.ts'
import { metricas, registro } from './registro.ts'
import { programarRespaldos } from './respaldo.ts'
import { cabeceras, limite, mismoOrigen, solicitud, soloHttps, tamanoMaximo } from './seguridad.ts'

export async function iniciar(montar: (app: Hono) => void | Promise<void>) {
  const app = new Hono()
  app.onError(responderError)
  app.use(solicitud, cabeceras, soloHttps, compress())
  app.get('/api/salud', (c) => {
    const partes = { base: false, cola: Date.now() - ultimoLatido() < 30_000 }
    try {
      partes.base = !!uno('SELECT 1 bien')
    } catch {}
    const bien = partes.base && partes.cola
    return c.json({ bien, ...partes, trabajosAbandonados: partes.base ? abandonados() : null }, bien ? 200 : 503)
  })
  app.use('/api/*', limite('api', 1200, 60), tamanoMaximo())
  // los avisos de otros servicios no traen origen: se verifican con su firma
  app.use('/api/*', mismoOrigen)
  app.route('/api/cuentas', cuentas)
  app.route('/api/admin', administracion)
  app.get('/api/admin/metricas', (c) => {
    exigirAdmin(c)
    return c.json(Object.fromEntries(metricas))
  })
  await montar(app)
  app.all('/api/*', () => {
    throw noExiste('Esa dirección')
  })

  if (existsSync('dist/index.html')) {
    app.use('/assets/*', async (c, next) => {
      await next()
      if (c.res.ok) c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    })
    app.use(serveStatic({ root: './dist' }))
    const inicio = readFileSync('dist/index.html', 'utf8')
    app.get('*', (c) => (c.req.path.includes('.') ? c.notFound() : c.html(inicio)))
  }

  await crearAdmin()
  limpiarLlaves()
  programarRespaldos()
  iniciarCola()
  const servidor = serve({ fetch: app.fetch, port: config.puerto, hostname: config.anfitrion }, () => registro.info('lista', { puerto: config.puerto }))
  // al detener: deja de recibir, termina lo que está en curso y cierra la base
  let cerrando = false
  const cerrar = async () => {
    if (cerrando) return
    cerrando = true
    servidor.close()
    await detenerCola()
    db.close()
    process.exit(0)
  }
  process.on('SIGTERM', () => void cerrar())
  process.on('SIGINT', () => void cerrar())
  process.on('unhandledRejection', (e) => registro.error('promesa_sin_atender', { error: e }))
}
