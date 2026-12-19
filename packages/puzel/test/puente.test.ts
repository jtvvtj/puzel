import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { App, puedeEncerrar, Servicios, VETADOS } from '../src/comprobar/arnes'

it.skipIf(!puedeEncerrar())('la vista previa llega al navegador y a los servicios, y a nada más', async () => {
  const d = mkdtempSync(join(tmpdir(), 'puzel-puente-test-'))
  const studio = createServer((_q, r) => r.end('studio')).listen(0, '127.0.0.1')
  await new Promise((ok) => studio.once('listening', ok))
  const puertoStudio = (studio.address() as AddressInfo).port
  writeFileSync(join(d, 'package.json'), JSON.stringify({ type: 'module', scripts: { start: 'node app.js' } }))
  writeFileSync(
    join(d, 'app.js'),
    `import { createServer } from 'node:http'; import { writeFileSync } from 'node:fs'
const prueba = async (f) => { try { await f(); return 'si' } catch { return 'no' } }
createServer(async (q, r) => {
  if (q.url === '/api/salud') return r.end('ok')
  r.end(JSON.stringify({
    studio: await prueba(() => fetch('http://127.0.0.1:${puertoStudio}')),
    correo: await prueba(() => fetch(process.env.CORREO_URL, { method: 'POST', body: JSON.stringify({ para: 'a@a.cl', asunto: 'x', texto: 'y' }) })),
    carpeta: await prueba(() => writeFileSync('opencode.json', 'malo')),
    datos: await prueba(() => writeFileSync(process.env.DB_PATH, 'x')),
  }))
}).listen(process.env.PORT, '127.0.0.1')`,
  )
  const serv = await new Servicios().abrir()
  const datos = join(d, '.puzel', 'vista')
  mkdirSync(datos, { recursive: true })
  const app = new App(d, serv, {}, { datos } as App)
  app.aislada = true
  try {
    await app.iniciar()
    const r = await fetch(`${app.url}/`)
    expect(await r.json()).toEqual({ studio: 'no', correo: 'si', carpeta: 'no', datos: 'si' })
    expect(serv.correos).toHaveLength(1)
    expect(existsSync(join(d, 'opencode.json'))).toBe(false)
    // muchas a la vez, como una página con varios archivos
    const n = await Promise.all(Array.from({ length: 60 }, () => fetch(`${app.url}/api/salud`).then((x) => x.text())))
    expect(n.every((x) => x === 'ok')).toBe(true)
  } finally {
    await app.detener()
    serv.cerrar()
    studio.close()
  }
}, 40_000)
it('ningún puerto que fetch se niega a abrir se usa para probar', async () => {
  for (const p of VETADOS) await expect(fetch(`http://127.0.0.1:${p}`).catch((e) => e.cause?.message)).resolves.toBe('bad port')
})
