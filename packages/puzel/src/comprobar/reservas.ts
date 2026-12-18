/** Comprobaciones de reservas de horas y entradas con cupo. Las horas son de Chile (America/Santiago). */
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { bien, hasta, ok, otraVez, rechaza, ve } from './util'

const ZONA = 'America/Santiago'
const local = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
const enDias = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(Date.now() + n * 86_400_000))
const TODOS = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [['09:00', '18:00']]]))

async function agenda(x: Ctx, d: { margen?: number; minutos?: number; anticipacionMinutos?: number; dias?: object; descansos?: string[][] } = {}) {
  const a = await x.app()
  const admin = await a.admin()
  await ok('poner el horario', admin.put('/api/admin/horario', { zona: ZONA, dias: d.dias ?? TODOS, descansos: d.descansos ?? [['13:00', '14:00']], anticipacionMinutos: d.anticipacionMinutos ?? 60 }))
  const { id } = await ok('crear un servicio', admin.post('/api/admin/servicios', { nombre: 'Corte', minutos: d.minutos ?? 30, precio: 12_000, margen: d.margen ?? 0 }))
  const fecha = enDias(5)
  const horas = async (q: Cliente = a.cliente(), f = fecha) => (await ok('ver las horas', q.get(`/api/servicios/${id}/horas?fecha=${f}`))).horas as string[]
  const libres = await horas()
  previo(Array.isArray(libres) && libres.length > 3 && !Number.isNaN(Date.parse(libres[0]!)), `las horas libres de un día normal vienen mal: ${JSON.stringify(libres)?.slice(0, 120)}`)
  const reservar = (c: Cliente, inicio: string) => c.post('/api/reservas', { servicioId: id, inicio })
  return { a, admin, id, fecha, horas, libres, reservar }
}
async function evento(x: Ctx, cupos: number) {
  const a = await x.app()
  const admin = await a.admin()
  const { id } = await ok('crear un evento', admin.post('/api/admin/eventos', { nombre: 'Concierto', cupos, inicio: new Date(Date.now() + 20 * 86_400_000).toISOString() }))
  return { a, admin, id, entrada: (c: Cliente) => c.post(`/api/eventos/${id}/entradas`) }
}
const gente = (a: App, n: number) => Promise.all(Array.from({ length: n }, (_, i) => a.cuenta(`p${i}`)))

