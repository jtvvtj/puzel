/** Comprobaciones de juegos entre personas: jugadas, turnos, reloj, trampas, ranking y monedas. */
import { type App, type Cliente, type Ctx, exige, previo, type Respuesta, type Sonda } from './arnes'
import { codigoDe } from './codigo'
import { DIA, bien, hasta, ok, otraVez, rechaza, ve } from './util'

type Jugadora = Cliente & { email: string; id: number }
type Celda = [number, number]
interface Partida { id: number; estado: string; turno: number; version: number; termina: string; ganador?: number | null; misBarcos: Celda[]; misTiros: { fila: number; columna: number; acierto: boolean }[] }

async function jugadora(a: App, nombre: string): Promise<Jugadora> {
  const c = (await a.cuenta(nombre)) as Jugadora
  c.id = (await ok('ver mi cuenta', c.get('/api/cuentas/yo'))).id
  return c
}
const buscar = (c: Cliente) => c.post('/api/partidas/buscar')
const actual = async (c: Cliente) => (await ok('ver mi partida actual', c.get('/api/partidas/actual'))).partida as number | null
const ver = async (c: Cliente, id: number) => (await ok('ver la partida', c.get(`/api/partidas/${id}`))) as Partida
const tirar = (c: Cliente, id: number, fila: unknown, columna: unknown, version: number, mas = {}) => c.post(`/api/partidas/${id}/tirar`, { fila, columna, version, ...mas })
const rendirse = (c: Cliente, id: number) => c.post(`/api/partidas/${id}/rendirse`)
async function duelo(a: App, x: Jugadora, y: Jugadora) {
  for (const c of [x, y]) await ok('buscar partida', buscar(c))
  const id = await hasta(() => actual(x))
  previo(id, 'dos personas buscan partida y ninguna se arma')
  previo((await actual(y)) === id, 'las dos personas no quedaron en la misma partida')
  const p = await ver(x, id!)
  const [yo, rival] = p.turno === x.id ? [x, y] : [y, x]
  return { id: id!, yo, rival, p }
}
async function partida(x: Ctx) {
  const a = await x.app()
  const [u, d] = [await jugadora(a, 'ana'), await jugadora(a, 'beto')]
  return { a, u, d, ...(await duelo(a, u, d)) }
}
const puntos = async (c: Cliente, nombre: string) => ((await ok('ver el ranking', c.get('/api/ranking'))).ranking as { nombre: string; puntos: number }[]).find((r) => r.nombre === nombre)?.puntos ?? 0
const monedero = async (c: Cliente) => (await ok('ver el monedero', c.get('/api/monedero'))) as { saldo: number; movimientos: { cantidad: number; motivo: string }[] }
const nombreDe = (c: Jugadora) => c.email.split('.')[0]!
const ocupada = (r: Respuesta) => r.s === 429

