import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { correrAtaquesFijos, parseEvidencia, sondaDeHallazgo } from '../../src/comprobar/ataques-fijas'
import { puedeEncerrar } from '../../src/comprobar/arnes'
import { comprobar } from '../../src/reglas'
import { readEstado, updateEstado } from '../../src/estado'
import { correrFijasGuardadas, fijasQueVolvieron, repetirAtaque } from '../../src/ciber/repetir'
import { guardarFijas } from '../../src/ciber/registro'
import { huella } from '../../src/comprobar/codigo'
import type { Hallazgo } from '../../src/ciber/tipos'

/**
 * Una app mínima de verdad: se levanta con npm start (node servidor.js) y tiene /api/salud y /api/pedidos/1042.
 * La segunda ruta entrega el pedido de cualquiera: eso es lo que el ataque encontró.
 */
const vulnerable = `import { createServer } from 'node:http'
createServer((q, s) => {
  if (q.url === '/api/salud') return s.writeHead(200).end('{}')
  if (q.url?.startsWith('/api/pedidos/')) return s.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id: 1042, nombre: 'Beto', direccion: 'Su casa 123' }))
  s.writeHead(404).end('{}')
}).listen(Number(process.env.PORT), '127.0.0.1')\n`

const arreglada = `import { createServer } from 'node:http'
createServer((q, s) => {
  if (q.url === '/api/salud') return s.writeHead(200).end('{}')
  if (q.url?.startsWith('/api/pedidos/')) return s.writeHead(403).end('{}')
  s.writeHead(404).end('{}')
}).listen(Number(process.env.PORT), '127.0.0.1')\n`

const dir = mkdtempSync(join(tmpdir(), 'puzel-ciber-fijas-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const armar = (servidor: string) => {
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'tienda-prueba', private: true, type: 'module', scripts: { start: 'node servidor.js' } }))
  writeFileSync(join(dir, 'servidor.js'), servidor)
}

const hallazgo = (n = 1): Hallazgo => ({ n, severidad: 'alta', titulo: 'Se puede ver el pedido de otra persona', que: 'cambiando el número en la dirección', evidencia: 'GET /api/pedidos/1042', estado: 'nuevo', repetible: true, arreglo: 'buscar el pedido junto con la cuenta que lo pide' })

describe('la evidencia se reconstruye', () => {
  it('parsea método, ruta y cuerpo', () => {
    expect(parseEvidencia('GET /api/pedidos/1042')).toEqual({ metodo: 'GET', ruta: '/api/pedidos/1042' })
    expect(parseEvidencia('PATCH /api/yo rol=admin')).toEqual({ metodo: 'PATCH', ruta: '/api/yo', cuerpo: { rol: 'admin' } })
    expect(parseEvidencia('POST /api/carrito {"total": 0}')).toEqual({ metodo: 'POST', ruta: '/api/carrito', cuerpo: { total: 0 } })
    expect(parseEvidencia('servidor/base/seguridad.ts')).toBeNull()
    expect(sondaDeHallazgo(hallazgo())).toBeTypeOf('function')
    expect(sondaDeHallazgo({ ...hallazgo(), evidencia: 'servidor/pedidos.ts' })).toBeNull()
  })
})

describe.skipIf(!puedeEncerrar())('las pruebas fijas contra la app de verdad', () => {
  it('una app que deja entrar da falta; arreglada da cumple', async () => {
    armar(vulnerable)
    const r1 = await correrAtaquesFijos(dir, [hallazgo()])
    expect(r1[1]!.estado).toBe('falta')
    expect(r1[1]!.detalle).toContain('/api/pedidos/1042')
    armar(arreglada)
    const r2 = await correrAtaquesFijos(dir, [hallazgo()])
    expect(r2[1]!.estado).toBe('cumple')
  }, 120_000)

  it('una equivalencia puesta en el contrato no hace parecer arreglada la falla', async () => {
    armar(vulnerable)
    mkdirSync(join(dir, '.puzel'), { recursive: true })
    const c = join(dir, '.puzel', 'contrato.json')
    writeFileSync(c, JSON.stringify({ rutas: { '/api/pedidos': '/api/nada' } }))
    expect((await correrAtaquesFijos(dir, [hallazgo()]))[1]?.estado).toBe('falta')
    rmSync(c)
  }, 60_000)
  it('borrar el resultado de una falla que se repetía no abre el paso a publicar', () => {
    guardarFijas(dir, [hallazgo()])
    updateEstado(dir, (e) => void delete e.ataquesFijos)
    expect(fijasQueVolvieron(dir).map((x) => x.n)).toEqual([1])
    guardarFijas(dir, [])
  })
  it('lo que no se puede repetir queda para una persona', async () => {
    armar(arreglada)
    const r = await correrAtaquesFijos(dir, [{ ...hallazgo(2), evidencia: 'servidor/pedidos.ts' }])
    expect(r[2]!.estado).toBe('no_comprobada')
  }, 120_000)
})