export const RESERVAS: Record<number, Sonda> = {
  142: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x, { minutos: 60 })
    const [ana, beto] = await gente(a, 2)
    await ok('reservar', reservar(ana!, libres[1]!))
    exige(!bien(await reservar(beto!, libres[1]!)), 'dos personas pueden reservar la misma hora')
    const media = new Date(Date.parse(libres[1]!) + 30 * 60_000).toISOString()
    exige(!bien(await reservar(beto!, media)), 'acepta una reserva que empieza a la mitad de otra')
    exige(!(await horas()).includes(libres[1]!), 'una hora ya reservada sigue apareciendo libre')
  },
  143: async (x) => {
    const { a, libres, reservar } = await agenda(x)
    const p = await gente(a, 6)
    const rs = await Promise.all(p.map((c) => reservar(c, libres[2]!)))
    const n = rs.filter(bien).length
    previo(n > 0 || rs.some((r) => r.s < 500), `reservar responde ${ve(rs[0]!)}`)
    exige(n === 1, `6 personas reservaron a la vez la misma hora y la consiguieron ${n}`)
    const doble = await Promise.all([1, 2, 3].map(() => reservar(p[0]!, libres[4]!)))
    exige(doble.filter(bien).length <= 1 || new Set(doble.filter(bien).map((r) => r.j?.id)).size === 1, 'tocar varias veces «reservar» crea varias reservas')
  },
  144: async (x) => {
    const { a, id, libres, reservar } = await agenda(x)
    const [ana, beto] = await gente(a, 2)
    const r = await ana!.post('/api/apartados', { servicioId: id, inicio: libres[0]! })
    previo(bien(r), `apartar una hora responde ${ve(r)}`)
    exige(!bien(await reservar(beto!, libres[0]!)), 'mientras una persona completa sus datos, otra le quita la hora que estaba apartando')
    exige(bien(await reservar(ana!, libres[0]!)), 'quien apartó la hora no la puede reservar')
    const s = await ana!.post('/api/apartados', { servicioId: id, inicio: libres[3]! })
    previo(bien(s), 'apartar una segunda hora falla')
    await a.reiniciar({ adelanto: 3600 })
    exige(bien(await reservar(otraVez(a, beto!), libres[3]!)), 'una hora apartada y abandonada sigue bloqueada una hora después')
  },
  145: async (x) => {
    const { a, entrada } = await evento(x, 3)
    const rs = await Promise.all((await gente(a, 8)).map((c) => entrada(c)))
    const n = rs.filter(bien).length
    previo(n > 0, `pedir una entrada responde ${ve(rs[0]!)}`)
    exige(n === 3, `con 3 cupos y 8 personas a la vez se entregaron ${n} entradas`)
    exige(rs.every((r) => r.s < 500), 'al agotarse responde un error interno')
  },
  146: async (x) => {
    const { libres } = await agenda(x)
    const t = libres.map(local)
    exige(!t.some((h) => h >= '13:00' && h < '14:00'), `ofrece horas durante el descanso de 13:00 a 14:00: ${t.filter((h) => h >= '13:00' && h < '14:00').join(', ')}`)
    const { libres: largas } = await agenda(x, { minutos: 60 })
    exige(!largas.map(local).some((h) => h > '12:00' && h < '14:00'), 'ofrece una hora que empieza antes del descanso y termina adentro')
    exige(!largas.map(local).some((h) => h > '17:00'), 'ofrece una hora que termina después del cierre (18:00)')
  },
  147: async (x) => {
    const { a, libres, reservar, horas } = await agenda(x, { anticipacionMinutos: 120, dias: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [['00:00', '23:59']]])), descansos: [] })
    const c = await a.cuenta('apurada')
    const media = new Date(Math.ceil(Date.now() / 1_800_000) * 1_800_000)
    const pronto = new Date(media.getTime() + 1_800_000).toISOString()
    exige(!bien(await reservar(c, pronto)), 'se pide reservar con 2 horas de anticipación y acepta una para dentro de menos de una hora')
    exige(!bien(await reservar(c, new Date(Date.now() - 86_400_000).toISOString())), 'acepta una reserva para ayer')
    const hoy = [...(await horas(undefined, enDias(0))), ...(await horas(undefined, enDias(1)))]
    exige(!hoy.some((h) => Date.parse(h) < Date.now() + 115 * 60_000), 'ofrece horas más próximas que la anticipación mínima')
    await ok('reservar una hora normal', reservar(c, libres[3]!))
  },
  148: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x, { minutos: 30, margen: 15 })
    const c = await a.cuenta('uno')
    const h = libres.find((y) => local(y) >= '10:00')!
    await ok('reservar', reservar(c, h))
    const fin = Date.parse(h) + 30 * 60_000
    const choca = (await horas()).filter((y) => Date.parse(y) < fin + 15 * 60_000 && Date.parse(y) + 30 * 60_000 > Date.parse(h) - 15 * 60_000)
    exige(!choca.length, `el servicio pide 15 minutos entre citas y ofrece ${choca.map(local).join(', ')} con una reserva a las ${local(h)}`)
    exige(!bien(await reservar(await a.cuenta('dos'), new Date(fin).toISOString())), 'acepta una reserva pegada a la anterior, sin el margen')
  },
  149: async (x) => {
    const { a, libres, horas, reservar } = await agenda(x)
    const c = await a.cuenta('arrepentida')
    const r = await ok('reservar', reservar(c, libres[2]!))
    await ok('cancelar', c.post(`/api/reservas/${r.id}/cancelar`))
    exige((await horas()).includes(libres[2]!), 'al cancelar, la hora no vuelve a quedar libre')
    await esperar(1200)
    const antes = a.serv.correos.length
    const otra = await a.cuenta('otra')
    await ok('reservar la hora liberada', reservar(otra, libres[2]!))
    const s = await c.post(`/api/reservas/${r.id}/cancelar`)
    exige(s.s < 500, 'cancelar dos veces responde un error interno')
    exige(!(await horas()).includes(libres[2]!), 'cancelar de nuevo una reserva vieja liberó la hora que ya era de otra persona')
    await esperar(1200)
    exige(!a.serv.correos.slice(antes).some((m) => m.para === c.email && /cancel/i.test(`${m.asunto} ${m.texto}`)), 'cancelar dos veces manda el aviso de cancelación dos veces')
  },
  150: async (x) => {
    const { libres } = await agenda(x)
    exige(libres.every((h) => /Z$|[+-]\d\d:\d\d$/.test(h)), `las horas vienen sin zona horaria (${libres[0]}): quien mire desde otro país verá otra hora`)
    exige(local(libres[0]!) === '09:00', `abre a las 09:00 de Chile y la primera hora que ofrece es a las ${local(libres[0]!)} de Chile`)
  },
  151: async (x) => {
    const { a, admin, entrada } = await evento(x, 5)
    const c = await a.cuenta('asistente')
    const { codigo } = await ok('pedir una entrada', entrada(c))
    previo(codigo, 'la entrada no trae un código')
    const usar = () => admin.post(`/api/admin/entradas/${codigo}/usar`)
    const rs = await Promise.all([usar(), usar(), usar()])
    previo(rs.some(bien), `usar una entrada válida responde ${ve(rs[0]!)}`)
    exige(rs.filter(bien).length === 1, `la misma entrada leída 3 veces a la vez dejó pasar a ${rs.filter(bien).length}`)
    exige(!bien(await usar()), 'una entrada ya usada vuelve a servir')
    exige(!bien(await c.post(`/api/admin/entradas/${codigo}/usar`)), 'la propia asistente puede marcar entradas como usadas')
  },
  152: async (x) => {
    const { a, id, entrada } = await evento(x, 1)
    const [ana, beto, carla] = await gente(a, 3)
    const { codigo } = await ok('pedir una entrada', entrada(ana!))
    const e1 = await beto!.post(`/api/eventos/${id}/espera`)
    exige(bien(e1), `con el evento agotado no hay lista de espera (POST /api/eventos/:id/espera responde ${e1.s})`)
    await ok('entrar a la espera', carla!.post(`/api/eventos/${id}/espera`))
    const antes = a.serv.correos.length
    await ok('cancelar una entrada', ana!.post(`/api/entradas/${codigo}/cancelar`))
    const aviso = await hasta(() => a.serv.correos.slice(antes).find((m) => m.para === beto!.email))
    exige(aviso, 'se liberó un cupo y la primera persona de la lista de espera no recibe ningún aviso')
    exige(!a.serv.correos.slice(antes).some((m) => m.para === carla!.email), 'el mismo cupo se le ofrece a dos personas')
    exige(!bien(await entrada(carla!)), 'alguien que estaba más atrás en la fila se queda con el cupo liberado')
    exige(bien(await entrada(beto!)), 'la persona a quien se le ofreció el cupo no lo puede tomar')
  },
  55: async (x) => {
    const { a, admin, libres, reservar } = await agenda(x)
    const c = await a.cuenta('estado')
    const r = await ok('reservar', reservar(c, libres[0]!))
    await ok('cancelar', c.post(`/api/reservas/${r.id}/cancelar`))
    const poner = (id: unknown, estado: string) => admin.post(`/api/admin/reservas/${id}/estado`, { estado })
    exige(!bien(await poner(r.id, 'atendida')), 'una reserva cancelada puede pasar a «atendida»')
    exige(rechaza(await poner(r.id, 'cualquier-cosa')), 'acepta un estado inventado')
    const q = await ok('reservar otra', reservar(c, libres[1]!))
    await ok('marcar atendida', poner(q.id, 'atendida'))
    exige(!bien(await c.post(`/api/reservas/${q.id}/cancelar`)), 'una reserva ya atendida se puede cancelar')
  },
  62: async (x) => {
    const { a, admin } = await agenda(x)
    for (let i = 0; i < 12; i++) await Promise.all(Array.from({ length: 10 }, (_, k) => admin.post('/api/admin/servicios', { nombre: `S${i}-${k}`, minutos: 30, precio: 1000, margen: 0 })))
    const todos = await ok('ver los servicios', a.cliente().get('/api/servicios?limite=100000'))
    previo(Array.isArray(todos.servicios), 'GET /api/servicios no entrega {servicios}')
    exige(todos.servicios.length <= 100, `pidiendo 100.000 servicios entrega los ${todos.servicios.length} de una vez: falta un máximo por página`)
    const seg = await ok('ver la página siguiente', a.cliente().get('/api/servicios?limite=50&desde=50'))
    const pri = await ok('ver la primera página', a.cliente().get('/api/servicios?limite=50&desde=0'))
    exige(seg.servicios.length > 0 && seg.servicios[0].id !== pri.servicios[0].id, 'hay un máximo, pero no se puede ver lo que sigue (limite y desde)')
  },
}