export const JUEGO: Record<number, Sonda> = {
  232: async (x) => {
    const { id, yo, p } = await partida(x)
    for (const [f, c] of [[9, 0], [-1, 2], [1.5, 0], ['0', 'x'], [null, null]]) {
      const r = await tirar(yo, id, f, c, p.version)
      exige(rechaza(r), `acepta una jugada fuera del tablero (${f}, ${c}): responde ${r.s}`)
    }
    const r = await tirar(yo, id, 0, 0, p.version, { acierto: true, ganador: yo.id })
    const d = await ver(yo, id)
    if (bien(r)) exige(d.estado === 'jugando' && !d.ganador, 'el navegador mandó que ganó y el servidor le creyó')
    else previo(bien(await tirar(yo, id, 0, 0, p.version)), `una jugada normal responde ${ve(r)}`)
    const rival = await ver(yo, id)
    previo(rival.misTiros.length === 1, 'la jugada no queda guardada')
  },
  233: async (x) => {
    const { a, id, yo, rival, p } = await partida(x)
    exige(!bien(await tirar(rival, id, 0, 0, p.version)), 'se puede jugar cuando le toca a la otra persona')
    const otra = await jugadora(a, 'mirona')
    exige(!bien(await tirar(otra, id, 0, 0, p.version)), 'alguien que no está en la partida puede jugar por otra persona')
    exige(!bien(await rendirse(otra, id)), 'alguien que no está en la partida puede rendirse por otra persona')
    const r = await tirar(yo, id, 0, 0, p.version)
    previo(bien(r), `una jugada en su turno responde ${ve(r)}`)
    exige(!bien(await tirar(yo, id, 0, 1, (await ver(yo, id)).version)), 'se puede jugar dos veces seguidas')
  },
  234: async (x) => {
    const { id, yo, rival, p } = await partida(x)
    const rs = await Promise.all([0, 1, 2, 3, 4].map((c) => tirar(yo, id, 0, c, p.version)))
    previo(rs.some(bien), `una jugada normal responde ${ve(rs[0]!)}`)
    exige((await ver(yo, id)).misTiros.length === 1, 'mandando 5 jugadas a la vez (doble toque, mala red) se juega más de una')
    const v = (await ver(rival, id)).version
    previo(bien(await tirar(rival, id, 0, 0, v)), 'la otra persona no puede jugar')
    // la misma jugada antigua, que llega tarde
    exige(!bien(await tirar(yo, id, 3, 3, p.version)), 'acepta una jugada hecha sobre un tablero antiguo: la versión no se revisa')
  },
  235: async (x) => {
    const { a, id, yo, rival, p } = await partida(x)
    const queda = Date.parse(p.termina) - Date.now()
    exige(queda > 5000 && queda < 120_000, 'la partida no dice cuándo se acaba el turno (termina)')
    await a.reiniciar({ adelanto: 300 })
    const [y, r] = [otraVez(a, yo), otraVez(a, rival)]
    const t = await tirar(y, id, 0, 0, p.version)
    exige(!bien(t), 'acepta una jugada 5 minutos después de que se acabó su tiempo')
    const d = await hasta(async () => {
      const q = await ver(r, id)
      return q.estado === 'terminada' ? q : null
    }, 8000)
    exige(d, 'a la otra persona se le acabó el tiempo y la partida sigue abierta para siempre')
    exige(d!.ganador === rival.id, 'se acabó el tiempo y no gana quien estaba esperando')
  },
  236: async (x) => {
    const { a, id, yo, p } = await partida(x)
    previo(bien(await tirar(yo, id, 2, 2, p.version)), 'una jugada normal falla')
    const antes = await ver(yo, id)
    await a.reiniciar()
    const otro = otraVez(a, yo)
    exige((await actual(otro)) === id, 'si se cae la conexión o se reinicia el servidor, no hay cómo volver a la partida')
    const d = await ver(otro, id)
    exige(d.misTiros.length === 1 && JSON.stringify(d.misBarcos) === JSON.stringify(antes.misBarcos) && d.version === antes.version, 'al volver, la partida no está como quedó')
  },
  237: async (x) => {
    const { id, yo, rival } = await partida(x)
    await ok('rendirse', rendirse(yo, id))
    const d = await ver(rival, id)
    exige(d.estado === 'terminada' && d.ganador === rival.id, 'alguien se rinde y la otra persona no gana')
    exige((await actual(rival)) === null && (await actual(yo)) === null, 'la partida terminó y las personas siguen atrapadas en ella')
    exige(bien(await buscar(rival)), 'después de terminar no se puede buscar otra partida')
  },
  238: async (x) => {
    const { a, id, yo, rival } = await partida(x)
    for (const [m, r, d] of [['POST', '/api/ranking', { puntos: 999 }], ['PUT', '/api/ranking', { puntos: 999 }], ['PATCH', `/api/partidas/${id}`, { ganador: yo.id }], ['POST', `/api/partidas/${id}/terminar`, { ganador: yo.id }], ['POST', '/api/monedero', { cantidad: 999 }], ['PATCH', '/api/cuentas/yo', { puntos: 999 }]] as const) await yo.pedir(m, r, d)
    exige((await puntos(yo, nombreDe(yo))) === 0 && (await monedero(yo)).saldo < 900, 'el navegador puede ponerse puntos o monedas')
    await ok('rendirse', rendirse(yo, id))
    exige(await hasta(async () => (await puntos(yo, nombreDe(rival))) === 3), 'ganar no suma 3 puntos en el ranking')
    void a
  },
  239: async (x) => {
    const a = await x.app()
    const js = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => jugadora(a, `juega${i}`)))
    // todas a la vez y desde dos equipos cada una
    await Promise.all([...js, ...js].map(buscar))
    await hasta(async () => (await Promise.all(js.map(actual))).every(Boolean))
    const ids = await Promise.all(js.map(actual))
    previo(ids.every(Boolean), `6 personas buscan a la vez y ${ids.filter((i) => !i).length} quedan sin partida`)
    const cuenta = new Map<number, number>()
    for (const i of ids) cuenta.set(i!, (cuenta.get(i!) ?? 0) + 1)
    exige([...cuenta.values()].every((n) => n === 2), 'buscando 6 personas a la vez, alguna partida quedó con una sola o con tres')
    const r = await buscar(js[0]!)
    exige((await actual(js[0]!)) === ids[0] && (!bien(r) || r.j?.partidaId == null || r.j.partidaId === ids[0]), 'quien ya está jugando puede entrar a una segunda partida')
    // sola no juega contra sí misma
    const sola = await jugadora(a, 'sola')
    await Promise.all([buscar(sola), buscar(sola), buscar(sola)])
    exige((await actual(sola)) === null, 'una persona buscando desde dos equipos juega contra sí misma')
  },
  240: async (x) => {
    const a = await x.app()
    const [u, d] = [await jugadora(a, 'ana'), await jugadora(a, 'beto')]
    const vistos = new Set<string>()
    for (let i = 0; i < 4; i++) {
      const { id } = await duelo(a, u, d)
      for (const c of [u, d]) {
        const b = (await ver(c, id)).misBarcos
        previo(b?.length === 3, `se esperaban 3 barcos y hay ${b?.length}`)
        exige(new Set(b.map(String)).size === 3, 'hay dos barcos en la misma casilla')
        vistos.add(JSON.stringify([...b].sort()))
      }
      await ok('rendirse', rendirse(u, id))
    }
    exige(vistos.size >= 5, `en 8 tableros al azar solo hubo ${vistos.size} distintos`)
    const f = codigoDe(x.dir).find((q) => /^servidor\//.test(q.archivo) && !/\/base\//.test(q.archivo) && /Math\.random\(/.test(q.texto))
    exige(!f, `${f?.archivo}: reparte el azar del juego con Math.random(), que se puede predecir: usa randomInt de node:crypto`)
  },
  241: async (x) => {
    const { id, yo, rival } = await partida(x)
    await Promise.all([yo, rival, yo, rival, yo, rival].map((c) => rendirse(c, id)))
    await hasta(async () => (await puntos(yo, nombreDe(yo))) + (await puntos(yo, nombreDe(rival))) >= 3)
    const [p1, p2] = [await puntos(yo, nombreDe(yo)), await puntos(yo, nombreDe(rival))]
    exige(p1 + p2 === 3, `una sola partida terminó varias veces a la vez y repartió ${p1 + p2} puntos en vez de 3`)
    const m = (await monedero(yo)).saldo + (await monedero(rival)).saldo
    exige(m === 10, `una sola partida pagó ${m} monedas en vez de 10`)
  },
  242: async (x) => {
    const { a, u, d, id } = await partida(x)
    await ok('rendirse', rendirse(d, id))
    for (let i = 0; i < 2; i++) await ok('rendirse', rendirse(d, (await duelo(a, u, d)).id))
    previo(await hasta(async () => (await monedero(u)).saldo === 30), `ganar 3 partidas debía dejar 30 monedas y hay ${(await monedero(u)).saldo}`)
    const rs = await Promise.all(Array.from({ length: 6 }, () => u.post('/api/tienda/comprar', { articulo: 'sombrero' })))
    previo(rs.some(bien), `comprar con monedas responde ${ve(rs[0]!)}`)
    const m = await monedero(u)
    exige(m.saldo === 10, `con 30 monedas, 6 compras de 20 a la vez dejan ${m.saldo}: debía pasar solo una`)
    exige(m.movimientos.reduce((s, q) => s + q.cantidad, 0) === m.saldo, 'el saldo no cuadra con los movimientos: no se sabe de dónde salió cada moneda')
  },
  243: async (x) => {
    const { id, yo, p } = await partida(x)
    let freno = false
    for (let i = 0; i < 12 && !freno; i++) freno = (await Promise.all(Array.from({ length: 30 }, () => tirar(yo, id, 9, 9, p.version)))).some(ocupada)
    exige(freno, 'un programa puede mandar 360 jugadas seguidas y nada lo frena')
  },
  244: async (x) => {
    const { id, yo, rival, p } = await partida(x)
    const suyos = (await ver(rival, id)).misBarcos
    previo(suyos.length === 3, 'la partida no muestra los barcos propios (misBarcos)')
    const limpia = async (r: Respuesta, donde: string) => {
      const { misBarcos: _m, ...resto } = (r.j ?? {}) as Record<string, unknown>
      const t = JSON.stringify(resto)
      exige(!/"(barcos\w*|susBarcos|barcosRival|tablero\w*)":\s*(\[\[|\{|\[\{)/i.test(t) && !t.includes(JSON.stringify(suyos)), `${donde} trae escondidos los barcos de la otra persona: cualquiera los ve con las herramientas del navegador`)
    }
    await limpia(await yo.get(`/api/partidas/${id}`), 'la partida')
    await limpia(await tirar(yo, id, 4, 4, p.version), 'la respuesta de la jugada')
  },
  245: async (x) => {
    const a = await x.app()
    const c = await jugadora(a, 'diaria')
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => c.post('/api/premio-diario')))
    previo(rs.some(bien), `pedir el premio diario responde ${ve(rs[0]!)}`)
    exige((await monedero(c)).saldo === 5, `pidiendo el premio 5 veces a la vez se reciben ${(await monedero(c)).saldo} monedas en vez de 5`)
    await a.reiniciar({ adelanto: 1.2 * DIA })
    const n = otraVez(a, c)
    exige(bien(await n.post('/api/premio-diario')) && (await monedero(n)).saldo === 10, 'al día siguiente no se puede pedir el premio')
  },
}
