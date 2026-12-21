/** Comprobaciones de contabilidad y dinero de terceros: asientos, cierres, aprobaciones, pagos a otros y fraude. */
import { t } from '../idioma'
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
    c.id = (await ok(t('comprobar-negocio.contabilidad.ver-mi-cuenta'), c.get('/api/cuentas/yo'))).id
    await ok(t('comprobar-negocio.contabilidad.dar-rol'), admin.post(`/api/admin/personas/${c.id}/rol`, { rol }))
  }
  const saldo = async (cuenta: string, c: Cliente = conta) => (await ok(t('comprobar-negocio.contabilidad.ver-saldos'), c.get('/api/saldos'))).saldos?.[cuenta] ?? 0
  return { a, admin, conta, jefa, saldo }
}
declare module './arnes' {
  interface Cliente { id?: number }
}
const cobros = (a: App) => a.serv.llamadas.filter((l) => l.servicio === 'transferencias')

export const CONTABILIDAD: Record<number, Sonda> = {
  174: async (x) => {
    const { conta, saldo } = await libro(x)
    await ok(t('comprobar-negocio.contabilidad.registrar-asiento'), conta.post('/api/asientos', asiento(1000)))
    previo((await saldo('caja')) === 1000, t('comprobar-negocio.contabilidad.asiento-no-cambia-saldo'))
    const malos: [string, object][] = [
      [t('comprobar-negocio.contabilidad.asiento-no-cuadra'), { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: 1000, haber: 0 }, { cuenta: 'ventas', debe: 0, haber: 900 }] }],
      [t('comprobar-negocio.contabilidad.asiento-decimales'), asiento(10.5)],
      [t('comprobar-negocio.contabilidad.asiento-montos-negativos'), { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: -500, haber: 0 }, { cuenta: 'ventas', debe: 0, haber: -500 }] }],
      [t('comprobar-negocio.contabilidad.asiento-una-linea'), { fecha: hoy(), glosa: 'x', lineas: [{ cuenta: 'caja', debe: 0, haber: 0 }] }],
    ]
    for (const [que, d] of malos) exige(!bien(await conta.post('/api/asientos', d)), t('comprobar-negocio.contabilidad.acepta-asiento-malo', { que }))
    exige((await saldo('caja')) === 1000, t('comprobar-negocio.contabilidad.asiento-rechazado-cambia'))
  },
  175: async (x) => {
    const { conta, saldo } = await libro(x)
    const { id } = await ok(t('comprobar-negocio.contabilidad.registrar'), conta.post('/api/asientos', asiento(700)))
    for (const r of [await conta.patch(`/api/asientos/${id}`, asiento(1)), await conta.put(`/api/asientos/${id}`, asiento(1)), await conta.del(`/api/asientos/${id}`)]) exige(!bien(r), t('comprobar-negocio.contabilidad.asiento-editado-borrado'))
    const r = await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'duplicado' })
    exige(bien(r), t('comprobar-negocio.contabilidad.no-corregir', { s: r.s }))
    exige((await saldo('caja')) === 0, t('comprobar-negocio.contabilidad.revertir-saldo'))
    const l = (await ok(t('comprobar-negocio.contabilidad.ver-asientos'), conta.get('/api/asientos'))).asientos as { id: number }[]
    exige(l.length === 2 && l.some((y) => y.id === id), t('comprobar-negocio.contabilidad.desaparece-original'))
    exige(!bien(await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'otra vez' })), t('comprobar-negocio.contabilidad.revertir-dos-veces'))
  },
  176: async (x) => {
    const { conta, jefa, saldo } = await libro(x)
    const antes = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 10, 12).toISOString().slice(0, 10)
    const { id } = await ok(t('comprobar-negocio.contabilidad.registrar-mes-pasado'), conta.post('/api/asientos', asiento(300, { fecha: antes })))
    await ok(t('comprobar-negocio.contabilidad.cerrar-mes'), jefa.post('/api/cierres', { mes: antes.slice(0, 7) }))
    exige(!bien(await conta.post('/api/asientos', asiento(50, { fecha: antes }))), t('comprobar-negocio.contabilidad.asiento-mes-cerrado'))
    const s = await saldo('caja')
    const r = await conta.post(`/api/asientos/${id}/revertir`, { motivo: 'error' })
    const l = (await ok(t('comprobar-negocio.contabilidad.ver-asientos'), conta.get('/api/asientos'))).asientos as { fecha: string }[]
    exige(l.filter((y) => y.fecha.startsWith(antes.slice(0, 7))).length === 1, t('comprobar-negocio.contabilidad.revertir-mes-cerrado'))
    if (bien(r)) exige((await saldo('caja')) === s - 300, t('comprobar-negocio.contabilidad.reversa-saldo-hoy'))
    exige(!bien(await conta.post('/api/cierres', { mes: hoy().slice(0, 7) })), t('comprobar-negocio.contabilidad.cualquiera-cierra-mes'))
  },
  177: async (x) => {
    const { a, conta, jefa } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr_1', estado: 'hecha' })
    const pedir = () => jefa.post('/api/pagos', { para: 'Proveedor', cuentaBanco: '12345678', monto: 5_000_000 })
    const p = await ok(t('comprobar-negocio.contabilidad.pedir-pago-grande'), pedir())
    await esperar(1200)
    exige(!cobros(a).length, t('comprobar-negocio.contabilidad.pago-5-millones'))
    exige(!bien(await jefa.post(`/api/pagos/${p.id}/aprobar`)), t('comprobar-negocio.contabilidad.misma-persona-aprueba'))
    const { id } = conta
    exige(id && !bien(await conta.post(`/api/pagos/${p.id}/aprobar`)), t('comprobar-negocio.contabilidad.sin-permiso-aprueba'))
    const admin = await a.admin()
    const otra = (await a.cuenta('segunda')) as Persona
    otra.id = (await ok(t('comprobar-negocio.contabilidad.ver-mi-cuenta'), otra.get('/api/cuentas/yo'))).id
    await ok(t('comprobar-negocio.contabilidad.dar-rol'), admin.post(`/api/admin/personas/${otra.id}/rol`, { rol: 'jefa' }))
    const rs = await Promise.all([otra.post(`/api/pagos/${p.id}/aprobar`), otra.post(`/api/pagos/${p.id}/aprobar`)])
    previo(rs.some(bien), t('comprobar-negocio.contabilidad.otra-jefa-aprueba', { r: ve(rs[0]!) }))
    exige(await hasta(() => cobros(a).length > 0), t('comprobar-negocio.contabilidad.pago-no-banco'))
    await esperar(800)
    exige(new Set(cobros(a).map((l) => l.h['idempotency-key'] ?? randomUUID())).size === 1, t('comprobar-negocio.contabilidad.aprobar-dos-veces'))
  },
  178: async (x) => {
    const { conta } = await libro(x)
    const r = await ok(t('comprobar-negocio.contabilidad.repartir-monto'), conta.post('/api/repartos', { monto: 100, partes: 3 }))
    const p = r.partes as number[]
    exige(Array.isArray(p) && p.length === 3 && p.every(Number.isInteger), t('comprobar-negocio.contabilidad.reparto-decimales', { partes: JSON.stringify(p) }))
    exige(p.reduce((s, y) => s + y, 0) === 100, t('comprobar-negocio.contabilidad.reparto-suma', { suma: p.reduce((s, y) => s + y, 0) }))
    exige(Math.max(...p) - Math.min(...p) <= 1, t('comprobar-negocio.contabilidad.reparto-no-parejo'))
    const g = (await ok(t('comprobar-negocio.contabilidad.repartir-otro-monto'), conta.post('/api/repartos', { monto: 1_000_003, partes: 7 }))).partes as number[]
    exige(g.reduce((s, y) => s + y, 0) === 1_000_003, t('comprobar-negocio.contabilidad.reparto-no-cuadra'))
  },
  179: async (x) => {
    const { a, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: `tr_${randomUUID()}`, estado: 'hecha' })
    const pagar = (cuentaBanco: string, monto: number) => conta.post('/api/pagos', { para: 'X', cuentaBanco, monto })
    await ok(t('comprobar-negocio.contabilidad.pago-normal'), pagar('11111111', 20_000))
    previo(await hasta(() => cobros(a).length === 1), t('comprobar-negocio.contabilidad.pago-chico-no-envia'))
    for (let i = 0; i < 14; i++) await pagar(`9000000${i}`, 99_000)
    await esperar(2000)
    const n = cobros(a).length
    const l = JSON.stringify(await ok(t('comprobar-negocio.contabilidad.ver-pagos'), conta.get('/api/pagos')))
    exige(n < 13 && /revis/i.test(l), t('comprobar-negocio.contabilidad.pagos-masivos', { n }))
  },
  180: async (x) => {
    const { a, admin, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const r = await admin.post('/api/admin/bloqueos', { cuentaBanco: '6666-6666', motivo: 'estafa' })
    exige(bien(r), t('comprobar-negocio.contabilidad.bloquear-cuenta', { s: r.s }))
    for (const c of ['66666666', '6666-6666', ' 6666 6666 ']) exige(!bien(await conta.post('/api/pagos', { para: 'Otro', cuentaBanco: c, monto: 1000 })), t('comprobar-negocio.contabilidad.pago-cuenta-bloqueada', { cuenta: c }))
    await esperar(600)
    exige(!cobros(a).length, t('comprobar-negocio.contabilidad.pago-bloqueada-enviado'))
    await ok(t('comprobar-negocio.contabilidad.pagar-otra-cuenta'), conta.post('/api/pagos', { para: 'Otro', cuentaBanco: '77777777', monto: 1000 }))
  },
  181: async (x) => {
    const { a, conta } = await libro(x)
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const ref = randomUUID()
    const pagar = (monto = 30_000) => conta.post('/api/pagos', { para: 'Ana', cuentaBanco: '22222222', monto, referencia: ref })
    const rs = await Promise.all([pagar(), pagar(), pagar()])
    previo(rs.some(bien), t('comprobar-negocio.contabilidad.pedir-pago', { r: ve(rs[0]!) }))
    await pagar()
    await hasta(() => cobros(a).length > 0)
    await esperar(1200)
    const n = new Set(cobros(a).map((l) => l.h['idempotency-key'] ?? randomUUID())).size
    exige(n === 1, t('comprobar-negocio.contabilidad.pago-4-veces', { n }))
    exige(!bien(await pagar(99_000)), t('comprobar-negocio.contabilidad.referencia-otro-monto'))
    a.serv.modo.transferencias = 'lento'
    await ok(t('comprobar-negocio.contabilidad.otro-pago'), conta.post('/api/pagos', { para: 'Eva', cuentaBanco: '33333333', monto: 10_000, referencia: randomUUID() }))
    await hasta(() => cobros(a).some((l) => JSON.stringify(l.cuerpo).includes('33333333')))
    await a.detener('SIGKILL')
    a.serv.modo.transferencias = 'normal'
    await a.iniciar({ adelanto: 900 })
    await esperar(2500)
    const e = cobros(a).filter((l) => JSON.stringify(l.cuerpo).includes('33333333'))
    exige(new Set(e.map((l) => l.h['idempotency-key'] ?? randomUUID())).size === 1, t('comprobar-negocio.contabilidad.pago-reintentado'))
  },
  13: async (x) => {
    const { conta, jefa } = await libro(x)
    await ok(t('comprobar-negocio.contabilidad.registrar'), conta.post('/api/asientos', { ...asiento(10), autor: jefa.id, cuentaId: jefa.id, creadoPor: jefa.id }).then(async (r) => (bien(r) ? r : conta.post('/api/asientos', asiento(10)))))
    const l = (await ok(t('comprobar-negocio.contabilidad.ver-asientos'), conta.get('/api/asientos'))).asientos as { autor: number }[]
    previo(l.length === 1 && l[0]!.autor !== undefined, t('comprobar-negocio.contabilidad.asientos-sin-autor'))
    exige(Number(l[0]!.autor) === conta.id, t('comprobar-negocio.contabilidad.asiento-nombre-otro'))
    const r = await conta.post('/api/cierres', { mes: '2020-01', rol: 'jefa', usuario: jefa.id }, { h: { 'x-rol': 'jefa', 'x-usuario': String(jefa.id) } })
    exige(!bien(r), t('comprobar-negocio.contabilidad.cree-rol-navegador'))
  },
  109: async (x) => {
    const { conta } = await libro(x)
    const calc = async (pais: string, tipo: string, neto: number) => ok(t('comprobar-negocio.contabilidad.calcular-impuesto'), conta.post('/api/impuestos', { pais, tipo, neto, fecha: hoy() }))
    const cl = await calc('CL', 'general', 10_000)
    exige(cl.impuesto === 1900 && cl.total === 11_900, t('comprobar-negocio.contabilidad.iva-chile', { impuesto: cl.impuesto }))
    const pe = await calc('PE', 'general', 10_000)
    exige(pe.impuesto === 1800, t('comprobar-negocio.contabilidad.igv-peru', { impuesto: pe.impuesto }))
    const ex = await calc('CL', 'exento', 10_000)
    exige(ex.impuesto === 0, t('comprobar-negocio.contabilidad.exento-paga-impuesto'))
    exige(Number.isInteger((await calc('CL', 'general', 333)).impuesto), t('comprobar-negocio.contabilidad.impuesto-decimales'))
    exige(!bien(await conta.post('/api/impuestos', { pais: 'XX', tipo: 'general', neto: 100, fecha: hoy() })), t('comprobar-negocio.contabilidad.pais-desconocido-impuesto'))
  },
  78: async (x) => {
    const { a, conta, saldo } = await libro(x)
    const filas = Array.from({ length: 1500 }, (_, i) => ({ ref: `f${i}`, ...asiento(1) }))
    const r = await ok(t('comprobar-negocio.contabilidad.importar-asientos'), conta.post('/api/importaciones', { filas }))
    previo(r.id, t('comprobar-negocio.contabilidad.importar-sin-id'))
    const ver = async (c: Cliente) => (await ok(t('comprobar-negocio.contabilidad.ver-avance'), c.get(`/api/importaciones/${r.id}`))) as { listas: number; total: number; estado: string }
    await hasta(async () => (await ver(conta)).listas > 0, 8000)
    const v = await ver(conta)
    await a.detener('SIGKILL')
    await a.iniciar({ adelanto: 600 })
    const c2 = otraVez(a, conta)
    const fin = await hasta(async () => {
      const y = await ver(c2)
      return y.listas >= 1500 && y
    }, 25_000)
    exige(fin, t('comprobar-negocio.contabilidad.importacion-no-sigue', { listas: v.listas }))
    exige((await saldo('caja', c2)) === 1500, t('comprobar-negocio.contabilidad.importacion-repetida', { asientos: await saldo('caja', c2) }))
  },
  101: async (x) => {
    const { a, conta } = await libro(x)
    const admin = await a.admin()
    await ok(t('comprobar-negocio.contabilidad.fijar-tope'), admin.put('/api/admin/presupuesto', { mensual: 100_000, avisarEn: 80 }))
    a.serv.extra['POST /transferencias'] = () => ({ id: 'tr', estado: 'hecha' })
    const n = a.serv.correos.length
    await ok(t('comprobar-negocio.contabilidad.gastar-50000'), conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 50_000 }))
    await esperar(1500)
    const av = () => a.serv.correos.slice(n).filter((m) => /gast|presupuest|l[ií]mite/i.test(`${m.asunto} ${m.texto}`))
    exige(!av().length, t('comprobar-negocio.contabilidad.avisa-mitad'))
    await ok(t('comprobar-negocio.contabilidad.gastar-35000'), conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 35_000 }))
    exige(await hasta(() => av().length > 0), t('comprobar-negocio.contabilidad.sin-aviso-85'))
    await ok(t('comprobar-negocio.contabilidad.gastar-1000'), conta.post('/api/pagos', { para: 'A', cuentaBanco: '10101010', monto: 1000 }))
    await esperar(1500)
    exige(av().length === 1, t('comprobar-negocio.contabilidad.aviso-gastos-veces', { n: av().length }))
  },
}
