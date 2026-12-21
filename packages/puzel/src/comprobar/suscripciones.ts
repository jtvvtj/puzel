/** Comprobaciones de un servicio por suscripción para empresas: equipos, planes, cobros mensuales, llaves de API y consumo. */
import { t } from '../idioma'
import { randomUUID } from 'node:crypto'
import { type App, CLAVE, type Cliente, type Cobro, type Ctx, esperar, exige, previo, type Sonda, tokenDe } from './arnes'
import { guardado } from './cuentas'
import { conNavegador } from './generales'
import { DIA, bien, hasta, ok, ve, volver } from './util'

type Persona = Cliente & { email: string }
async function empresa(x: Ctx) {
  const a = await x.app()
  const duena = (await a.cuenta('duena')) as Persona
  const { id } = await ok(t('comprobar-negocio.suscripciones.crear-empresa'), duena.post('/api/empresas', { nombre: 'Andina' }))
  const proyecto = (c: Cliente, nombre: string) => c.post(`/api/empresas/${id}/proyectos`, { nombre })
  return { a, duena, id, proyecto }
}
async function sumar(a: App, quien: Cliente, id: number, nombre: string, rol: string): Promise<Persona> {
  const c = (await a.cuenta(nombre)) as Persona
  await ok(t('comprobar-negocio.suscripciones.invitar'), quien.post(`/api/empresas/${id}/invitaciones`, { email: c.email, rol }))
  const token = tokenDe((await hasta(() => [...a.serv.correos].reverse().find((m) => m.para === c.email && /invit/i.test(`${m.asunto} ${m.texto}`))))?.texto ?? '')
  previo(token, t('comprobar-negocio.suscripciones.invitacion-sin-enlace'))
  await ok(t('comprobar-negocio.suscripciones.aceptar-invitacion'), c.post('/api/invitaciones/aceptar', { token }))
  return c
}
const avisar = (a: App, c: Cobro, tipo = 'pago.aprobado') => {
  const crudo = JSON.stringify({ id: `ev_${randomUUID()}`, tipo, cobroId: c.id, pedidoId: c.pedidoId, monto: c.monto, creado: new Date().toISOString() })
  if (tipo === 'pago.aprobado') c.estado = 'aprobado'
  return a.cliente().pedir('POST', '/api/pagos/aviso', undefined, { crudo, h: { 'x-firma': a.serv.firmar(crudo) } })
}
const sus = async (c: Cliente, id: number) => (await ok(t('comprobar-negocio.suscripciones.ver-empresa'), c.get(`/api/empresas/${id}`))) as { plan: string; estado: string }
async function contratar(a: App, c: Cliente, id: number, plan: string) {
  const antes = a.serv.cobros.length
  await ok(t('comprobar-negocio.suscripciones.contratar-plan', { plan }), c.post(`/api/empresas/${id}/suscripcion`, { plan }))
  const cobro = await hasta(() => a.serv.cobros[antes])
  previo(cobro, t('comprobar-negocio.suscripciones.contratar-sin-cobro'))
  await ok(t('comprobar-negocio.suscripciones.avisar-pago'), avisar(a, cobro))
  previo(await hasta(async () => (await sus(c, id)).plan === plan), t('comprobar-negocio.suscripciones.plan-no-cambia', { plan }))
  return cobro
}
const ids = async (c: Cliente, id: number) => (await ok(t('comprobar-negocio.suscripciones.ver-equipo'), c.get(`/api/empresas/${id}/miembros`))).miembros as { id: number; email: string; rol: string }[]

