/** Comprobaciones de un servicio por suscripción para empresas: equipos, planes, cobros mensuales, llaves de API y consumo. */
import { randomUUID } from 'node:crypto'
import { type App, CLAVE, type Cliente, type Cobro, type Ctx, esperar, exige, previo, type Sonda, tokenDe } from './arnes'
import { guardado } from './cuentas'
import { conNavegador } from './generales'
import { DIA, bien, hasta, ok, ve, volver } from './util'

type Persona = Cliente & { email: string }
async function empresa(x: Ctx) {
  const a = await x.app()
  const duena = (await a.cuenta('duena')) as Persona
  const { id } = await ok('crear una empresa', duena.post('/api/empresas', { nombre: 'Andina' }))
  const proyecto = (c: Cliente, nombre: string) => c.post(`/api/empresas/${id}/proyectos`, { nombre })
  return { a, duena, id, proyecto }
}
async function sumar(a: App, quien: Cliente, id: number, nombre: string, rol: string): Promise<Persona> {
  const c = (await a.cuenta(nombre)) as Persona
  await ok('invitar', quien.post(`/api/empresas/${id}/invitaciones`, { email: c.email, rol }))
  const t = tokenDe((await hasta(() => [...a.serv.correos].reverse().find((m) => m.para === c.email && /invit/i.test(`${m.asunto} ${m.texto}`))))?.texto ?? '')
  previo(t, 'la invitación no llega por correo con un enlace token=')
  await ok('aceptar la invitación', c.post('/api/invitaciones/aceptar', { token: t }))
  return c
}
const avisar = (a: App, c: Cobro, tipo = 'pago.aprobado') => {
  const crudo = JSON.stringify({ id: `ev_${randomUUID()}`, tipo, cobroId: c.id, pedidoId: c.pedidoId, monto: c.monto, creado: new Date().toISOString() })
  if (tipo === 'pago.aprobado') c.estado = 'aprobado'
  return a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': a.serv.firmar(crudo) } })
}
const sus = async (c: Cliente, id: number) => (await ok('ver la empresa', c.get(`/api/empresas/${id}`))) as { plan: string; estado: string }
async function contratar(a: App, c: Cliente, id: number, plan: string) {
  const antes = a.serv.cobros.length
  await ok(`contratar el plan ${plan}`, c.post(`/api/empresas/${id}/suscripcion`, { plan }))
  const cobro = await hasta(() => a.serv.cobros[antes])
  previo(cobro, 'contratar un plan no pide el cobro a la pasarela')
  await ok('avisar el pago', avisar(a, cobro))
  previo(await hasta(async () => (await sus(c, id)).plan === plan), `el pago se aprobó y el plan no pasa a «${plan}»`)
  return cobro
}
const ids = async (c: Cliente, id: number) => (await ok('ver el equipo', c.get(`/api/empresas/${id}/miembros`))).miembros as { id: number; email: string; rol: string }[]

