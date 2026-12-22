import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Arranque } from '../src/arranque'
import { Encendido, faltaMotor } from '../src/motor'
import { ESPERAS, PLAZO, proximo, Reencendido } from '../src/reencendido'

/** Un reloj que solo avanza cuando se le dice. */
function banco(resulta: () => boolean | Promise<boolean> = () => true) {
  let t = 1_000_000
  let tareas: { cuando: number; f: () => void }[] = []
  const pasa: string[] = []
  const r = new Reencendido(
    { avisa: (n, de) => pasa.push(`avisa ${n}/${de}`), enciende: async () => (pasa.push('enciende'), resulta()), agotado: () => pasa.push('agotado') },
    {
      ahora: () => t,
      luego: (f, ms) => {
        const x = { cuando: t + ms, f }
        tareas.push(x)
        return () => void (tareas = tareas.filter((y) => y !== x))
      },
    },
  )
  const avanza = async (ms: number) => {
    t += ms
    const ya = tareas.filter((x) => x.cuando <= t)
    tareas = tareas.filter((x) => x.cuando > t)
    ya.forEach((x) => x.f())
    await new Promise((x) => setImmediate(x))
  }
  return { r, pasa, avanza, pendientes: () => tareas.length }
}

describe('cuándo se enciende de nuevo', () => {
  it('espera 2, 5 y 15 segundos, y después no insiste', () => {
    expect([[], [0], [0, 0], [0, 0, 0]].map((h) => proximo(h, 10)?.espera ?? null)).toEqual([2000, 5000, 15_000, null])
    expect(proximo([0, 0, 0], PLAZO)).toEqual({ intento: 1, espera: 2000 })
  })
  it('se corta una vez y vuelve', async () => {
    const b = banco()
    b.r.corte()
    expect(b.pasa).toEqual(['avisa 1/3'])
    await b.avanza(1999)
    expect(b.pasa).toEqual(['avisa 1/3'])
    await b.avanza(1)
    expect(b.pasa).toEqual(['avisa 1/3', 'enciende'])
    expect(b.pendientes()).toBe(0)
  })
  it('si nunca vuelve, se detiene al tercer intento', async () => {
    const b = banco(() => false)
    b.r.corte()
    for (const e of ESPERAS) await b.avanza(e)
    expect(b.pasa).toEqual(['avisa 1/3', 'enciende', 'avisa 2/3', 'enciende', 'avisa 3/3', 'enciende', 'agotado'])
    await b.avanza(PLAZO * 2)
    expect(b.pasa).toHaveLength(7)
    expect(b.pendientes()).toBe(0)
  })
  it('si vuelve y se corta otra vez, los intentos se suman', async () => {
    const b = banco()
    for (const e of ESPERAS) {
      b.r.corte()
      await b.avanza(e)
    }
    b.r.corte()
    expect(b.pasa.filter((x) => x === 'enciende')).toHaveLength(3)
    expect(b.pasa.at(-1)).toBe('agotado')
  })
  it('pasados 10 minutos vuelve a tener intentos', async () => {
    const b = banco()
    for (const e of ESPERAS) {
      b.r.corte()
      await b.avanza(e)
    }
    await b.avanza(PLAZO)
    b.r.corte()
    expect(b.pasa.at(-1)).toBe('avisa 1/3')
    await b.avanza(2000)
    expect(b.pasa.at(-1)).toBe('enciende')
  })
  it('un encendido que revienta cuenta como fallido', async () => {
    const b = banco(() => Promise.reject(new Error('x')))
    b.r.corte()
    await b.avanza(2000)
    expect(b.pasa.at(-1)).toBe('avisa 2/3')
  })
  it('se cierra Puzel a mitad de la espera: no enciende ni deja un reloj', async () => {
    const b = banco()
    b.r.corte()
    b.r.cierra()
    expect([b.pendientes(), b.r.esperando]).toEqual([0, false])
    b.r.corte()
    await b.avanza(PLAZO)
    expect(b.pasa).toEqual(['avisa 1/3'])
  })
  it('se cierra mientras un intento va en camino: si falla, no sigue', async () => {
    let falla = (_: boolean) => {}
    const b = banco(() => new Promise<boolean>((x) => (falla = x)))
    b.r.corte()
    await b.avanza(2000)
    b.r.cierra()
    falla(false)
    await b.avanza(PLAZO)
    expect(b.pasa).toEqual(['avisa 1/3', 'enciende'])
  })
  it('dos cortes seguidos no encienden dos', async () => {
    const b = banco()
    b.r.corte()
    b.r.corte()
    expect(b.pendientes()).toBe(1)
    await b.avanza(60_000)
    expect(b.pasa.filter((x) => x === 'enciende')).toHaveLength(1)
  })
  it('si la persona lo enciende a mano, lo pendiente se deja, y un corte después vuelve a contar', async () => {
    const b = banco()
    b.r.corte()
    b.r.cancela()
    await b.avanza(60_000)
    expect(b.pasa).toEqual(['avisa 1/3'])
    b.r.corte()
    expect(b.pendientes()).toBe(1)
  })
})

