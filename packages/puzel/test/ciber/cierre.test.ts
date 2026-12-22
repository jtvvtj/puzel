import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { lanzarAtaque, type LanzadorAgente, type OpcionesAtaque } from '../../src/ciber/enjambre'
import { agregarFijas, guardarInforme, leerFijas, leerInforme, pedirParar, tokenDominio } from '../../src/ciber/registro'
import { anotarFijas, descartarHallazgo } from '../../src/ciber/repetir'
import { correrAtaquesFijos, parseEvidencia } from '../../src/comprobar/ataques-fijas'
import { readEstado } from '../../src/estado'
import type { Hallazgo, PlanAtaque } from '../../src/ciber/tipos'

const base = mkdtempSync(join(tmpdir(), 'puzel-ciber-cierre-'))
afterAll(() => rmSync(base, { recursive: true, force: true }))
const nueva = () => mkdtempSync(join(base, 'app-'))
const dormir = (n: number) => new Promise((ok) => setTimeout(ok, n))
const plan = (x: Partial<PlanAtaque> = {}): PlanAtaque => ({ id: 'c1', creado: '', destino: 'copia', modelo: 'opencode-go/hy4-flash', agentes: 1, gastoUsd: 2, minutos: 5, autorizada: { cuando: '', version: '' }, ...x })
const h = (titulo: string, n = 1, x: Partial<Hallazgo> = {}): Hallazgo => ({ n, severidad: 'alta', titulo, que: '', evidencia: 'GET /api/x', estado: 'nuevo', ...x })
const r = (estado: 'falta' | 'cumple' | 'no_comprobada') => ({ estado, detalle: '', version: '', cumplio: false })

function mentira(o: { escribe?: (d: string) => void; gasto?: number; tarda?: number; termina?: number } = {}) {
  const visto = { nacieron: 0, matados: 0 }
  const lanzador: LanzadorAgente = async (_p, _t, d) => {
    if (o.tarda) await dormir(o.tarda)
    visto.nacieron++
    o.escribe?.(d)
    let fin = () => {}
    const espera = new Promise<void>((ok) => (fin = ok))
    if (o.termina) setTimeout(fin, o.termina)
    return { proceso: { matar: () => (visto.matados++, fin()) }, espera, gasto: () => o.gasto ?? 0 }
  }
  return { lanzador, visto }
}
const motor = (lanzador: LanzadorAgente, limpias: string[] = [], mas: Partial<OpcionesAtaque> = {}): OpcionesAtaque => ({
  lanzador, cada: 50,
  preparar: async (d) => ({ carpeta: d, limpiar: async () => void limpias.push('copia') }),
  levantar: async () => ({ url: 'http://127.0.0.1:1', puerto: 1, cuenta: null, cerrar: async () => void limpias.push('app') }),
  ...mas,
})

it('detener mientras un agente está naciendo también lo corta', async () => {
  const { lanzador, visto } = mentira({ tarda: 400 })
  const v = lanzarAtaque(nueva(), plan(), motor(lanzador))
  await dormir(200)
  v.parar()
  expect((await v.hecho).estado).toBe('cortado')
  expect(visto).toEqual({ nacieron: 1, matados: 1 })
}, 5000)

it('pedir parar mientras se prepara la copia no lanza a nadie y limpia', async () => {
  const d = nueva(), limpias: string[] = [], { lanzador, visto } = mentira()
  const v = lanzarAtaque(d, plan(), motor(lanzador, limpias, { preparar: async (c) => (await dormir(300), { carpeta: c, limpiar: async () => void limpias.push('copia') }) }))
  await dormir(100)
  pedirParar(d)
  expect((await v.hecho).estado).toBe('cortado')
  expect(visto.nacieron).toBe(0)
  expect(limpias).toEqual(['app', 'copia'])
}, 5000)

it('un modelo gratis con tope 0 no se frena; uno de pago se frena por lo cobrado de verdad', async () => {
  const gratis = await lanzarAtaque(nueva(), plan({ modelo: 'opencode/x-free', gastoUsd: 0 }), motor(mentira({ termina: 250 }).lanzador)).hecho
  expect(gratis).toMatchObject({ estado: 'termino', gastoUsdAprox: 0 })
  const caro = await lanzarAtaque(nueva(), plan(), motor(mentira({ gasto: 2.4 }).lanzador)).hecho
  expect(caro).toMatchObject({ estado: 'freno_tope', gastoUsdAprox: 2.4, gastoReal: true })
}, 8000)