export const SUSCRIPCIONES: Record<number, Sonda> = {
  218: async (x) => {
    const { a, duena, id } = await empresa(x)
    await ok('contratar el plan pro', duena.post(`/api/empresas/${id}/suscripcion`, { plan: 'pro' }))
    const cobro = await hasta(() => a.serv.cobros[0])
    previo(cobro, 'contratar un plan no pide el cobro a la pasarela')
    await avisar(a, { ...cobro, monto: 1 })
    await esperar(500)
    exige((await sus(duena, id)).plan !== 'pro', 'un pago de $1 activa el plan completo')
    await avisar(a, cobro)
    previo(await hasta(async () => (await sus(duena, id)).plan === 'pro'), 'el pago por el precio completo no activa el plan')
  },
  164: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const p = await ok('crear un proyecto', proyecto(duena, 'Secreto-A'))
    const otra = await a.cuenta('rival')
    const { id: id2 } = await ok('crear otra empresa', otra.post('/api/empresas', { nombre: 'Rival' }))
    for (const r of [await otra.get(`/api/empresas/${id}`), await otra.get(`/api/empresas/${id}/proyectos`), await otra.get(`/api/empresas/${id}/miembros`), await proyecto(otra, 'intruso'), await otra.get(`/api/empresas/${id2}/proyectos/${p.id}`)]) exige(!bien(r) || !/Secreto-A|duena/.test(r.t), 'una empresa puede ver los datos de otra cambiando el número')
    exige(!(await ok('ver mis proyectos', otra.get(`/api/empresas/${id2}/proyectos`))).proyectos.length, 'una empresa nueva ve proyectos ajenos')
    const r = await proyecto(otra, 'colado')
    exige(!bien(r), 'una persona de otra empresa puede crear proyectos en esta')
  },
  165: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => proyecto(duena, `P${i}`)))
    const n = rs.filter(bien).length
    previo(n > 0, `crear un proyecto responde ${ve(rs[0]!)}`)
    exige(n === 3, `el plan gratis permite 3 proyectos y creando 8 a la vez se crearon ${n}`)
    await contratar(a, duena, id, 'pro')
    exige(bien(await proyecto(duena, 'cuarto')), 'con el plan pagado sigue el límite del plan gratis')
  },
  166: async (x) => {
    const { a, duena, id } = await empresa(x)
    const ad = await sumar(a, duena, id, 'jefa', 'admin')
    const ad2 = await sumar(a, duena, id, 'otrajefa', 'admin')
    const l = await ids(duena, id)
    const de = (e: string) => l.find((m) => m.email.toLowerCase() === e.toLowerCase())!.id
    exige(!bien(await ad.del(`/api/empresas/${id}/miembros/${de(duena.email)}`)), 'una administradora puede sacar a la dueña de su propia empresa')
    exige(!bien(await ad.patch(`/api/empresas/${id}/miembros/${de(duena.email)}`, { rol: 'miembro' })), 'una administradora puede bajarle el rol a la dueña')
    exige(!bien(await ad.patch(`/api/empresas/${id}/miembros/${de(ad.email)}`, { rol: 'dueno' })), 'una administradora puede nombrarse dueña')
    exige(!bien(await ad.del(`/api/empresas/${id}/miembros/${de(ad2.email)}`)), 'una administradora puede sacar a otra de su mismo rango')
    exige(!bien(await duena.del(`/api/empresas/${id}/miembros/${de(duena.email)}`)), 'la única dueña puede salirse y dejar la empresa sin nadie a cargo')
    exige(bien(await duena.del(`/api/empresas/${id}/miembros/${de(ad2.email)}`)), 'la dueña no puede sacar a alguien de su equipo')
  },
  167: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    await contratar(a, duena, id, 'pro')
    for (let i = 0; i < 5; i++) await ok('crear un proyecto', proyecto(duena, `P${i}`))
    await ok('cancelar la suscripción', duena.post(`/api/empresas/${id}/suscripcion/cancelar`))
    exige((await sus(duena, id)).plan === 'pro', 'al cancelar se pierde enseguida lo que ya estaba pagado hasta fin de mes')
    const cobros = a.serv.cobros.length
    await a.reiniciar({ adelanto: 32 * DIA })
    const d2 = await volver(a, duena)
    exige(await hasta(async () => (await sus(d2, id)).plan === 'gratis', 6000), 'la suscripción cancelada terminó hace días y la empresa sigue con el plan pagado')
    exige(!bien(await d2.post(`/api/empresas/${id}/proyectos`, { nombre: 'más' })), 'ya sin plan, se sigue pudiendo crear como antes')
    exige((await ok('ver los proyectos', d2.get(`/api/empresas/${id}/proyectos`))).proyectos.length === 5, 'al terminar el plan se borraron los proyectos que ya existían')
    exige(a.serv.cobros.length === cobros, 'se canceló la suscripción y igual se cobró el mes siguiente')
  },
  168: async (x) => {
    const { a, duena, id } = await empresa(x)
    await contratar(a, duena, id, 'pro')
    const n = a.serv.cobros.length
    await a.reiniciar({ adelanto: 31 * DIA })
    const d2 = await volver(a, duena)
    const c = await hasta(() => a.serv.cobros[n], 7000)
    exige(c, 'pasó el mes y no se cobra la renovación')
    const correos = a.serv.correos.length
    await ok('avisar un pago rechazado', avisar(a, c, 'pago.rechazado'))
    exige(await hasta(() => a.serv.correos.slice(correos).find((m) => m.para === duena.email)), 'la tarjeta falló al renovar y nadie le avisa a la dueña')
    exige((await sus(d2, id)).plan === 'pro', 'un solo pago fallido corta el servicio sin dar tiempo a arreglarlo')
    await a.reiniciar({ adelanto: 60 * DIA })
    exige(await hasta(async () => (await sus(await volver(a, duena), id)).plan === 'gratis', 7000), 'lleva un mes sin pagar y sigue con el plan pagado')
  },
  169: async (x) => {
    const { a, duena, id } = await empresa(x)
    const pro = await contratar(a, duena, id, 'pro')
    previo(pro.monto === 10_000, `el plan pro cuesta 10.000 y se cobró ${pro.monto}`)
    await a.reiniciar({ adelanto: 15 * DIA })
    const d2 = await volver(a, duena)
    const n = a.serv.cobros.length
    await ok('subir de plan', d2.post(`/api/empresas/${id}/suscripcion`, { plan: 'empresa' }))
    const c = await hasta(() => a.serv.cobros[n])
    previo(c, 'subir de plan no pide ningún cobro')
    exige(Math.abs(c.monto - 10_000) <= 900, `a mitad de mes se sube de un plan de 10.000 a uno de 30.000: correspondía cobrar cerca de 10.000 y se cobraron ${c.monto}`)
    exige(Number.isInteger(c.monto), `se cobraron ${c.monto} pesos, con decimales`)
  },
  170: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    await ok('crear un proyecto', proyecto(duena, 'Uno'))
    const r = await ok('crear una llave', duena.post(`/api/empresas/${id}/llaves`, { nombre: 'servidor' }))
    previo(typeof r.llave === 'string' && r.llave.length >= 20, 'crear una llave no la entrega')
    const usar = () => a.cliente().get('/api/v1/proyectos', { h: { authorization: `Bearer ${r.llave}` } })
    previo((await usar()).t.includes('Uno'), `usar la llave responde ${ve(await usar())}`)
    exige(!guardado(a).includes(r.llave), 'la llave se guarda tal cual en la base: quien vea un respaldo puede usarla')
    const l = await duena.get(`/api/empresas/${id}/llaves`)
    exige(!l.t.includes(r.llave), 'la lista de llaves las muestra completas')
    const llaves = l.j?.llaves as { id: number }[]
    previo(bien(l) && llaves?.length === 1, 'no se pueden ver las llaves creadas')
    await ok('anular la llave', duena.del(`/api/empresas/${id}/llaves/${llaves[0]!.id}`))
    exige(!bien(await usar()), 'una llave anulada sigue sirviendo')
  },
  171: async (x) => {
    const { a, duena, id } = await empresa(x)
    const { llave } = await ok('crear una llave', duena.post(`/api/empresas/${id}/llaves`, { nombre: 'x' }))
    const c = a.cliente()
    const mandar = (idc: string, cantidad: number) => c.post('/api/v1/consumos', { id: idc, cantidad }, { h: { authorization: `Bearer ${llave}` } })
    const uno = randomUUID()
    const rs = await Promise.all([mandar(uno, 10), mandar(uno, 10), mandar(uno, 10)])
    previo(rs.some(bien), `registrar consumo responde ${ve(rs[0]!)}`)
    await mandar(uno, 10)
    const total = (await ok('ver el consumo', duena.get(`/api/empresas/${id}/consumo`))).total
    exige(total === 10, `el mismo consumo enviado 4 veces se cuenta como ${total} en vez de 10`)
    for (const malo of [-5, 0, 'x']) exige(!bien(await mandar(randomUUID(), malo as number)), `acepta un consumo de ${malo}`)
  },
  172: async (x) => {
    const { a, duena, id } = await empresa(x)
    const c = (await a.cuenta('tarde')) as Persona
    await ok('invitar', duena.post(`/api/empresas/${id}/invitaciones`, { email: c.email, rol: 'miembro' }))
    const t = tokenDe((await hasta(() => a.serv.correos.find((m) => m.para === c.email && /invit/i.test(`${m.asunto} ${m.texto}`))))?.texto ?? '')
    previo(t, 'la invitación no llega por correo')
    const otra = await a.cuenta('ajena')
    exige(!bien(await otra.post('/api/invitaciones/aceptar', { token: t })), 'una persona distinta de la invitada puede usar la invitación')
    await a.reiniciar({ adelanto: 60 * DIA })
    const c2 = a.cliente()
    await c2.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })
    exige(!bien(await c2.post('/api/invitaciones/aceptar', { token: t })), 'una invitación de hace dos meses sigue sirviendo')
  },
  173: async (x) => {
    const { a, duena, id } = await empresa(x)
    const { llave } = await ok('crear una llave', duena.post(`/api/empresas/${id}/llaves`, { nombre: 'x' }))
    const { limite } = await ok('ver el consumo', duena.get(`/api/empresas/${id}/consumo`))
    previo(limite > 0, 'el consumo no dice su límite')
    const c = a.cliente()
    const mandar = (cantidad: number) => c.post('/api/v1/consumos', { id: randomUUID(), cantidad }, { h: { authorization: `Bearer ${llave}` } })
    const antes = a.serv.correos.length
    await ok('consumir la mitad', mandar(Math.floor(limite * 0.5)))
    await esperar(900)
    exige(!a.serv.correos.slice(antes).length, 'avisa cuando recién va en la mitad')
    await ok('consumir hasta el 85 %', mandar(Math.floor(limite * 0.35)))
    const av = () => a.serv.correos.slice(antes).filter((m) => m.para === duena.email)
    exige(await hasta(() => av().length > 0), 'llegó al 85 % de su límite y nadie le avisa')
    await mandar(1)
    await mandar(1)
    await esperar(1200)
    exige(av().length === 1, `el mismo aviso de límite se mandó ${av().length} veces`)
    exige(!bien(await mandar(limite)), 'se puede consumir más que el límite del plan')
  },
  14: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const m = await sumar(a, duena, id, 'miembro', 'miembro')
    exige(bien(await proyecto(m, 'de miembro')), 'una persona del equipo no puede crear proyectos')
    const l = await ids(duena, id)
    const pruebas: [string, Promise<import('./arnes').Respuesta>][] = [
      ['invitar gente', m.post(`/api/empresas/${id}/invitaciones`, { email: 'x@prueba.cl', rol: 'admin' })],
      ['cambiar el plan', m.post(`/api/empresas/${id}/suscripcion`, { plan: 'empresa' })],
      ['crear llaves', m.post(`/api/empresas/${id}/llaves`, { nombre: 'x' })],
      ['sacar personas', m.del(`/api/empresas/${id}/miembros/${l.find((y) => y.email === duena.email)!.id}`)],
      ['subirse de rol', m.patch(`/api/empresas/${id}/miembros/${l.find((y) => y.email === m.email)!.id}`, { rol: 'admin' })],
    ]
    for (const [que, p] of pruebas) exige(!bien(await p), `alguien con el rol más bajo puede ${que}`)
  },
  75: async (x) => {
    const { a, duena, id } = await empresa(x)
    a.serv.extra['POST /sms'] = () => ({ ok: true })
    const mandar = () => duena.post(`/api/empresas/${id}/sms`, { telefono: '+56911112222', texto: 'hola' })
    const r = await mandar()
    previo(bien(r), `mandar un SMS responde ${ve(r)}`)
    let rs = [r]
    for (let i = 0; i < 15; i++) rs = [...rs, ...(await Promise.all(Array.from({ length: 10 }, mandar)))]
    await esperar(1500)
    const n = a.serv.llamadas.filter((l) => l.servicio === 'sms').length
    exige(rs.some((y) => y.s === 429 || y.s === 402 || y.s === 403) && n <= 100, `una cuenta gratis mandó ${n} SMS pagados en segundos sin ningún tope`)
  },
  79: async (x) => {
    const { a, duena, id } = await empresa(x)
    await contratar(a, duena, id, 'pro')
    await a.detener()
    const n = a.serv.cobros.length
    const b = await x.app({ adelanto: 31 * DIA }, a)
    const c = await x.app({ adelanto: 31 * DIA }, a)
    await hasta(() => a.serv.cobros.length > n, 7000)
    await esperar(2500)
    const nuevos = a.serv.cobros.length - n
    previo(nuevos > 0, 'al cumplirse el mes no se cobra la renovación')
    exige(nuevos === 1, `con dos copias de la app corriendo, la renovación se cobró ${nuevos} veces`)
    await b.detener()
    await c.detener()
  },
  104: async (x) => {
    const a = await x.app()
    await conNavegador(a, async (nav, url) => {
      const visitar = async (boton: RegExp | null) => {
        const ctx = await nav.newContext()
        const p = await ctx.newPage()
        const n: string[] = []
        p.on('request', (r) => r.url().includes('/api/visitas') && n.push(r.url()))
        await p.goto(url, { waitUntil: 'networkidle' })
        const antes = n.length
        if (boton) {
          const b = p.getByRole('button', { name: boton }).first()
          exige(await b.count(), `no hay un botón para ${boton.source.includes('acept') ? 'aceptar' : 'rechazar'} las métricas`)
          await b.click()
        }
        await p.goto(`${url}/entrar`, { waitUntil: 'networkidle' })
        await ctx.close()
        return { antes, total: n.length }
      }
      const callada = await visitar(null)
      exige(callada.total === 0, 'se miden las visitas antes de que la persona acepte')
      exige((await visitar(/rechaz|no acept|solo lo necesario/i)).total === 0, 'la persona rechazó las métricas y se la sigue midiendo')
      exige((await visitar(/acept/i)).total > 0, 'al aceptar, las visitas no se miden')
    })
  },
}
