/** Comprobaciones de reservas de horas y entradas con cupo. Las horas son de Chile (America/Santiago). */
import { t } from '../idioma'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { bien, hasta, ok, otraVez, rechaza, ve } from './util'

const ZONA = 'America/Santiago'
const local = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
const enDias = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(Date.now() + n * 86_400_000))
const TODOS = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [['09:00', '18:00']]]))

async function agenda(x: Ctx, d: { margen?: number; minutos?: number; anticipacionMinutos?: number; dias?: object; descansos?: string[][] } = {}) {
  const a = await x.app()
  const admin = await a.admin()
  await ok(t('comprobar-negocio.reservas.poner-horario'), admin.put('/api/admin/horario', { zona: ZONA, dias: d.dias ?? TODOS, descansos: d.descansos ?? [['13:00', '14:00']], anticipacionMinutos: d.anticipacionMinutos ?? 60 }))
  const { id } = await ok(t('comprobar-negocio.reservas.crear-servicio'), admin.post('/api/admin/servicios', { nombre: 'Corte', minutos: d.minutos ?? 30, precio: 12_000, margen: d.margen ?? 0 }))
  const fecha = enDias(5)
  const horas = async (q: Cliente = a.cliente(), f = fecha) => (await ok(t('comprobar-negocio.reservas.ver-horas'), q.get(`/api/servicios/${id}/horas?fecha=${f}`))).horas as string[]
  const libres = await horas()
  previo(Array.isArray(libres) && libres.length > 3 && !Number.isNaN(Date.parse(libres[0]!)), t('comprobar-negocio.reservas.horas-mal', { horas: JSON.stringify(libres)?.slice(0, 120) }))
  const reservar = (c: Cliente, inicio: string) => c.post('/api/reservas', { servicioId: id, inicio })
  return { a, admin, id, fecha, horas, libres, reservar }
}
async function evento(x: Ctx, cupos: number) {
  const a = await x.app()
  const admin = await a.admin()
  const { id } = await ok(t('comprobar-negocio.reservas.crear-evento'), admin.post('/api/admin/eventos', { nombre: 'Concierto', cupos, inicio: new Date(Date.now() + 20 * 86_400_000).toISOString() }))
  return { a, admin, id, entrada: (c: Cliente) => c.post(`/api/eventos/${id}/entradas`) }
}
const gente = (a: App, n: number) => Promise.all(Array.from({ length: n }, (_, i) => a.cuenta(`p${i}`)))

