import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { revisarPantalla } from '../src/comprobar/pantalla'

it('ve lo que una persona vería mal, y la app no puede salir a otros lugares', async () => {
  // otro programa de este computador, que la app no debería poder tocar
  const visitas: string[] = []
  const otro = createServer((q, r) => (visitas.push(q.url ?? ''), r.writeHead(200, { 'access-control-allow-origin': '*' }).end('ok')))
  await new Promise<void>((ok) => otro.listen(0, '127.0.0.1', ok))
  const ajeno = `http://127.0.0.1:${(otro.address() as AddressInfo).port}`
  const d = mkdtempSync(join(tmpdir(), 'puzel-pantalla-'))
  mkdirSync(join(d, 'dist'))
  writeFileSync(join(d, 'dist', 'index.html'), `<!doctype html><html lang="es"><meta name="viewport" content="width=device-width"><body style="margin:0;font:16px sans-serif">
<h1 style="width:120px;font-size:40px;overflow-wrap:anywhere">Universitario</h1>
<p style="position:absolute;top:300px;left:10px;margin:0">Precio de la vela</p><p style="position:absolute;top:302px;left:14px;margin:0">Agregar al carrito</p>
<img src="/no-esta.html%" alt="Foto de la vela" width="50" height="50" style="position:absolute;top:500px">
<details style="position:absolute;top:400px"><summary>Más</summary><p style="position:absolute;top:0">Escondido uno</p><p style="position:absolute;top:0">Escondido dos</p></details>
<script>fetch('${ajeno}/robo').catch(()=>{});new Image().src='${ajeno}/imagen';try{new WebSocket('${ajeno.replace('http', 'ws')}/ws')}catch{}</script></body></html>`)
  const r = await revisarPantalla(d)
  const que = r.faltas.map((f) => f.que).join('\n')
  expect(que).toContain('la palabra «Universitario» queda partida')
  expect(que).toContain('los textos «Precio de la vela» y «Agregar al carrito» quedan encimados')
  expect(que).toContain('no carga la imagen «Foto de la vela»')
  expect(que).not.toContain('Escondido')
  expect(visitas).toEqual([])
  otro.close()
}, 60_000)
