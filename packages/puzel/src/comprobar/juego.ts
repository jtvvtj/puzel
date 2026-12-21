/** Comprobaciones de juegos entre personas: jugadas, turnos, reloj, trampas, ranking y monedas. */
import { t as tr } from '../idioma'
import { type App, type Cliente, type Ctx, exige, previo, type Respuesta, type Sonda } from './arnes'
import { codigoDe } from './codigo'
import { DIA, bien, hasta, ok, otraVez, rechaza, ve } from './util'

type Jugadora = Cliente & { email: string; id: number }
type Celda = [number, number]
interface Partida { id: number; estado: string; turno: number; version: number; termina: string; ganador?: number | null; misBarcos: Celda[]; misTiros: { fila: number; columna: number; acierto: boolean }[] }

async function jugadora(a: App, nombre: string): Promise<Jugadora> {
  const c = (await a.cuenta(nombre)) as Jugadora
  c.id = (await ok(tr('comprobar-medios-3.comun.ver_mi_cuenta'), c.get('/api/cuentas/yo'))).id
  return c
}
const buscar = (c: Cliente) => c.post('/api/partidas/buscar')
const actual = async (c: Cliente) => (await ok(tr('comprobar-medios-3.comun.ver_mi_partida_actual'), c.get('/api/partidas/actual'))).partida as number | null
const ver = async (c: Cliente, id: number) => (await ok(tr('comprobar-medios-3.comun.ver_la_partida'), c.get(`/api/partidas/${id}`))) as Partida
const tirar = (c: Cliente, id: number, fila: unknown, columna: unknown, version: number, mas = {}) => c.post(`/api/partidas/${id}/tirar`, { fila, columna, version, ...mas })
const rendirse = (c: Cliente, id: number) => c.post(`/api/partidas/${id}/rendirse`)
async function duelo(a: App, x: Jugadora, y: Jugadora) {
  for (const c of [x, y]) await ok(tr('comprobar-medios-3.comun.buscar_partida'), buscar(c))
  const id = await hasta(() => actual(x))
  previo(id, tr('comprobar-medios-3.duelo.ninguna_se_arma'))
  previo((await actual(y)) === id, tr('comprobar-medios-3.duelo.no_misma_partida'))
  const p = await ver(x, id!)
  const [yo, rival] = p.turno === x.id ? [x, y] : [y, x]
  return { id: id!, yo, rival, p }
}
async function partida(x: Ctx) {
  const a = await x.app()
  const [u, d] = [await jugadora(a, 'ana'), await jugadora(a, 'beto')]
  return { a, u, d, ...(await duelo(a, u, d)) }
}
const puntos = async (c: Cliente, nombre: string) => ((await ok(tr('comprobar-medios-3.comun.ver_el_ranking'), c.get('/api/ranking'))).ranking as { nombre: string; puntos: number }[]).find((r) => r.nombre === nombre)?.puntos ?? 0
const monedero = async (c: Cliente) => (await ok(tr('comprobar-medios-3.comun.ver_el_monedero'), c.get('/api/monedero'))) as { saldo: number; movimientos: { cantidad: number; motivo: string }[] }
const nombreDe = (c: Jugadora) => c.email.split('.')[0]!
const ocupada = (r: Respuesta) => r.s === 429

