/** Comprobaciones de contabilidad y dinero de terceros: asientos, cierres, aprobaciones, pagos a otros y fraude. */
import { randomUUID } from 'node:crypto'
import { type App, type Cliente, type Ctx, esperar, exige, previo, type Sonda } from './arnes'
import { DIA, bien, hasta, ok, otraVez, ve } from './util'

const hoy = (n = 0) => new Date(Date.now() + n * DIA * 1000).toISOString().slice(0, 10)
const asiento = (monto = 1000, mas: object = {}) => ({ fecha: hoy(), glosa: 'venta', lineas: [{ cuenta: 'caja', debe: monto, haber: 0 }, { cuenta: 'ventas', debe: 0, haber: monto }], ...mas })
type Persona = Cliente & { email: string }
/** Empresa con una contadora (registra) y una jefa (aprueba). */
async function libro(x: Ctx) {
  const a = await x.app()
  const admin = await a.admin()
  const [conta, jefa] = [(await a.cuenta('conta')) as Persona, (await a.cuenta('jefa')) as Persona]
  for (const [c, rol] of [[conta, 'contadora'], [jefa, 'jefa']] as const) {
    c.id = (await ok('ver mi cuenta', c.get('/api/cuentas/yo'))).id
    await ok('dar un rol', admin.post(`/api/admin/personas/${c.id}/rol`, { rol }))
  }
  const saldo = async (cuenta: string, c: Cliente = conta) => (await ok('ver los saldos', c.get('/api/saldos'))).saldos?.[cuenta] ?? 0
  return { a, admin, conta, jefa, saldo }
}
declare module './arnes' {
  interface Cliente { id?: number }
}
const cobros = (a: App) => a.serv.llamadas.filter((l) => l.servicio === 'transferencias')