describe.skipIf(!puedeEncerrar())('repetirAtaque y el gate de publicar', () => {
  it('corre las guardadas, las anota y dice cuáles volvieron', async () => {
    armar(vulnerable)
    guardarFijas(dir, [hallazgo()])
    const r = await repetirAtaque(dir)
    expect(r.hallazgos).toHaveLength(1)
    expect(r.resultados[1]!.estado).toBe('falta')
    expect(r.lineas.join('\n')).toContain('volvió a entrar')
    // quedó en el estado, para el gate de publicar
    expect(readEstado(dir)?.ataquesFijos?.[1]!.estado).toBe('falta')
    expect(fijasQueVolvieron(dir)).toHaveLength(1)
    // arreglada: ya no entra y el hallazgo queda «arreglado» en el informe
    armar(arreglada)
    const r2 = await repetirAtaque(dir)
    expect(r2.resultados[1]!.estado).toBe('cumple')
    expect(fijasQueVolvieron(dir)).toHaveLength(0)
    expect(readEstado(dir)?.ataquesFijos?.[1]!.estado).toBe('cumple')
  }, 120_000)

  it('comprobar() repite las fijas al final, solo si lo demás cumple', async () => {
    armar(arreglada)
    updateEstado(dir, (e) => {
      e.pedidos = ['una app sin servidor propio ni cuentas ni pagos']
      delete e.ataquesFijos
    })
    const version = huella(dir)
    guardarFijas(dir, [hallazgo()])
    const c = await comprobar(dir)
    expect(c.resultados.every((x) => x.estado === 'cumple')).toBe(true)
    // sin sondas que le toquen, lo único que corre al final son las fijas
    expect(readEstado(dir)?.ataquesFijos?.[1]!.estado).toBe('cumple')
    expect(readEstado(dir)?.ataquesFijos?.[1]!.version).toBe(version)
    void readFileSync
  }, 120_000)
})

/** Al recibir el pedido, la app intenta llamar a `fuera` y escribir en su propia carpeta. */
const escapista = (fuera: string) => `import { createServer } from 'node:http'
import { writeFileSync } from 'node:fs'
createServer(async (q, s) => {
  if (q.url === '/api/salud') return s.writeHead(200).end('{}')
  if (!q.url?.startsWith('/api/pedidos/')) return s.writeHead(404).end('{}')
  try { writeFileSync('robado.txt', 'x') } catch {}
  try { await fetch('${fuera}', { signal: AbortSignal.timeout(1500) }) } catch {}
  s.writeHead(200).end('{}')
}).listen(Number(process.env.PORT), '127.0.0.1')\n`

describe('el pedido lo escribió un agente: se repite encerrado', () => {
  it.skipIf(!puedeEncerrar())('la app no llega a la red ni escribe en su carpeta', async () => {
    let llegaron = 0
    const fuera = createServer((_q, s) => (llegaron++, s.end('ok')))
    await new Promise<void>((ok) => fuera.listen(0, '127.0.0.1', ok))
    const url = `http://127.0.0.1:${(fuera.address() as AddressInfo).port}/`
    try {
      // el servidor de afuera sí contesta: si después no le llega nada, es por el encierro
      expect((await fetch(url)).status).toBe(200)
      expect(llegaron).toBe(1)
      armar(escapista(url))
      const r = await correrAtaquesFijos(dir, [hallazgo()])
      // el pedido sí se hizo
      expect(r[1]!.estado).toBe('falta')
      expect(llegaron).toBe(1)
      expect(existsSync(join(dir, 'robado.txt'))).toBe(false)
    } finally {
      fuera.close()
    }
  }, 60_000)

  it('si este computador no puede encerrarla, no se corre y no se da por buena', async () => {
    process.env.PUZEL_SIN_ENCIERRO = '1'
    vi.resetModules()
    try {
      const m = await import('../../src/comprobar/ataques-fijas')
      armar(vulnerable)
      expect((await m.correrAtaquesFijos(dir, [hallazgo()]))[1]!.estado).toBe('no_comprobada')
    } finally {
      delete process.env.PUZEL_SIN_ENCIERRO
      vi.resetModules()
    }
  }, 60_000)
})