it('archivos mal formados de un agente no rompen el ataque ni dejan la copia abierta', async () => {
  const limpias: string[] = []
  const { lanzador } = mentira({ termina: 200, escribe: (d) => (writeFileSync(join(d, 'hallazgos.json'), '{"a":1}'), writeFileSync(join(d, 'intentos.jsonl'), 'null\n[1]\n"x"\n')) })
  expect((await lanzarAtaque(nueva(), plan(), motor(lanzador, limpias)).hecho).estado).toBe('termino')
  expect(limpias).toEqual(['app', 'copia'])
}, 5000)

it('al terminar comprueba lo que dijeron los agentes: solo lo que se repite puede darse por arreglado', async () => {
  const d = nueva()
  const { lanzador } = mentira({ termina: 200, escribe: (x) => writeFileSync(join(x, 'hallazgos.json'), JSON.stringify([h('real'), h('inventado', 2, { evidencia: 'GET /api/y' })])) })
  await lanzarAtaque(d, plan(), motor(lanzador, [], { comprobar: async (_d, hs) => Object.fromEntries(hs.map((x) => [x.n, r(x.titulo === 'real' ? 'falta' : 'cumple')])) })).hecho
  expect(leerInforme(d, 'c1')!.hallazgos.map((x) => [x.titulo, x.repetible])).toEqual([['real', true], ['inventado', false]])
  expect(leerFijas(d).map((x) => !!x.repetible)).toEqual([true, false])
  expect(readEstado(d)!.ataquesFijos![1]!.estado).toBe('falta')
}, 5000)

it('un segundo ataque suma pruebas sin cambiar el número de las anteriores; «no se pudo» no borra una falla', () => {
  const d = nueva()
  agregarFijas(d, [h('uno')])
  agregarFijas(d, [h('dos'), h('uno')])
  expect(leerFijas(d).map((x) => [x.n, x.titulo])).toEqual([[1, 'uno'], [2, 'dos']])
  anotarFijas(d, { 1: r('falta'), 2: r('falta') })
  anotarFijas(d, { 1: r('no_comprobada'), 2: r('cumple') })
  expect(readEstado(d)!.ataquesFijos![1]!.estado).toBe('falta')
  expect(readEstado(d)!.ataquesFijos![2]!.estado).toBe('cumple')
  // la persona decide que no era una falla: deja de frenar
  guardarInforme(d, { id: 'c1', hallazgos: [h('uno')] } as never)
  descartarHallazgo(d, h('uno'))
  expect(Object.keys(readEstado(d)!.ataquesFijos!)).toEqual(['2'])
  expect(leerInforme(d, 'c1')!.hallazgos[0]!.estado).toBe('descartado')
})

it('sin haberla visto fallar antes, una prueba no da nada por arreglado', async () => {
  const d = nueva()
  writeFileSync(join(d, 'package.json'), JSON.stringify({ name: 'x', private: true, type: 'module', scripts: { start: 'node s.js' } }))
  writeFileSync(join(d, 's.js'), "import { createServer } from 'node:http'\ncreateServer((q, s) => s.writeHead(q.url === '/api/salud' ? 200 : q.url === '/api/cuentas/registro' ? Number(500) : 404).end('{}')).listen(Number(process.env.PORT), '127.0.0.1')\n")
  // registro que falla con 500: hay cuentas, pero no se pudo probar con una
  const x = await correrAtaquesFijos(d, [h('a'), h('b', 2, { repetible: true })])
  expect([x[1]!.estado, x[2]!.estado]).toEqual(['no_comprobada', 'no_comprobada'])
}, 60_000)

it('el código del dominio no cambia y una evidencia no puede apuntar a otro sitio', () => {
  const d = nueva()
  expect(tokenDominio(d, 'a.cl')).toBe(tokenDominio(d, 'a.cl'))
  expect(tokenDominio(d, 'a.cl')).not.toBe(tokenDominio(d, 'b.cl'))
  for (const e of ['GET http://otro.cl/x', 'GET //otro.cl', 'GET /\\otro.cl', 'GET @otro.cl']) expect(parseEvidencia(e)).toBeNull()
})