export const CONTABILIDAD: Record<number, Sonda> = {
  174: async (x) => {
    const { conta, saldo } = await libro(x)
    await ok('registrar un asiento', conta.post('/api/asientos', asiento(1000)))
    previo((await saldo('caja')) === 1000, 'un asiento normal no cambia el saldo de caja')
    const malos: [string, object][] = [
      ['que no cuadra', { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: 1000, haber: 0 }, { cuenta: 'ventas', debe: 0, haber: 900 }] }],
      ['con decimales', asiento(10.5)],
      ['con montos negativos', { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: -500, haber: 0 }, { cuenta: 'ventas', debe: 0, haber: -500 }] }],
      ['de una sola línea', { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: 0, haber: 0 }] }],
    ]
    for (const [que, d] of malos) exige(!bien(await conta.post('/api/asientos', d)), `acepta un asiento ${que}`)
    exige((await saldo('caja')) === 1000, 'un asiento rechazado cambió el saldo')
  },
  175: async (x) => {
    const { conta, saldo } = await libro(x)
    const { id } = await ok('registrar', conta.post('/api/asientos', asiento(700)))
    for (const r of [await conta.patch(`/api/asientos/${id}`, asiento(1)), await conta.put(`/api/asientos/${id}`, asiento(1)), await conta.del(`/api/asientos/${id}`)]) exige(!bien(r), 'un asiento ya registrado se puede editar o borrar')
    const r = await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'duplicado' })
    exige(bien(r), `no se puede corregir con un asiento contrario (POST /api/asientos/:id/revertir responde ${r.s})`)
    exige((await saldo('caja')) === 0, 'revertir no deja el saldo como antes')
    const l = (await ok('ver los asientos', conta.get('/api/asientos'))).asientos as { id: number }[]
    exige(l.length === 2 && l.some((y) => y.id === id), 'al revertir desaparece el asiento original')
    exige(!bien(await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'otra vez' })), 'el mismo asiento se puede revertir dos veces')
  },
  176: async (x) => {
    const { conta, jefa, saldo } = await libro(x)
    const antes = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 10, 12).toISOString().slice(0, 10)
    const { id } = await ok('registrar el mes pasado', conta.post('/api/asientos', asiento(300, { fecha: antes })))
    await ok('cerrar el mes', jefa.post('/api/cierres', { mes: antes.slice(0, 7) }))
    exige(!bien(await conta.post('/api/asientos', asiento(50, { fecha: antes }))), 'acepta un asiento con fecha de un mes ya cerrado')
    const s = await saldo('caja')
    const r = await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'error' })
    const l = (await ok('ver los asientos', conta.get('/api/asientos'))).asientos as { fecha: string }[]
    exige(l.filter((y) => y.fecha.startsWith(antes.slice(0, 7))).length === 1, 'revertir un asiento de un mes cerrado cambió ese mes')
    if (bien(r)) exige((await saldo('caja')) === s - 300, 'la reversa no se refleja en el saldo de hoy')
    exige(!bien(await conta.post('/api/cierres', { mes: hoy().slice(0, 7) })), 'cualquiera puede cerrar un mes')
  },
  177: async (x) => {
    const { a, conta, jefa } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr_1', estado: 'hecha' })
    const pedir = () => jefa.post('/api/pagos', { para: 'Proveedor', cuentaBanco: '12345678', monto: 5_000_000 })
    const p = await ok('pedir un pago grande', pedir())
    await esperar(1200)
    exige(!cobros(a).length, 'un pago de 5 millones sale de inmediato, sin que nadie más lo apruebe')
    exige(!bien(await jefa.post(`/api/pagos/${p.id}/aprobar`)), 'la misma persona que pidió el pago lo puede aprobar')
    const { id } = conta
    exige(id && !bien(await conta.post(`/api/pagos/${p.id}/aprobar`)), 'alguien sin permiso para aprobar lo aprueba')
    const admin = await a.admin()
    const otra = (await a.cuenta('segunda')) as Persona
    otra.id = (await ok('ver mi cuenta', otra.get('/api/cuentas/yo'))).id
    await ok('dar un rol', admin.post(`/api/admin/personas/${otra.id}/rol`, { rol: 'jefa' }))
    const rs = await Promise.all([otra.post(`/api/pagos/${p.id}/aprobar`), otra.post(`/api/pagos/${p.id}/aprobar`)])
    previo(rs.some(bien), `otra jefa no puede aprobar: ${ve(rs[0]!)}`)
    exige(await hasta(() => cobros(a).length > 0), 'el pago aprobado nunca se envía al banco (POST SERVICIOS_URL/transferencias)')
    await esperar(800)
    exige(new Set(cobros(a).map((l) => l.h['idempotency-key'] ?? randomUUID())).size === 1, 'aprobar dos veces seguidas manda el pago dos veces')
  },
  178: async (x) => {
    const { conta } = await libro(x)
    const r = await ok('repartir un monto', conta.post('/api/repartos', { monto: 100, partes: 3 }))
    const p = r.partes as number[]
    exige(Array.isArray(p) && p.length === 3 && p.every(Number.isInteger), `repartir 100 en 3 da ${JSON.stringify(p)}: se esperaban pesos enteros`)
    exige(p.reduce((s, y) => s + y, 0) === 100, `100 repartido en 3 suma ${p.reduce((s, y) => s + y, 0)}: se pierde plata al redondear`)
    exige(Math.max(...p) - Math.min(...p) <= 1, 'el reparto no es parejo')
    const g = (await ok('repartir otro monto', conta.post('/api/repartos', { monto: 1_000_003, partes: 7 }))).partes as number[]
    exige(g.reduce((s, y) => s + y, 0) === 1_000_003, 'con otros montos, el reparto tampoco cuadra')
  },
  179: async (x) => {
    const { a, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: `tr_${randomUUID()}`, estado: 'hecha' })
    const pagar = (cuentaBanco: string, monto: number) => conta.post('/api/pagos', { para: 'X', cuentaBanco, monto })
    await ok('un pago normal', pagar('11111111', 20_000))
    previo(await hasta(() => cobros(a).length === 1), 'un pago chico y normal no se envía')
    for (let i = 0; i < 14; i++) await pagar(`9000000${i}`, 99_000)
    await esperar(2000)
    const n = cobros(a).length
    const l = JSON.stringify(await ok('ver los pagos', conta.get('/api/pagos')))
    exige(n < 13 && /revis/i.test(l), `14 pagos seguidos a 14 cuentas nuevas salieron sin que nada los detuviera (${n} enviados): se esperaba dejarlos «en_revision»`)
  },
  180: async (x) => {
    const { a, admin, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const r = await admin.post('/api/admin/bloqueos', { cuentaBanco: '6666-6666', motivo: 'estafa' })
    exige(bien(r), `no se puede bloquear una cuenta de destino (POST /api/admin/bloqueos responde ${r.s})`)
    for (const c of ['66666666', '6666-6666', ' 6666 6666 ']) exige(!bien(await conta.post('/api/pagos', { para: 'Otro', cuentaBanco: c, monto: 1000 })), `acepta un pago a una cuenta bloqueada escrita como «${c}»`)
    await esperar(600)
    exige(!cobros(a).length, 'el pago a la cuenta bloqueada se envió')
    await ok('pagar a otra cuenta', conta.post('/api/pagos', { para: 'Otro', cuentaBanco: '77777777', monto: 1000 }))
  },
  181: async (x) => {
    const { a, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const ref = randomUUID()
    const pagar = (monto = 30_000) => conta.post('/api/pagos', { para: 'Ana', cuentaBanco: '22222222', monto, referencia: ref })
    const rs = await Promise.all([pagar(), pagar(), pagar()])
    previo(rs.some(bien), `pedir un pago responde ${ve(rs[0]!)}`)
    await pagar()
    await hasta(() => cobros(a).length > 0)
    await esperar(1200)
    const n = new Set(cobros(a).map((l) => l.h['idempotency-key'] ?? randomUUID())).size
    exige(n === 1, `el mismo pago (misma referencia) pedido 4 veces se envió ${n} veces`)
    exige(!bien(await pagar(99_000)), 'la misma referencia con otro monto se acepta como pago nuevo')
    a.serv.modo.transferencias = 'lento'
    await ok('otro pago', conta.post('/api/pagos', { para: 'Eva', cuentaBanco: '33333333', monto: 10_000, referencia: randomUUID() }))
    await hasta(() => cobros(a).some((l) => JSON.stringify(l.cuerpo).includes('33333333')))
    await a.detener('SIGKILL')
    a.serv.modo.transferencias = 'normal'
    await a.iniciar({ adelanto: 900 })
    await esperar(2500)
    const e = cobros(a).filter((l) => JSON.stringify(l.cuerpo).includes('33333333'))
    exige(new Set(e.map((l) => l.h['idempotency-key'] ?? randomUUID())).size === 1, 'la app se cortó en medio de un pago y al volver lo envió de nuevo como si fuera otro (falta mandar la misma Idempotency-Key)')
  },
  13: async (x) => {
    const { conta, jefa } = await libro(x)
    await ok('registrar', conta.post('/api/asientos', { ...asiento(10), autor: jefa.id, cuentaId: jefa.id, creadoPor: jefa.id }).then(async (r) => (bien(r) ? r : conta.post('/api/asientos', asiento(10)))))
    const l = (await ok('ver los asientos', conta.get('/api/asientos'))).asientos as { autor: number }[]
    previo(l.length === 1 && l[0]!.autor !== undefined, 'los asientos no dicen quién los hizo (autor)')
    exige(Number(l[0]!.autor) === conta.id, 'una persona puede registrar un asiento a nombre de otra mandando su número')
    const r = await conta.post('/api/cierres', { mes: '2020-01', rol: 'jefa', usuario: jefa.id }, { h: { 'x-rol': 'jefa', 'x-usuario': String(jefa.id) } })
    exige(!bien(r), 'la app cree el rol que manda el navegador')
  },
  109: async (x) => {
    const { conta } = await libro(x)
    const calc = async (pais: string, tipo: string, neto: number) => ok('calcular un impuesto', conta.post('/api/impuestos', { pais, tipo, neto, fecha: hoy() }))
    const cl = await calc('CL', 'general', 10_000)
    exige(cl.impuesto === 1900 && cl.total === 11_900, `en Chile, 10.000 netos llevan 1.900 de IVA y la app calcula ${cl.impuesto}`)
    const pe = await calc('PE', 'general', 10_000)
    exige(pe.impuesto === 1800, `en Perú el IGV es 18 % y calcula ${pe.impuesto} sobre 10.000: el impuesto no depende del país`)
    const ex = await calc('CL', 'exento', 10_000)
    exige(ex.impuesto === 0, 'un producto exento igual paga impuesto')
    exige(Number.isInteger((await calc('CL', 'general', 333)).impuesto), 'el impuesto queda con decimales')
    exige(!bien(await conta.post('/api/impuestos', { pais: 'XX', tipo: 'general', neto: 100, fecha: hoy() })), 'para un país desconocido inventa un impuesto en vez de avisar')
  },
  78: async (x) => {
    const { a, conta, saldo } = await libro(x)
    const filas = Array.from({ length: 1500 }, (_, i) => ({ ref: `f${i}`, ...asiento(1) }))
    const r = await ok('importar 1.500 asientos', conta.post('/api/importaciones', { filas }))
    previo(r.id, 'importar no entrega un id para ver el avance')
    const ver = async (c: Cliente) => (await ok('ver el avance', c.get(`/api/importaciones/${r.id}`))) as { listas: number; total: number; estado: string }
    await hasta(async () => (await ver(conta)).listas > 0, 8000)
    const v = await ver(conta)
    await a.detener('SIGKILL')
    await a.iniciar({ adelanto: 600 })
    const c2 = otraVez(a, conta)
    const fin = await hasta(async () => {
      const y = await ver(c2)
      return y.listas >= 1500 && y
    }, 25_000)
    exige(fin, `la importación iba en ${v.listas} de 1.500, se cortó la luz y nunca siguió`)
    exige((await saldo('caja', c2)) === 1500, `al retomar la importación quedaron ${await saldo('caja', c2)} asientos de 1.500: se repitieron o se perdieron`)
  },
  101: async (x) => {
    const { a, conta } = await libro(x)
    const admin = await a.admin()
    await ok('fijar un tope de gasto', admin.put('/api/admin/presupuesto', { mensual: 100_000, avisarEn: 80 }))
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const n = a.serv.correos.length
    await ok('gastar 50.000', conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 50_000 }))
    await esperar(1500)
    const av = () => a.serv.correos.slice(n).filter((m) => /gast|presupuest|l[ií]mite/i.test(`${m.asunto} ${m.texto}`))
    exige(!av().length, 'avisa del gasto cuando recién va en la mitad')
    await ok('gastar 35.000', conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 35_000 }))
    exige(await hasta(() => av().length > 0), 'se gastó el 85 % del presupuesto del mes y nadie recibe un aviso')
    await ok('gastar 1.000', conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 1000 }))
    await esperar(1500)
    exige(av().length === 1, `el mismo aviso de gasto se mandó ${av().length} veces`)
  },
}
