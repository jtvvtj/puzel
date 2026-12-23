import { lookup } from 'node:dns/promises'
import { request } from 'node:http'
import { connect as conectarNet, createServer, type AddressInfo, type Socket } from 'node:net'
import { join } from 'node:path'
import { connect as conectarTls } from 'node:tls'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { abrirSalida, nombreServidor, servidorDelSaludo, type Salida } from '../../src/salida-red'

// sin internet: todo nombre «resuelve» a una dirección pública de mentira, y conectarse a ella llega a un servidor local
const falso = vi.hoisted(() => ({ puerto: 0, ip: '203.0.114.7', destinos: [] as string[] }))
vi.mock('node:dns/promises', async (de) => ({ ...(await de<typeof import('node:dns/promises')>()), lookup: vi.fn(async () => [{ address: falso.ip, family: 4 }]) }))
vi.mock('node:net', async (de) => {
  const net = await de<typeof import('node:net')>()
  const connect = (...a: unknown[]) => {
    const o = a[0] as { host?: string; port?: number }
    if (o?.port !== 443) return (net.connect as (...x: unknown[]) => Socket)(...a)
    falso.destinos.push(o.host!)
    return net.connect(falso.puerto, '127.0.0.1')
  }
  return { ...net, connect, default: { ...net, connect } }
})

/** Un saludo TLS de verdad, el que mandaría Node pidiendo ese nombre (o ninguno). */
const saludo = (servername?: string) =>
  new Promise<Buffer>((ok) => {
    const s = createServer((c) => c.once('data', (b: Buffer) => (ok(b), c.destroy(), s.close()))).listen(0, '127.0.0.1', () => {
      conectarTls({ host: '127.0.0.1', port: (s.address() as AddressInfo).port, servername, rejectUnauthorized: false }).on('error', () => {})
    })
  })

const llegado: Buffer[] = []
const destino = createServer((s) => s.on('error', () => {}).on('data', (b: Buffer) => (llegado.push(b), s.write('hola'))))
beforeAll(async () => {
  await new Promise<void>((ok) => destino.listen(0, '127.0.0.1', ok))
  falso.puerto = (destino.address() as AddressInfo).port
})
afterAll(() => void destino.close())
beforeEach(() => {
  llegado.length = falso.destinos.length = 0
  falso.ip = '203.0.114.7'
  vi.mocked(lookup).mockClear()
})

/** Pide un túnel, manda esos trozos y devuelve el código del proxy y lo que contestó el destino. */
const tunel = (salida: Salida, pedido: string, trozos: Buffer[] = []) =>
  new Promise<{ codigo: number; dicho: string }>((ok) => {
    request({ socketPath: join(salida.carpeta, 'red.sock'), method: 'CONNECT', path: pedido })
      .on('connect', async (r, s: Socket) => {
        let dicho = ''
        const fin = () => (s.destroy(), ok({ codigo: r.statusCode!, dicho }))
        s.on('error', () => {}).on('close', fin).on('data', (b) => ((dicho += b), fin()))
        if (r.statusCode !== 200) return fin()
        for (const t of trozos) {
          s.write(t)
          await new Promise((x) => setTimeout(x, 20))
        }
      })
      .end()
  })

it('un nombre de servidor: sin mayúsculas ni punto final, y nunca una dirección', () => {
  expect(nombreServidor('OpenCode.AI.')).toBe('opencode.ai')
  for (const x of ['127.0.0.1', '1.1.1.1', '::1', '[::1]', '0x7f.1', '2130706433', 'localhost', 'a..b', '-a.com', 'a_b.com', 'opencode.ai/x', 'opencode.ai\n', 'opencode.ai..', '']) expect(nombreServidor(x), x).toBeNull()
})

it('lee a quién nombra un saludo TLS, y desconfía de lo que no entiende', async () => {
  const b = await saludo('opencode.ai')
  expect(servidorDelSaludo(b)).toBe('opencode.ai')
  expect(servidorDelSaludo(b.subarray(0, 3))).toBe('falta')
  expect(servidorDelSaludo(b.subarray(0, 60))).toBe('falta')
  expect(servidorDelSaludo(Buffer.from('GET / HTTP/1.1\r\n\r\n'))).toBeNull()
  expect(servidorDelSaludo(await saludo())).toBeNull()
  // el mismo saludo con la extensión que esconde el nombre de verdad (ECH) en lugar de otra
  const ech = Buffer.from(b)
  let p = 9 + 2 + 32
  p += 1 + ech.readUInt8(p)
  p += 2 + ech.readUInt16BE(p)
  p += 1 + ech.readUInt8(p) + 2
  while (ech.readUInt16BE(p) === 0) p += 4 + ech.readUInt16BE(p + 2)
  ech.writeUInt16BE(0xfe0d, p)
  expect(servidorDelSaludo(ech)).toBeNull()
})