/** Un proceso de mentira: se maneja a mano lo que dice y cuándo sale. */
class Proceso extends EventEmitter {
  pid: number | undefined = 1
  stdin = new PassThrough()
  stdout = new PassThrough()
  stderr = new PassThrough()
  kill = vi.fn(() => (this.sale(), true))
  sale = () => void this.emit('exit', 0)
  /** al cerrarle la entrada, sale: como el motor de verdad */
  obediente() {
    this.stdin.resume().on('end', this.sale)
    return this
  }
  dice = (x: unknown) => void this.stdout.write(`${JSON.stringify(x)}\n`)
}
const LISTO = { puzel: 1, taller: { url: 'http://127.0.0.1:1', llave: 'a' }, studio: { url: 'http://127.0.0.1:2', llave: 'b' }, carpeta: '/x', distro: '', nodo: '', bin: '' }
function motores(antes?: () => Promise<void>) {
  const hechos: Proceso[] = []
  const seCayo = vi.fn()
  const lanza = vi.fn(() => (hechos.push(new Proceso().obediente()), hechos.at(-1)!))
  const m = new Encendido({ node: 'n', puzel: 'p' }, seCayo, undefined, antes, lanza as never)
  return { m, hechos, seCayo, lanza }
}
const nace = (x: { hechos: Proceso[] }, n = 1) => vi.waitFor(() => expect(x.hechos).toHaveLength(n))