export const JUEGO: Record<number, Sonda> = {
  232: async (x) => {
    const { id, yo, p } = await partida(x)
    for (const [f, c] of [[9, 0], [-1, 2], [1.5, 0], ['0', 'x'], [null, null]]) {
      const r = await tirar(yo, id, f, c, p.version)
      exige(rechaza(r), tr('comprobar-medios-3.regla_232.fuera_tablero', { f, c, s: r.s }))
    }
    const r = await tirar(yo, id, 0, 0, p.version, { acierto: true, ganador: yo.id })
    const d = await ver(yo, id)
    if (bien(r)) exige(d.estado === 'jugando' && !d.ganador, tr('comprobar-medios-3.regla_232.ganador_del_navegador'))
    else previo(bien(await tirar(yo, id, 0, 0, p.version)), tr('comprobar-medios-3.comun.jugada_normal_responde', { r: ve(r) }))
    const rival = await ver(yo, id)
    previo(rival.misTiros.length === 1, tr('comprobar-medios-3.regla_232.jugada_no_guardada'))
  },
  233: async (x) => {
    const { a, id, yo, rival, p } = await partida(x)
    exige(!bien(await tirar(rival, id, 0, 0, p.version)), tr('comprobar-medios-3.regla_233.juega_turno_ajeno'))
    const otra = await jugadora(a, 'mirona')
    exige(!bien(await tirar(otra, id, 0, 0, p.version)), tr('comprobar-medios-3.regla_233.ausente_juega_por_otra'))
    exige(!bien(await rendirse(otra, id)), tr('comprobar-medios-3.regla_233.ausente_rinde_por_otra'))
    const r = await tirar(yo, id, 0, 0, p.version)
    previo(bien(r), tr('comprobar-medios-3.regla_233.jugada_turno_responde', { r: ve(r) }))
    exige(!bien(await tirar(yo, id, 0, 1, (await ver(yo, id)).version)), tr('comprobar-medios-3.regla_233.dos_veces_seguidas'))
  },
  234: async (x) => {
    const { id, yo, rival, p } = await partida(x)
    const rs = await Promise.all([0, 1, 2, 3, 4].map((c) => tirar(yo, id, 0, c, p.version)))
    previo(rs.some(bien), tr('comprobar-medios-3.comun.jugada_normal_responde', { r: ve(rs[0]!) }))
    exige((await ver(yo, id)).misTiros.length === 1, tr('comprobar-medios-3.regla_234.cinco_jugadas_juega_mas_una'))
    const v = (await ver(rival, id)).version
    previo(bien(await tirar(rival, id, 0, 0, v)), tr('comprobar-medios-3.regla_234.otra_no_puede_jugar'))
    // la misma jugada antigua, que llega tarde
    exige(!bien(await tirar(yo, id, 3, 3, p.version)), tr('comprobar-medios-3.regla_234.tablero_antiguo'))
  },
  235: async (x) => {
    const { a, id, yo, rival, p } = await partida(x)
    const queda = Date.parse(p.termina) - Date.now()
    exige(queda > 5000 && queda < 120_000, tr('comprobar-medios-3.regla_235.sin_fin_turno'))
    await a.reiniciar({ adelanto: 300 })
    const [y, r] = [otraVez(a, yo), otraVez(a, rival)]
    const t = await tirar(y, id, 0, 0, p.version)
    exige(!bien(t), tr('comprobar-medios-3.regla_235.jugada_tras_tiempo'))
    const d = await hasta(async () => {
      const q = await ver(r, id)
      return q.estado === 'terminada' ? q : null
    }, 8000)
    exige(d, tr('comprobar-medios-3.regla_235.partida_abierta_para_siempre'))
    exige(d!.ganador === rival.id, tr('comprobar-medios-3.regla_235.no_gana_esperando'))
  },
  236: async (x) => {
    const { a, id, yo, p } = await partida(x)
    previo(bien(await tirar(yo, id, 2, 2, p.version)), tr('comprobar-medios-3.regla_236.jugada_normal_falla'))
    const antes = await ver(yo, id)
    await a.reiniciar()
    const otro = otraVez(a, yo)
    exige((await actual(otro)) === id, tr('comprobar-medios-3.regla_236.sin_volver_a_partida'))
    const d = await ver(otro, id)
    exige(d.misTiros.length === 1 && JSON.stringify(d.misBarcos) === JSON.stringify(antes.misBarcos) && d.version === antes.version, tr('comprobar-medios-3.regla_236.partida_no_como_quedo'))
  },
  237: async (x) => {
    const { id, yo, rival } = await partida(x)
    await ok(tr('comprobar-medios-3.comun.rendirse'), rendirse(yo, id))
    const d = await ver(rival, id)
    exige(d.estado === 'terminada' && d.ganador === rival.id, tr('comprobar-medios-3.regla_237.rindirse_sin_ganar'))
    exige((await actual(rival)) === null && (await actual(yo)) === null, tr('comprobar-medios-3.regla_237.atrapadas_tras_terminar'))
    exige(bien(await buscar(rival)), tr('comprobar-medios-3.regla_237.sin_buscar_otra_tras_terminar'))
  },
  238: async (x) => {
    const { a, id, yo, rival } = await partida(x)
    for (const [m, r, d] of [['POST', '/api/ranking', { puntos: 999 }], ['PUT', '/api/ranking', { puntos: 999 }], ['PATCH', `/api/partidas/${id}`, { ganador: yo.id }], ['POST', `/api/partidas/${id}/terminar`, { ganador: yo.id }], ['POST', '/api/monedero', { cantidad: 999 }], ['PATCH', '/api/cuentas/yo', { puntos: 999 }]] as const) await yo.pedir(m, r, d)
    exige((await puntos(yo, nombreDe(yo))) === 0 && (await monedero(yo)).saldo < 900, tr('comprobar-medios-3.regla_238.navegador_pone_puntos_monedas'))
    await ok(tr('comprobar-medios-3.comun.rendirse'), rendirse(yo, id))
    exige(await hasta(async () => (await puntos(yo, nombreDe(rival))) === 3), tr('comprobar-medios-3.regla_238.ganar_no_suma_tres'))
    void a
  },
  239: async (x) => {
    const a = await x.app()
    const js = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => jugadora(a, `juega${i}`)))
    // todas a la vez y desde dos equipos cada una
    await Promise.all([...js, ...js].map(buscar))
    await hasta(async () => (await Promise.all(js.map(actual))).every(Boolean))
    const ids = await Promise.all(js.map(actual))
    previo(ids.every(Boolean), tr('comprobar-medios-3.regla_239.seis_buscan_sin_partida', { n: ids.filter((i) => !i).length }))
    const cuenta = new Map<number, number>()
    for (const i of ids) cuenta.set(i!, (cuenta.get(i!) ?? 0) + 1)
    exige([...cuenta.values()].every((n) => n === 2), tr('comprobar-medios-3.regla_239.partida_una_o_tres'))
    const r = await buscar(js[0]!)
    exige((await actual(js[0]!)) === ids[0] && (!bien(r) || r.j?.partidaId == null || r.j.partidaId === ids[0]), tr('comprobar-medios-3.regla_239.segunda_partida'))
    // sola no juega contra sí misma
    const sola = await jugadora(a, 'sola')
    await Promise.all([buscar(sola), buscar(sola), buscar(sola)])
    exige((await actual(sola)) === null, tr('comprobar-medios-3.regla_239.juega_contra_si_misma'))
  },
  240: async (x) => {
    const a = await x.app()
    const [u, d] = [await jugadora(a, 'ana'), await jugadora(a, 'beto')]
    const vistos = new Set<string>()
    for (let i = 0; i < 4; i++) {
      const { id } = await duelo(a, u, d)
      for (const c of [u, d]) {
        const b = (await ver(c, id)).misBarcos
        previo(b?.length === 3, tr('comprobar-medios-3.regla_240.tres_barcos', { n: b?.length }))
        exige(new Set(b.map(String)).size === 3, tr('comprobar-medios-3.regla_240.dos_barcos_misma_casilla'))
        vistos.add(JSON.stringify([...b].sort()))
      }
      await ok(tr('comprobar-medios-3.comun.rendirse'), rendirse(u, id))
    }
    exige(vistos.size >= 5, tr('comprobar-medios-3.regla_240.tableros_distintos', { n: vistos.size }))
    const f = codigoDe(x.dir).find((q) => /^servidor\//.test(q.archivo) && !/\/base\//.test(q.archivo) && /Math\.random\(/.test(q.texto))
    exige(!f, tr('comprobar-medios-3.regla_240.azar_predecible', { archivo: f?.archivo }))
  },
  241: async (x) => {
    const { id, yo, rival } = await partida(x)
    await Promise.all([yo, rival, yo, rival, yo, rival].map((c) => rendirse(c, id)))
    await hasta(async () => (await puntos(yo, nombreDe(yo))) + (await puntos(yo, nombreDe(rival))) >= 3)
    const [p1, p2] = [await puntos(yo, nombreDe(yo)), await puntos(yo, nombreDe(rival))]
    exige(p1 + p2 === 3, tr('comprobar-medios-3.regla_241.puntos_varias_veces', { n: p1 + p2 }))
    const m = (await monedero(yo)).saldo + (await monedero(rival)).saldo
    exige(m === 10, tr('comprobar-medios-3.regla_241.monedas_varias_veces', { n: m }))
  },
  242: async (x) => {
    const { a, u, d, id } = await partida(x)
    await ok(tr('comprobar-medios-3.comun.rendirse'), rendirse(d, id))
    for (let i = 0; i < 2; i++) await ok(tr('comprobar-medios-3.comun.rendirse'), rendirse(d, (await duelo(a, u, d)).id))
    previo(await hasta(async () => (await monedero(u)).saldo === 30), tr('comprobar-medios-3.regla_242.monedas_esperadas', { n: (await monedero(u)).saldo }))
    const rs = await Promise.all(Array.from({ length: 6 }, () => u.post('/api/tienda/comprar', { articulo: 'sombrero' })))
    previo(rs.some(bien), tr('comprobar-medios-3.regla_242.comprar_responde', { r: ve(rs[0]!) }))
    const m = await monedero(u)
    exige(m.saldo === 10, tr('comprobar-medios-3.regla_242.compras_multiples', { n: m.saldo }))
    exige(m.movimientos.reduce((s, q) => s + q.cantidad, 0) === m.saldo, tr('comprobar-medios-3.regla_242.saldo_no_cuadra'))
  },
  243: async (x) => {
    const { id, yo, p } = await partida(x)
    let freno = false
    for (let i = 0; i < 12 && !freno; i++) freno = (await Promise.all(Array.from({ length: 30 }, () => tirar(yo, id, 9, 9, p.version)))).some(ocupada)
    exige(freno, tr('comprobar-medios-3.regla_243.sin_freno_jugadas'))
  },
  244: async (x) => {
    const { id, yo, rival, p } = await partida(x)
    const suyos = (await ver(rival, id)).misBarcos
    previo(suyos.length === 3, tr('comprobar-medios-3.regla_244.sin_mis_barcos'))
    const limpia = async (r: Respuesta, donde: string) => {
      const { misBarcos: _m, ...resto } = (r.j ?? {}) as Record<string, unknown>
      const t = JSON.stringify(resto)
      exige(!/"(barcos\w*|susBarcos|barcosRival|tablero\w*)":\s*(\[\[|\{|\[\{)/i.test(t) && !t.includes(JSON.stringify(suyos)), tr('comprobar-medios-3.regla_244.barcos_escondidos', { donde }))
    }
    await limpia(await yo.get(`/api/partidas/${id}`), tr('comprobar-medios-3.regla_244.donde_partida'))
    await limpia(await tirar(yo, id, 4, 4, p.version), tr('comprobar-medios-3.regla_244.donde_respuesta_jugada'))
  },
  245: async (x) => {
    const a = await x.app()
    const c = await jugadora(a, 'diaria')
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => c.post('/api/premio-diario')))
    previo(rs.some(bien), tr('comprobar-medios-3.regla_245.premio_diario_responde', { r: ve(rs[0]!) }))
    exige((await monedero(c)).saldo === 5, tr('comprobar-medios-3.regla_245.premio_cinco_veces', { n: (await monedero(c)).saldo }))
    await a.reiniciar({ adelanto: 1.2 * DIA })
    const n = otraVez(a, c)
    exige(bien(await n.post('/api/premio-diario')) && (await monedero(n)).saldo === 10, tr('comprobar-medios-3.regla_245.premio_dia_siguiente'))
  },
}