export const RESERVAS: Record<number, Sonda> = {
  142: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x, { minutos: 60 })
    const [ana, beto] = await gente(a, 2)
    await ok(t('comprobar-negocio.reservas.reservar'), reservar(ana!, libres[1]!))
    exige(!bien(await reservar(beto!, libres[1]!)), t('comprobar-negocio.reservas.dos-personas-misma-hora'))
    const media = new Date(Date.parse(libres[1]!) + 30 * 60_000).toISOString()
    exige(!bien(await reservar(beto!, media)), t('comprobar-negocio.reservas.reserva-a-medias'))
    exige(!(await horas()).includes(libres[1]!), t('comprobar-negocio.reservas.hora-reservada-libre'))
  },
  143: async (x) => {
    const { a, libres, reservar } = await agenda(x)
    const p = await gente(a, 6)
    const rs = await Promise.all(p.map((c) => reservar(c, libres[2]!)))
    const n = rs.filter(bien).length
    previo(n > 0 || rs.some((r) => r.s < 500), t('comprobar-negocio.reservas.reservar-responde', { r: ve(rs[0]!) }))
    exige(n === 1, t('comprobar-negocio.reservas.seis-reservan-hora', { n }))
    const doble = await Promise.all([1, 2, 3].map(() => reservar(p[0]!, libres[4]!)))
    exige(doble.filter(bien).length <= 1 || new Set(doble.filter(bien).map((r) => r.j?.id)).size === 1, t('comprobar-negocio.reservas.tocar-reservar-varias'))
  },
  144: async (x) => {
    const { a, id, libres, reservar } = await agenda(x)
    const [ana, beto] = await gente(a, 2)
    const r = await ana!.post('/api/apartados', { servicioId: id, inicio: libres[0]! })
    previo(bien(r), t('comprobar-negocio.reservas.apartar-hora', { r: ve(r) }))
    exige(!bien(await reservar(beto!, libres[0]!)), t('comprobar-negocio.reservas.otro-quita-hora-apartada'))
    exige(bien(await reservar(ana!, libres[0]!)), t('comprobar-negocio.reservas.no-reserva-su-hora'))
    const s = await ana!.post('/api/apartados', { servicioId: id, inicio: libres[3]! })
    previo(bien(s), t('comprobar-negocio.reservas.apartar-segunda-falla'))
    await a.reiniciar({ adelanto: 3600 })
    exige(bien(await reservar(otraVez(a, beto!), libres[3]!)), t('comprobar-negocio.reservas.hora-abandonada-bloqueada'))
  },
  145: async (x) => {
    const { a, entrada } = await evento(x, 3)
    const rs = await Promise.all((await gente(a, 8)).map((c) => entrada(c)))
    const n = rs.filter(bien).length
    previo(n > 0, t('comprobar-negocio.reservas.pedir-entrada-responde', { r: ve(rs[0]!) }))
    exige(n === 3, t('comprobar-negocio.reservas.cupos-entradas', { n }))
    exige(rs.every((r) => r.s < 500), t('comprobar-negocio.reservas.agotarse-error-interno'))
  },
  146: async (x) => {
    const { libres } = await agenda(x)
    const horasLocales = libres.map(local)
    exige(!horasLocales.some((h) => h >= '13:00' && h < '14:00'), t('comprobar-negocio.reservas.horas-descanso', { horas: horasLocales.filter((h) => h >= '13:00' && h < '14:00').join(', ') }))
    const { libres: largas } = await agenda(x, { minutos: 60 })
    exige(!largas.map(local).some((h) => h > '12:00' && h < '14:00'), t('comprobar-negocio.reservas.hora-cruza-descanso'))
    exige(!largas.map(local).some((h) => h > '17:00'), t('comprobar-negocio.reservas.hora-tras-cierre'))
  },
  147: async (x) => {
    const { a, libres, reservar, horas } = await agenda(x, { anticipacionMinutos: 120, dias: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [['00:00', '23:59']]])), descansos: [] })
    const c = await a.cuenta('apurada')
    const media = new Date(Math.ceil(Date.now() / 1_800_000) * 1_800_000)
    const pronto = new Date(media.getTime() + 1_800_000).toISOString()
    exige(!bien(await reservar(c, pronto)), t('comprobar-negocio.reservas.anticipacion-dos-horas'))
    exige(!bien(await reservar(c, new Date(Date.now() - 86_400_000).toISOString())), t('comprobar-negocio.reservas.reserva-ayer'))
    const hoy = [...(await horas(undefined, enDias(0))), ...(await horas(undefined, enDias(1)))]
    exige(!hoy.some((h) => Date.parse(h) < Date.now() + 115 * 60_000), t('comprobar-negocio.reservas.horas-muy-proximas'))
    await ok(t('comprobar-negocio.reservas.reservar-hora-normal'), reservar(c, libres[3]!))
  },
  148: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x, { minutos: 30, margen: 15 })
    const c = await a.cuenta('uno')
    const h = libres.find((y) => local(y) >= '10:00')!
    await ok(t('comprobar-negocio.reservas.reservar'), reservar(c, h))
    const fin = Date.parse(h) + 30 * 60_000
    const choca = (await horas()).filter((y) => Date.parse(y) < fin + 15 * 60_000 && Date.parse(y) + 30 * 60_000 > Date.parse(h) - 15 * 60_000)
    exige(!choca.length, t('comprobar-negocio.reservas.margen-entre-citas', { horas: choca.map(local).join(', '), hora: local(h) }))
    exige(!bien(await reservar(await a.cuenta('dos'), new Date(fin).toISOString())), t('comprobar-negocio.reservas.reserva-sin-margen'))
  },
  149: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x)
    const c = await a.cuenta('arrepentida')
    const r = await ok(t('comprobar-negocio.reservas.reservar'), reservar(c, libres[2]!))
    await ok(t('comprobar-negocio.reservas.cancelar'), c.post(`/api/reservas/${r.id}/cancelar`))
    exige((await horas()).includes(libres[2]!), t('comprobar-negocio.reservas.cancelar-no-libera'))
    await esperar(1200)
    const antes = a.serv.correos.length
    const otra = await a.cuenta('otra')
    await ok(t('comprobar-negocio.reservas.reservar-hora-liberada'), reservar(otra, libres[2]!))
    const s = await c.post(`/api/reservas/${r.id}/cancelar`)
    exige(s.s < 500, t('comprobar-negocio.reservas.cancelar-dos-error'))
    exige(!(await horas()).includes(libres[2]!), t('comprobar-negocio.reservas.cancelar-viejo-libera'))
    await esperar(1200)
    exige(!a.serv.correos.slice(antes).some((m) => m.para === c.email && /cancel/i.test(`${m.asunto} ${m.texto}`)), t('comprobar-negocio.reservas.cancelar-dos-avisos'))
  },
  150: async (x) => {
    const { libres } = await agenda(x)
    exige(libres.every((h) => /Z$|[+-]\d\d:\d\d$/.test(h)), t('comprobar-negocio.reservas.sin-zona-horaria', { hora: libres[0] }))
    exige(local(libres[0]!) === '09:00', t('comprobar-negocio.reservas.primera-hora', { hora: local(libres[0]!) }))
  },
  151: async (x) => {
    const { a, admin, entrada } = await evento(x, 5)
    const c = await a.cuenta('asistente')
    const { codigo } = await ok(t('comprobar-negocio.reservas.pedir-entrada'), entrada(c))
    previo(codigo, t('comprobar-negocio.reservas.entrada-sin-codigo'))
    const usar = () => admin.post(`/api/admin/entradas/${codigo}/usar`)
    const rs = await Promise.all([usar(), usar(), usar()])
    previo(rs.some(bien), t('comprobar-negocio.reservas.usar-entrada-valida', { r: ve(rs[0]!) }))
    exige(rs.filter(bien).length === 1, t('comprobar-negocio.reservas.entrada-tres-veces', { n: rs.filter(bien).length }))
    exige(!bien(await usar()), t('comprobar-negocio.reservas.entrada-usada-sirve'))
    exige(!bien(await c.post(`/api/admin/entradas/${codigo}/usar`)), t('comprobar-negocio.reservas.asistente-marca-usada'))
  },
  152: async (x) => {
    const { a, id, entrada } = await evento(x, 1)
    const [ana, beto, carla] = await gente(a, 3)
    const { codigo } = await ok(t('comprobar-negocio.reservas.pedir-entrada'), entrada(ana!))
    const e1 = await beto!.post(`/api/eventos/${id}/espera`)
    exige(bien(e1), t('comprobar-negocio.reservas.sin-lista-espera', { s: e1.s }))
    await ok(t('comprobar-negocio.reservas.entrar-espera'), carla!.post(`/api/eventos/${id}/espera`))
    const antes = a.serv.correos.length
    await ok(t('comprobar-negocio.reservas.cancelar-entrada'), ana!.post(`/api/entradas/${codigo}/cancelar`))
    const aviso = await hasta(() => a.serv.correos.slice(antes).find((m) => m.para === beto!.email))
    exige(aviso, t('comprobar-negocio.reservas.cupo-sin-aviso'))
    exige(!a.serv.correos.slice(antes).some((m) => m.para === carla!.email), t('comprobar-negocio.reservas.cupo-dos-personas'))
    exige(!bien(await entrada(carla!)), t('comprobar-negocio.reservas.mas-atras-cupo'))
    exige(bien(await entrada(beto!)), t('comprobar-negocio.reservas.no-toma-cupo'))
  },
  55: async (x) => {
    const { a, admin, libres, reservar } = await agenda(x)
    const c = await a.cuenta('estado')
    const r = await ok(t('comprobar-negocio.reservas.reservar'), reservar(c, libres[0]!))
    await ok(t('comprobar-negocio.reservas.cancelar'), c.post(`/api/reservas/${r.id}/cancelar`))
    const poner = (id: unknown, estado: string) => admin.post(`/api/admin/reservas/${id}/estado`, { estado })
    exige(!bien(await poner(r.id, 'atendida')), t('comprobar-negocio.reservas.cancelada-atendida'))
    exige(rechaza(await poner(r.id, 'cualquier-cosa')), t('comprobar-negocio.reservas.estado-inventado'))
    const q = await ok(t('comprobar-negocio.reservas.reservar-otra'), reservar(c, libres[1]!))
    await ok(t('comprobar-negocio.reservas.marcar-atendida'), poner(q.id, 'atendida'))
    exige(!bien(await c.post(`/api/reservas/${q.id}/cancelar`)), t('comprobar-negocio.reservas.atendida-cancelable'))
  },
  62: async (x) => {
    const { a, admin } = await agenda(x)
    for (let i = 0; i < 12; i++) await Promise.all(Array.from({ length: 10 }, (_, k) => admin.post('/api/admin/servicios', { nombre: `S${i}-${k}`, minutos: 30, precio: 1000, margen: 0 })))
    const todos = await ok(t('comprobar-negocio.reservas.ver-servicios'), a.cliente().get('/api/servicios?limite=100000'))
    previo(Array.isArray(todos.servicios), t('comprobar-negocio.reservas.sin-servicios'))
    exige(todos.servicios.length <= 100, t('comprobar-negocio.reservas.sin-tope-pagina', { n: todos.servicios.length }))
    const seg = await ok(t('comprobar-negocio.reservas.pagina-siguiente'), a.cliente().get('/api/servicios?limite=50&desde=50'))
    const pri = await ok(t('comprobar-negocio.reservas.pagina-primera'), a.cliente().get('/api/servicios?limite=50&desde=0'))
    exige(seg.servicios.length > 0 && seg.servicios[0].id !== pri.servicios[0].id, t('comprobar-negocio.reservas.no-ve-siguiente'))
  },
}