describe('el motor', () => {
  beforeEach(() => void vi.stubGlobal('fetch', vi.fn(async () => new Response('ok'))))
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()))
  const anda = async () => {
    const x = motores()
    const p = x.m.enciende()
    await nace(x)
    x.hechos[0]!.dice(LISTO)
    expect(await p).toMatchObject({ carpeta: '/x' })
    return x
  }
  it('si se corta estando listo, avisa una vez y olvida las direcciones', async () => {
    const x = await anda()
    x.hechos[0]!.sale()
    expect(x.seCayo).toHaveBeenCalledTimes(1)
    expect(x.m.motor).toBeNull()
  })
  it('un corte pedido a propósito no avisa, y espera a que salga', async () => {
    const x = await anda()
    await x.m.apaga()
    expect(x.seCayo).not.toHaveBeenCalled()
    expect(x.m.motor).toBeNull()
    await expect(x.m.enciende()).rejects.toThrow()
    expect(x.lanza).toHaveBeenCalledTimes(1)
  })
  it('un arranque que falla no deja la promesa rechazada pegada, y el siguiente parte', async () => {
    const x = motores()
    const p = x.m.enciende()
    await nace(x)
    x.hechos[0]!.stderr.write('se rompió')
    await new Promise((y) => setImmediate(y))
    x.hechos[0]!.sale()
    await expect(p).rejects.toThrow('se rompió')
    expect(x.m.motor).toBeNull()
    expect(x.seCayo).not.toHaveBeenCalled()
    const q = x.m.enciende()
    await nace(x, 2)
    x.hechos[1]!.dice(LISTO)
    await expect(q).resolves.toMatchObject({ carpeta: '/x' })
  })
  it('si falla lo de antes (encender Linux en Mac), tampoco queda pegado', async () => {
    let mal = true
    const x = motores(async () => {
      if (mal) throw new Error('sin Linux')
    })
    await expect(x.m.enciende()).rejects.toThrow('sin Linux')
    expect(x.m.motor).toBeNull()
    mal = false
    void x.m.enciende()
    await nace(x)
  })
  it('el motor que dice un error se apaga y no cuenta como corte', async () => {
    const x = motores()
    const p = x.m.enciende()
    await nace(x)
    x.hechos[0]!.dice({ error: 'faltan las páginas' })
    await expect(p).rejects.toThrow('faltan las páginas')
    await vi.waitFor(() => expect(x.hechos[0]!.stdin.writableEnded).toBe(true))
    expect(x.seCayo).not.toHaveBeenCalled()
  })
  it('si sale mientras se espera que conteste, falla ese encendido y no cuenta como corte', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('cerrado'))))
    const x = motores()
    const p = x.m.enciende()
    await nace(x)
    x.hechos[0]!.dice(LISTO)
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
    x.hechos[0]!.sale()
    await expect(p).rejects.toThrow()
    expect(x.seCayo).not.toHaveBeenCalled()
  })
  it('apagarlo antes de que parta no deja que parta después', async () => {
    let sigue = () => {}
    const x = motores(() => new Promise<void>((y) => (sigue = y)))
    const p = x.m.enciende()
    await x.m.apaga()
    sigue()
    await expect(p).rejects.toThrow()
    expect(x.lanza).not.toHaveBeenCalled()
  })
  it('el que demora demasiado se apaga; si no hace caso, se corta; y el nuevo espera a que salga', async () => {
    vi.useFakeTimers()
    const sordo = new Proceso()
    const otro = new Proceso().obediente()
    const lanza = vi.fn().mockReturnValueOnce(sordo).mockReturnValueOnce(otro)
    const m = new Encendido({ node: 'n', puzel: 'p' }, () => {}, undefined, undefined, lanza as never)
    const p = m.enciende()
    const falla = expect(p).rejects.toThrow('demorando')
    await vi.advanceTimersByTimeAsync(60_000)
    await falla
    void m.enciende().catch(() => {})
    await vi.advanceTimersByTimeAsync(8000)
    expect([sordo.kill.mock.calls.length, lanza.mock.calls.length]).toEqual([0, 1])
    await vi.advanceTimersByTimeAsync(1000)
    expect([sordo.kill.mock.calls.length, lanza.mock.calls.length]).toEqual([1, 2])
    await m.apaga()
    expect(vi.getTimerCount()).toBe(0)
  })
})

it('la pantalla de arranque cuenta por qué se enciende de nuevo, y sigue la cuenta de fotos del arranque anterior', () => {
  const a = new Arranque({ version: '1', sistema: 'WSL', aviso: 'Se cortó', desde: 7 })
  a.empieza('revisar')
  expect(a.foto()).toMatchObject({ aviso: 'Se cortó', vez: 8 })
  a.falla({ simple: 'x' })
  expect(a.foto().aviso).toBeUndefined()
})

it('solo se instala de nuevo si lo que falta es del motor', () => {
  const d = { node: '/home/ana/.local/share/puzel/motor/0.7.1/node/bin/node', puzel: '/home/ana/.local/share/puzel/motor/0.7.1/packages/puzel/bin/puzel.mjs' }
  expect(faltaMotor(`env: ‘${d.node}’: No such file or directory`, d)).toBe(true)
  expect(faltaMotor(`env: '${d.node}': No existe el archivo o el directorio`, d)).toBe(true)
  expect(faltaMotor("ENOENT: no such file or directory, open '/home/ana/.local/share/puzel/motor/0.7.1/apps/studio/dist/index.html'", d)).toBe(true)
  // la configuración de la persona, y otras fallas
  expect(faltaMotor('bash: /home/ana/.cargo/env: No such file or directory', d)).toBe(false)
  expect(faltaMotor(`/home/ana/.cargo/env: No such file or directory ${d.node} se cerró`, d)).toBe(false)
  expect(faltaMotor("ENOENT: no such file or directory, open '/home/ana/Puzel/x.json'", d)).toBe(false)
  expect(faltaMotor('spawn wsl.exe ENOENT', d)).toBe(false)
})