describe('la salida con `solo`', () => {
  it('rechaza cualquier otro destino sin preguntar por él en el DNS, y avisa', async () => {
    const cortados: string[] = []
    const s = await abrirSalida({ solo: ['OpenCode.ai'], alCortar: (x) => cortados.push(x) })
    const otros = ['robo-de-datos.example.com:443', 'evil.opencode.ai:443', 'opencode.ai.example.com:443', 'opencode.ai:8443', '1.1.1.1:443', '[2606:4700::1111]:443']
    for (const x of otros) expect((await tunel(s, x)).codigo, x).toBe(403)
    expect(lookup).not.toHaveBeenCalled()
    expect(falso.destinos).toEqual([])
    expect(cortados).toEqual(['robo-de-datos.example.com', 'evil.opencode.ai', 'opencode.ai.example.com', 'opencode.ai:8443', '1.1.1.1', '[2606:4700::1111]'])
    s.cerrar()
  })

  it('un pedido http común tampoco pasa, y lo raro se anota sin copiarlo', async () => {
    const cortados: string[] = []
    const s = await abrirSalida({ solo: ['opencode.ai'], alCortar: (x) => cortados.push(x) })
    const pedir = (path: string) => new Promise<number>((ok) => request({ socketPath: join(s.carpeta, 'red.sock'), path }, (r) => (r.resume(), ok(r.statusCode!))).end())
    expect(await pedir('http://example.com/?dato=secreto')).toBe(403)
    expect(await pedir('/{"t":"inventado"}')).toBe(403)
    expect(cortados).toEqual(['example.com', '?'])
    s.cerrar()
  })

  it('deja pasar al permitido, con mayúsculas, punto final o el saludo en trozos', async () => {
    const cortados: string[] = []
    const s = await abrirSalida({ solo: ['opencode.ai'], alCortar: (x) => cortados.push(x) })
    const b = await saludo('opencode.ai')
    expect(await tunel(s, 'OPENCODE.ai.:443', [b])).toEqual({ codigo: 200, dicho: 'hola' })
    expect(await tunel(s, 'opencode.ai:443', [b.subarray(0, 4), b.subarray(4, 80), b.subarray(80)])).toEqual({ codigo: 200, dicho: 'hola' })
    expect(Buffer.concat(llegado)).toEqual(Buffer.concat([b, b]))
    expect(falso.destinos).toEqual([falso.ip, falso.ip])
    expect(cortados).toEqual([])
    s.cerrar()
  })

  it('pedir al permitido y saludar a otro sitio de la misma dirección se corta, sin que llegue un byte', async () => {
    const cortados: string[] = []
    const s = await abrirSalida({ solo: ['opencode.ai'], alCortar: (x) => cortados.push(x) })
    expect(await tunel(s, 'opencode.ai:443', [await saludo('example.com')])).toEqual({ codigo: 200, dicho: '' })
    expect(await tunel(s, 'opencode.ai:443', [Buffer.from('GET / HTTP/1.1\r\nHost: example.com\r\n\r\n')])).toEqual({ codigo: 200, dicho: '' })
    expect(llegado).toEqual([])
    expect(cortados).toEqual(['example.com', '?'])
    s.cerrar()
  })

  it('aunque esté permitido, no llega a este computador ni a la red local', async () => {
    const s = await abrirSalida({ solo: ['opencode.ai'] })
    for (const ip of ['127.0.0.1', '192.168.1.1', '169.254.169.254']) {
      falso.ip = ip
      expect((await tunel(s, 'opencode.ai:443')).codigo, ip).toBe(403)
    }
    expect(falso.destinos).toEqual([])
    s.cerrar()
  })

  it('una lista vacía no deja llegar a ninguna parte, y una mal escrita no se acepta', async () => {
    const s = await abrirSalida({ solo: [] })
    expect((await tunel(s, 'opencode.ai:443')).codigo).toBe(403)
    s.cerrar()
    await expect(abrirSalida({ solo: ['1.1.1.1'] })).rejects.toThrow('1.1.1.1')
  })
})

it('al leer un correo corta lo que salió antes, y lo que estaba a punto de salir', async () => {
  let que: 'libre' | 'si' = 'libre'
  let espera = Promise.resolve()
  const s = await abrirSalida({ vigila: async () => (await espera, que) })
  const abrir = () =>
    new Promise<Socket & { cerrado?: boolean }>((ok) => {
      request({ socketPath: join(s.carpeta, 'red.sock'), method: 'CONNECT', path: 'antes.example:443' }).on('connect', (_r, c: Socket & { cerrado?: boolean }) => (c.on('error', () => {}).on('close', () => (c.cerrado = true)).resume(), ok(c))).end()
    })
  const viejo = await abrir()
  viejo.write('uno')
  await vi.waitFor(() => expect(Buffer.concat(llegado).toString()).toBe('uno'))
  // este preguntó antes y le contestan después del corte
  let suelta = () => {}
  espera = new Promise((ok) => (suelta = ok))
  const tarde = tunel(s, 'tarde.example:443')
  await new Promise((ok) => setTimeout(ok, 50))
  s.cortarLibres()
  suelta()
  expect((await tarde).codigo).toBe(403)
  await vi.waitFor(() => expect(viejo.cerrado).toBe(true))
  expect(falso.destinos).toHaveLength(1)
  // lo que la persona permitió después sigue
  que = 'si'
  const nuevo = await abrir()
  s.cortarLibres()
  await new Promise((ok) => setTimeout(ok, 50))
  expect(nuevo.cerrado).toBeUndefined()
  // y al cortar todo, tampoco queda lo permitido, ni lo que estaba por salir
  espera = new Promise((ok) => (suelta = ok))
  const otro = tunel(s, 'otro.example:443')
  await new Promise((ok) => setTimeout(ok, 50))
  s.cortarTodo()
  suelta()
  expect((await otro).codigo).toBe(403)
  await vi.waitFor(() => expect(nuevo.cerrado).toBe(true))
  s.cerrar()
})
it('sin `solo`, todo sigue igual: cualquier sitio público por https, sin mirar el saludo ni avisar', async () => {
  const cortados: string[] = []
  const s = await abrirSalida({ alCortar: (x) => cortados.push(x) })
  expect(await tunel(s, 'example.com:443', [Buffer.from('lo que sea')])).toEqual({ codigo: 200, dicho: 'hola' })
  expect((await tunel(s, 'example.com:80')).codigo).toBe(403)
  expect(cortados).toEqual([])
  s.cerrar()
  // el puerto de verdad queda cerrado
  await new Promise<void>((ok) => conectarNet(join(s.carpeta, 'red.sock')).on('error', () => ok()))
})