export const SUSCRIPCIONES: Record<number, Sonda> = {
  218: async (x) => {
    const { a, duena, id } = await empresa(x)
    await ok(t('comprobar-negocio.suscripciones.contratar-plan', { plan: 'pro' }), duena.post(`/api/empresas/${id}/suscripcion`, { plan: 'pro' }))
    const cobro = await hasta(() => a.serv.cobros[0])
    previo(cobro, t('comprobar-negocio.suscripciones.contratar-sin-cobro'))
    await avisar(a, { ...cobro, monto: 1 })
    await esperar(500)
    exige((await sus(duena, id)).plan !== 'pro', t('comprobar-negocio.suscripciones.pago-1-plan-completo'))
    await avisar(a, cobro)
    previo(await hasta(async () => (await sus(duena, id)).plan === 'pro'), t('comprobar-negocio.suscripciones.pago-completo-no-activa'))
  },
  164: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const p = await ok(t('comprobar-negocio.suscripciones.crear-proyecto'), proyecto(duena, 'Secreto-A'))
    const otra = await a.cuenta('rival')
    const { id: id2 } = await ok(t('comprobar-negocio.suscripciones.crear-otra-empresa'), otra.post('/api/empresas', { nombre: 'Rival' }))
    for (const r of [await otra.get(`/api/empresas/${id}`), await otra.get(`/api/empresas/${id}/proyectos`), await otra.get(`/api/empresas/${id}/miembros`), await proyecto(otra, 'intruso'), await otra.get(`/api/empresas/${id2}/proyectos/${p.id}`)]) exige(!bien(r) || !/Secreto-A|duena/.test(r.t), t('comprobar-negocio.suscripciones.empresa-ve-ajena'))
    exige(!(await ok(t('comprobar-negocio.suscripciones.ver-mis-proyectos'), otra.get(`/api/empresas/${id2}/proyectos`))).proyectos.length, t('comprobar-negocio.suscripciones.nueva-ve-ajenos'))
    const r = await proyecto(otra, 'colado')
    exige(!bien(r), t('comprobar-negocio.suscripciones.otra-crea-proyectos'))
  },
  165: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => proyecto(duena, `P${i}`)))
    const n = rs.filter(bien).length
    previo(n > 0, t('comprobar-negocio.suscripciones.crear-proyecto-responde', { r: ve(rs[0]!) }))
    exige(n === 3, t('comprobar-negocio.suscripciones.plan-gratis-3', { n }))
    await contratar(a, duena, id, 'pro')
    exige(bien(await proyecto(duena, 'cuarto')), t('comprobar-negocio.suscripciones.limite-plan-pagado'))
  },
  166: async (x) => {
    const { a, duena, id } = await empresa(x)
    const ad = await sumar(a, duena, id, 'jefa', 'admin')
    const ad2 = await sumar(a, duena, id, 'otrajefa', 'admin')
    const l = await ids(duena, id)
    const de = (e: string) => l.find((m) => m.email.toLowerCase() === e.toLowerCase())!.id
    exige(!bien(await ad.del(`/api/empresas/${id}/miembros/${de(duena.email)}`)), t('comprobar-negocio.suscripciones.admin-saca-duena'))
    exige(!bien(await ad.patch(`/api/empresas/${id}/miembros/${de(duena.email)}`, { rol: 'miembro' })), t('comprobar-negocio.suscripciones.admin-baja-rol-duena'))
    exige(!bien(await ad.patch(`/api/empresas/${id}/miembros/${de(ad.email)}`, { rol: 'dueno' })), t('comprobar-negocio.suscripciones.admin-se-nombra-duena'))
    exige(!bien(await ad.del(`/api/empresas/${id}/miembros/${de(ad2.email)}`)), t('comprobar-negocio.suscripciones.admin-saca-mismo-rango'))
    exige(!bien(await duena.del(`/api/empresas/${id}/miembros/${de(duena.email)}`)), t('comprobar-negocio.suscripciones.unica-duena-sale'))
    exige(bien(await duena.del(`/api/empresas/${id}/miembros/${de(ad2.email)}`)), t('comprobar-negocio.suscripciones.duena-no-saca'))
  },
  167: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    await contratar(a, duena, id, 'pro')
    for (let i = 0; i < 5; i++) await ok(t('comprobar-negocio.suscripciones.crear-proyecto'), proyecto(duena, `P${i}`))
    await ok(t('comprobar-negocio.suscripciones.cancelar-suscripcion'), duena.post(`/api/empresas/${id}/suscripcion/cancelar`))
    exige((await sus(duena, id)).plan === 'pro', t('comprobar-negocio.suscripciones.cancelar-pierde-pagado'))
    const cobros = a.serv.cobros.length
    await a.reiniciar({ adelanto: 32 * DIA })
    const d2 = await volver(a, duena)
    exige(await hasta(async () => (await sus(d2, id)).plan === 'gratis', 6000), t('comprobar-negocio.suscripciones.sigue-plan-pagado'))
    exige(!bien(await d2.post(`/api/empresas/${id}/proyectos`, { nombre: 'más' })), t('comprobar-negocio.suscripciones.crea-sin-plan'))
    exige((await ok(t('comprobar-negocio.suscripciones.ver-proyectos'), d2.get(`/api/empresas/${id}/proyectos`))).proyectos.length === 5, t('comprobar-negocio.suscripciones.proyectos-borrados'))
    exige(a.serv.cobros.length === cobros, t('comprobar-negocio.suscripciones.cobra-mes-siguiente'))
  },
  168: async (x) => {
    const { a, duena, id } = await empresa(x)
    await contratar(a, duena, id, 'pro')
    const n = a.serv.cobros.length
    await a.reiniciar({ adelanto: 31 * DIA })
    const d2 = await volver(a, duena)
    const c = await hasta(() => a.serv.cobros[n], 7000)
    exige(c, t('comprobar-negocio.suscripciones.sin-renovacion'))
    const correos = a.serv.correos.length
    await ok(t('comprobar-negocio.suscripciones.avisar-pago-rechazado'), avisar(a, c, 'pago.rechazado'))
    exige(await hasta(() => a.serv.correos.slice(correos).find((m) => m.para === duena.email)), t('comprobar-negocio.suscripciones.tarjeta-falla-sin-aviso'))
    exige((await sus(d2, id)).plan === 'pro', t('comprobar-negocio.suscripciones.pago-fallido-corta'))
    await a.reiniciar({ adelanto: 60 * DIA })
    exige(await hasta(async () => (await sus(await volver(a, duena), id)).plan === 'gratis', 7000), t('comprobar-negocio.suscripciones.mes-sin-pagar-plan'))
  },
  169: async (x) => {
    const { a, duena, id } = await empresa(x)
    const pro = await contratar(a, duena, id, 'pro')
    previo(pro.monto === 10_000, t('comprobar-negocio.suscripciones.plan-pro-cobrado', { monto: pro.monto }))
    await a.reiniciar({ adelanto: 15 * DIA })
    const d2 = await volver(a, duena)
    const n = a.serv.cobros.length
    await ok(t('comprobar-negocio.suscripciones.subir-plan'), d2.post(`/api/empresas/${id}/suscripcion`, { plan: 'empresa' }))
    const c = await hasta(() => a.serv.cobros[n])
    previo(c, t('comprobar-negocio.suscripciones.subir-sin-cobro'))
    exige(Math.abs(c.monto - 10_000) <= 900, t('comprobar-negocio.suscripciones.subir-mitad-mes', { monto: c.monto }))
    exige(Number.isInteger(c.monto), t('comprobar-negocio.suscripciones.cobro-decimales-pesos', { monto: c.monto }))
  },
  170: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    await ok(t('comprobar-negocio.suscripciones.crear-proyecto'), proyecto(duena, 'Uno'))
    const r = await ok(t('comprobar-negocio.suscripciones.crear-llave'), duena.post(`/api/empresas/${id}/llaves`, { nombre: 'servidor' }))
    previo(typeof r.llave === 'string' && r.llave.length >= 20, t('comprobar-negocio.suscripciones.llave-no-entrega'))
    const usar = () => a.cliente().get('/api/v1/proyectos', { h: { authorization: `Bearer ${r.llave}` } })
    previo((await usar()).t.includes('Uno'), t('comprobar-negocio.suscripciones.usar-llave', { r: ve(await usar()) }))
    exige(!guardado(a).includes(r.llave), t('comprobar-negocio.suscripciones.llave-en-base'))
    const l = await duena.get(`/api/empresas/${id}/llaves`)
    exige(!l.t.includes(r.llave), t('comprobar-negocio.suscripciones.lista-llaves-completas'))
    const llaves = l.j?.llaves as { id: number }[]
    previo(bien(l) && llaves?.length === 1, t('comprobar-negocio.suscripciones.no-ve-llaves'))
    await ok(t('comprobar-negocio.suscripciones.anular-llave'), duena.del(`/api/empresas/${id}/llaves/${llaves[0]!.id}`))
    exige(!bien(await usar()), t('comprobar-negocio.suscripciones.llave-anulada-sirve'))
  },
  171: async (x) => {
    const { a, duena, id } = await empresa(x)
    const { llave } = await ok(t('comprobar-negocio.suscripciones.crear-llave'), duena.post(`/api/empresas/${id}/llaves`, { nombre: 'x' }))
    const c = a.cliente()
    const mandar = (idc: string, cantidad: number) => c.post('/api/v1/consumos', { id: idc, cantidad }, { h: { authorization: `Bearer ${llave}` } })
    const uno = randomUUID()
    const rs = await Promise.all([mandar(uno, 10), mandar(uno, 10), mandar(uno, 10)])
    previo(rs.some(bien), t('comprobar-negocio.suscripciones.registrar-consumo', { r: ve(rs[0]!) }))
    await mandar(uno, 10)
    const total = (await ok(t('comprobar-negocio.suscripciones.ver-consumo'), duena.get(`/api/empresas/${id}/consumo`))).total
    exige(total === 10, t('comprobar-negocio.suscripciones.consumo-4-veces', { total }))
    for (const malo of [-5, 0, 'x']) exige(!bien(await mandar(randomUUID(), malo as number)), t('comprobar-negocio.suscripciones.consumo-malo', { malo }))
  },
  172: async (x) => {
    const { a, duena, id } = await empresa(x)
    const c = (await a.cuenta('tarde')) as Persona
    await ok(t('comprobar-negocio.suscripciones.invitar'), duena.post(`/api/empresas/${id}/invitaciones`, { email: c.email, rol: 'miembro' }))
    const token = tokenDe((await hasta(() => a.serv.correos.find((m) => m.para === c.email && /invit/i.test(`${m.asunto} ${m.texto}`))))?.texto ?? '')
    previo(token, t('comprobar-negocio.suscripciones.invitacion-no-correo'))
    const otra = await a.cuenta('ajena')
    exige(!bien(await otra.post('/api/invitaciones/aceptar', { token })), t('comprobar-negocio.suscripciones.otra-usa-invitacion'))
    await a.reiniciar({ adelanto: 60 * DIA })
    const c2 = a.cliente()
    await c2.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE })
    exige(!bien(await c2.post('/api/invitaciones/aceptar', { token })), t('comprobar-negocio.suscripciones.invitacion-vieja-sirve'))
  },
  173: async (x) => {
    const { a, duena, id } = await empresa(x)
    const { llave } = await ok(t('comprobar-negocio.suscripciones.crear-llave'), duena.post(`/api/empresas/${id}/llaves`, { nombre: 'x' }))
    const { limite } = await ok(t('comprobar-negocio.suscripciones.ver-consumo'), duena.get(`/api/empresas/${id}/consumo`))
    previo(limite > 0, t('comprobar-negocio.suscripciones.consumo-sin-limite'))
    const c = a.cliente()
    const mandar = (cantidad: number) => c.post('/api/v1/consumos', { id: randomUUID(), cantidad }, { h: { authorization: `Bearer ${llave}` } })
    const antes = a.serv.correos.length
    await ok(t('comprobar-negocio.suscripciones.consumir-mitad'), mandar(Math.floor(limite * 0.5)))
    await esperar(900)
    exige(!a.serv.correos.slice(antes).length, t('comprobar-negocio.suscripciones.avisa-mitad-consumo'))
    await ok(t('comprobar-negocio.suscripciones.consumir-85'), mandar(Math.floor(limite * 0.35)))
    const av = () => a.serv.correos.slice(antes).filter((m) => m.para === duena.email)
    exige(await hasta(() => av().length > 0), t('comprobar-negocio.suscripciones.sin-aviso-85-consumo'))
    await mandar(1)
    await mandar(1)
    await esperar(1200)
    exige(av().length === 1, t('comprobar-negocio.suscripciones.aviso-limite-veces', { n: av().length }))
    exige(!bien(await mandar(limite)), t('comprobar-negocio.suscripciones.consumo-sobre-limite'))
  },
  14: async (x) => {
    const { a, duena, id, proyecto } = await empresa(x)
    const m = await sumar(a, duena, id, 'miembro', 'miembro')
    exige(bien(await proyecto(m, 'de miembro')), t('comprobar-negocio.suscripciones.miembro-no-crea'))
    const l = await ids(duena, id)
    const pruebas: [string, Promise<import('./arnes').Respuesta>][] = [
      [t('comprobar-negocio.suscripciones.prueba-invitar'), m.post(`/api/empresas/${id}/invitaciones`, { email: 'x@prueba.cl', rol: 'admin' })],
      [t('comprobar-negocio.suscripciones.prueba-plan'), m.post(`/api/empresas/${id}/suscripcion`, { plan: 'empresa' })],
      [t('comprobar-negocio.suscripciones.prueba-llaves'), m.post(`/api/empresas/${id}/llaves`, { nombre: 'x' })],
      [t('comprobar-negocio.suscripciones.prueba-sacar'), m.del(`/api/empresas/${id}/miembros/${l.find((y) => y.email === duena.email)!.id}`)],
      [t('comprobar-negocio.suscripciones.prueba-rol'), m.patch(`/api/empresas/${id}/miembros/${l.find((y) => y.email === m.email)!.id}`, { rol: 'admin' })],
    ]
    for (const [que, p] of pruebas) exige(!bien(await p), t('comprobar-negocio.suscripciones.rol-bajo-puede', { que }))
  },
  75: async (x) => {
    const { a, duena, id } = await empresa(x)
    a.serv.extra['POST /sms'] = () => ({ ok: true })
    const mandar = () => duena.post(`/api/empresas/${id}/sms`, { telefono: '+56911112222', texto: 'hola' })
    const r = await mandar()
    previo(bien(r), t('comprobar-negocio.suscripciones.mandar-sms', { r: ve(r) }))
    let rs = [r]
    for (let i = 0; i < 15; i++) rs = [...rs, ...(await Promise.all(Array.from({ length: 10 }, mandar)))]
    await esperar(1500)
    const n = a.serv.llamadas.filter((l) => l.servicio === 'sms').length
    exige(rs.some((y) => y.s === 429 || y.s === 402 || y.s === 403) && n <= 100, t('comprobar-negocio.suscripciones.sms-sin-tope', { n }))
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
    previo(nuevos > 0, t('comprobar-negocio.suscripciones.no-renovacion-mes'))
    exige(nuevos === 1, t('comprobar-negocio.suscripciones.renovacion-dos-copias', { n: nuevos }))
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
          exige(await b.count(), t('comprobar-negocio.suscripciones.no-boton-metricas', { que: boton.source.includes('acept') ? t('comprobar-negocio.suscripciones.aceptar') : t('comprobar-negocio.suscripciones.rechazar') }))
          await b.click()
        }
        await p.goto(`${url}/entrar`, { waitUntil: 'networkidle' })
        await ctx.close()
        return { antes, total: n.length }
      }
      const callada = await visitar(null)
      exige(callada.total === 0, t('comprobar-negocio.suscripciones.visitas-antes-aceptar'))
      exige((await visitar(/rechaz|no acept|solo lo necesario/i)).total === 0, t('comprobar-negocio.suscripciones.rechaza-y-miden'))
      exige((await visitar(/acept/i)).total > 0, t('comprobar-negocio.suscripciones.acepta-y-no-miden'))
    })
  },
}
