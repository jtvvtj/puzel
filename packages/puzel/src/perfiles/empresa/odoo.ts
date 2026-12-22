/**
 * Adaptador de Odoo por JSON-RPC (/jsonrpc, servicio «object», `execute_kw`), con usuario y contraseña en cada
 * pedido. Probado con la imagen oficial odoo:19.0-20261215 y los módulos account (facturas) y stock.
 *
 * En Odoo los contactos los ven todos los empleados de la empresa (así está hecho); «solo lo mío» existe en ventas y
 * CRM, que no se instalan: WEB-08 queda «no aplica». Multiempresa sí (res.company y company_ids del usuario).
 */
import { t as tr } from '../../idioma'
import { randomBytes } from 'node:crypto'
import { pedir, type Adaptador, type Factura, type Intento, type Sesion } from './adaptador'

export interface OpcOdoo {
  base: string
  db: string
  admin: { login: string; clave: string }
  version?: string
  respaldo?: { respaldar(): Promise<void>; restaurar(): Promise<void> }
}

class ErrorOdoo extends Error {
  constructor(
    msg: string,
    readonly estado: number,
  ) {
    super(msg)
  }
}

export function adaptadorOdoo(o: OpcOdoo): Adaptador {
  const rpc = async (service: string, method: string, args: unknown[]): Promise<unknown> => {
    const x = await pedir(o.base, 'POST', '/jsonrpc', { cuerpo: { jsonrpc: '2.0', method: 'call', params: { service, method, args } }, timeout: 120_000 })
    const j = x.json as { result?: unknown; error?: { message?: string; data?: { message?: string; name?: string } } } | null
    if (x.estado !== 200 || !j) throw new ErrorOdoo(tr('motor-empresa.odoo_respondio', { estado: x.estado }), x.estado)
    if (j.error) throw new ErrorOdoo(`${(j.error.data?.name ?? '').split('.').pop()}: ${j.error.data?.message ?? j.error.message ?? 'error'}`.replace(/\s+/g, ' ').slice(0, 200), 200)
    return j.result
  }
  const ejecutar = (s: Sesion, modelo: string, metodo: string, args: unknown[], kw: Record<string, unknown> = {}) => rpc('object', 'execute_kw', [o.db, Number(s.id), String(s.datos.clave), modelo, metodo, args, kw])
  /** Lo intenta y lo traduce a Intento (nunca lanza por errores de Odoo). */
  const intentar = async (f: () => Promise<unknown>): Promise<Intento> => {
    try {
      await f()
      return { hecho: true, estado: 200 }
    } catch (e) {
      return { hecho: false, estado: e instanceof ErrorOdoo ? e.estado : 0, detalle: e instanceof Error ? e.message : String(e) }
    }
  }
  const ids = new Map<string, number>()
  const ref = async (s: Sesion, xmlid: string): Promise<number> => {
    if (ids.has(xmlid)) return ids.get(xmlid)!
    const [modulo, nombre] = xmlid.split('.')
    const r = (await ejecutar(s, 'ir.model.data', 'search_read', [[['module', '=', modulo], ['name', '=', nombre]]], { fields: ['res_id'], limit: 1 })) as { res_id: number }[]
    if (!r[0]) throw new Error(tr('motor-empresa.odoo_no_encontre', { que: xmlid }))
    ids.set(xmlid, r[0].res_id)
    return r[0].res_id
  }
  let adminSesion: Sesion | null = null
  const bodega: { stock?: number; clientes?: number; salida?: number } = {}
  const prepararBodega = async (s: Sesion) => {
    if (bodega.stock) return
    const [w] = (await ejecutar(s, 'stock.warehouse', 'search_read', [[]], { fields: ['lot_stock_id', 'out_type_id'], limit: 1 })) as { lot_stock_id: [number]; out_type_id: [number] }[]
    if (!w) throw new Error(tr('motor-empresa.dice.odoo_no_tiene_bodega_esta_el_modulo_de_inventario'))
    bodega.stock = w.lot_stock_id[0]
    bodega.salida = w.out_type_id[0]
    bodega.clientes = await ref(s, 'stock.stock_location_customers')
  }
  const leerF = async (s: Sesion, id: string): Promise<Factura> => {
    const r = (await ejecutar(s, 'account.move', 'search_read', [[['id', '=', Number(id)]]], { fields: ['name', 'state', 'amount_total'] })) as { name: string; state: string; amount_total: number }[]
    const f = r[0]
    if (!f) return { existe: false, numero: null, estado: 'otro', total: null }
    return { existe: true, numero: f.state === 'posted' && f.name && f.name !== '/' ? f.name : null, estado: f.state === 'draft' ? 'borrador' : f.state === 'posted' ? 'emitida' : f.state === 'cancel' ? 'cancelada' : 'otro', total: f.amount_total }
  }
  return {
    sistema: `Odoo${o.version ? ` ${o.version}` : ''}`,
    clase: 'erp',
    base: o.base,
    entrada: '/web/login',
    salud: ['/web/health'],
    privadas: [
      { metodo: 'POST', ruta: '/json/2/res.partner/search_read', cuerpo: { domain: [], fields: ['name'] } },
      { metodo: 'POST', ruta: '/web/dataset/call_kw/res.partner/search_read', cuerpo: { jsonrpc: '2.0', method: 'call', params: { model: 'res.partner', method: 'search_read', args: [[]], kwargs: { fields: ['name'] } } } },
      // con una contraseña inventada para el administrador
      { metodo: 'POST', ruta: '/jsonrpc', cuerpo: { jsonrpc: '2.0', method: 'call', params: { service: 'object', method: 'execute_kw', args: [o.db, 2, 'clave-inventada', 'res.partner', 'search_read', [[]], { fields: ['name'] }] } } },
      '/web/image/res.partner/3/avatar_128',
    ],
    noAplica: { 'WEB-08': tr('motor-empresa.dice.en_odoo_los_contactos_los_ven_todos_los_empleados_de_la_empresa_asi_es') },
    noSabe: o.respaldo ? {} : { respaldar: tr('motor-empresa.dice.no_se_como_respaldar_esta_instalacion_de_odoo'), restaurar: tr('motor-empresa.dice.no_se_como_restaurarla') },
    acciones: {
      async entrarAdmin() {
        const uid = await rpc('common', 'login', [o.db, o.admin.login, o.admin.clave]).catch(() => false)
        if (!uid) throw new Error(tr('motor-empresa.dice.odoo_no_me_dejo_entrar_como_administrador'))
        adminSesion = { usuario: o.admin.login, id: String(uid), datos: { clave: o.admin.clave } }
        return adminSesion
      },
      async crearUsuario(admin, u) {
        const grupos = ['base.group_user', 'base.group_partner_manager', ...(u.facturas ? ['account.group_account_invoice'] : []), ...(u.gestionaUsuarios ? ['base.group_erp_manager'] : [])]
        const empresa = u.empresa ? Number(u.empresa) : ((await ejecutar(admin, 'res.users', 'read', [[Number(admin.id)], ['company_id']])) as { company_id: [number] }[])[0]!.company_id[0]
        const clave = `Pz-${randomBytes(12).toString('hex')}`
        const id = (await ejecutar(admin, 'res.users', 'create', [{ name: u.login, login: u.login, password: clave, company_id: empresa, company_ids: [[6, 0, [empresa]]], group_ids: [[6, 0, await Promise.all(grupos.map((g) => ref(admin, g)))]] }])) as number
        return { usuario: u.login, id: String(id), datos: { clave, empresa } }
      },
      async quitarAcceso(admin, u) {
        await ejecutar(admin, 'res.users', 'write', [[Number(u.id)], { active: false }])
      },
      async usar(s) {
        return intentar(() => ejecutar(s, 'res.partner', 'search_read', [[]], { fields: ['name'], limit: 1 }))
      },
      async accionDeAdmin(s) {
        const n = `intruso${randomBytes(3).toString('hex')}`
        return intentar(() => ejecutar(s, 'res.users', 'create', [{ name: n, login: n }]))
      },
      async hacerseAdmin(s) {
        const sistema = await ref(adminSesion ?? s, 'base.group_system')
        const x = await intentar(() => ejecutar(s, 'res.users', 'write', [[Number(s.id)], { group_ids: [[4, sistema]] }]))
        if (!x.hecho || !adminSesion) return x
        const r = (await ejecutar(adminSesion, 'res.users', 'read', [[Number(s.id)], ['all_group_ids']])) as { all_group_ids: number[] }[]
        return { ...x, hecho: r[0]!.all_group_ids.includes(sistema) }
      },
      async crearEmpresa(admin, nombre) {
        const id = (await ejecutar(admin, 'res.company', 'create', [{ name: nombre }])) as number
        // su plan de cuentas (sin él no puede facturar); si no se puede, la regla lo dirá
        await ejecutar(admin, 'account.chart.template', 'try_loading', [[], 'generic_coa', id], { context: { allowed_company_ids: [id] } }).catch(() => null)
        // el administrador también entra a la empresa nueva (para poder prepararla)
        await ejecutar(admin, 'res.users', 'write', [[Number(admin.id)], { company_ids: [[4, id]] }])
        return String(id)
      },
      async crearRegistro(s, r) {
        // un contacto creado por alguien de una empresa queda en esa empresa (sin empresa, Odoo lo comparte con todas)
        const empresa = r.empresa ?? s.datos.empresa
        return String(await ejecutar(s, 'res.partner', 'create', [{ name: r.nombre, ...(empresa ? { company_id: Number(empresa) } : {}) }]))
      },
      async leerRegistro(s, id) {
        try {
          const r = (await ejecutar(s, 'res.partner', 'read', [[Number(id)], ['name']])) as { name: string }[]
          return { hecho: !!r[0], estado: 200, nombre: r[0]?.name }
        } catch (e) {
          return { hecho: false, estado: e instanceof ErrorOdoo ? e.estado : 0, detalle: e instanceof Error ? e.message : String(e) }
        }
      },
      async editarRegistro(s, id, nombre) {
        return intentar(() => ejecutar(s, 'res.partner', 'write', [[Number(id)], { name: nombre }]))
      },
      async borrarRegistro(s, id) {
        return intentar(() => ejecutar(s, 'res.partner', 'unlink', [[Number(id)]]))
      },
      async listarRegistros(s, texto) {
        const r = (await ejecutar(s, 'res.partner', 'search_read', [[['name', 'ilike', texto]]], { fields: ['name'], limit: 500 }).catch(() => [])) as { name: string }[]
        return r.map((x) => x.name)
      },
      async crearFactura(s, f) {
        const empresa = f.empresa ?? s.datos.empresa
        const lineas = f.mala ? [] : [[0, 0, { name: 'Servicio de prueba', quantity: 1, price_unit: f.monto, tax_ids: [[6, 0, []]] }]]
        return String(await ejecutar(s, 'account.move', 'create', [{ move_type: 'out_invoice', partner_id: Number(f.cliente), invoice_line_ids: lineas, ...(empresa ? { company_id: Number(empresa) } : {}) }]))
      },
      async emitirFactura(s, id) {
        const x = await intentar(() => ejecutar(s, 'account.move', 'action_post', [[Number(id)]]))
        return { ...x, hecho: x.hecho && (await leerF(s, id)).estado === 'emitida' }
      },
      leerFactura: leerF,
      async editarFactura(s, id) {
        const [m] = (await ejecutar(s, 'account.move', 'read', [[Number(id)], ['invoice_line_ids']])) as { invoice_line_ids: number[] }[]
        const linea = m?.invoice_line_ids[0]
        return intentar(() => ejecutar(s, 'account.move', 'write', [[Number(id)], { invoice_line_ids: [[1, linea, { price_unit: 999_999 }]] }]))
      },
      async borrarFactura(s, id) {
        return intentar(() => ejecutar(s, 'account.move', 'unlink', [[Number(id)]]))
      },
      async cancelarFactura(s, id) {
        // nota de crédito con el asistente de Odoo (lo que pide la ley); la original sigue emitida
        return intentar(async () => {
          const w = await ejecutar(s, 'account.move.reversal', 'create', [{ move_ids: [[6, 0, [Number(id)]]], reason: 'Anulación (prueba de Puzel)', journal_id: ((await ejecutar(s, 'account.move', 'read', [[Number(id)], ['journal_id']])) as { journal_id: [number] }[])[0]!.journal_id[0] }])
          const r = (await ejecutar(s, 'account.move.reversal', 'refund_moves', [[w]])) as { res_id?: number }
          if (r?.res_id) await ejecutar(s, 'account.move', 'action_post', [[r.res_id]])
        })
      },
      async crearProducto(s, p) {
        await prepararBodega(s)
        const id = (await ejecutar(s, 'product.product', 'create', [{ name: p.nombre, type: 'consu', is_storable: true }])) as number
        if (p.stock) {
          const q = await ejecutar(s, 'stock.quant', 'create', [{ product_id: id, location_id: bodega.stock, inventory_quantity: p.stock }], { context: { inventory_mode: true } })
          await ejecutar(s, 'stock.quant', 'action_apply_inventory', [[q]], { context: { inventory_mode: true } })
        }
        return String(id)
      },
      async sacarStock(s, producto, cantidad) {
        await prepararBodega(s)
        // un despacho al cliente, con la cantidad hecha, y se valida
        return intentar(async () => {
          const pk = await ejecutar(s, 'stock.picking', 'create', [{ picking_type_id: bodega.salida, location_id: bodega.stock, location_dest_id: bodega.clientes, move_ids: [[0, 0, { product_id: Number(producto), product_uom_qty: cantidad, location_id: bodega.stock, location_dest_id: bodega.clientes }]] }])
          await ejecutar(s, 'stock.picking', 'action_confirm', [[pk]])
          await ejecutar(s, 'stock.picking', 'action_assign', [[pk]])
          const [p] = (await ejecutar(s, 'stock.picking', 'read', [[pk], ['move_ids']])) as { move_ids: number[] }[]
          await ejecutar(s, 'stock.move', 'write', [p!.move_ids, { quantity: cantidad, picked: true }])
          const r = await ejecutar(s, 'stock.picking', 'button_validate', [[pk]])
          if (r && typeof r === 'object') throw new ErrorOdoo(tr('motor-empresa.dice.odoo_pidio_confirmar_en_un_asistente_no_valido'), 200)
          const [d] = (await ejecutar(s, 'stock.picking', 'read', [[pk], ['state']])) as { state: string }[]
          if (d?.state !== 'done') throw new ErrorOdoo(tr('motor-empresa.odoo_despacho', { estado: d?.state }), 200)
        })
      },
      async leerStock(s, producto) {
        const [p] = (await ejecutar(s, 'product.product', 'read', [[Number(producto)], ['qty_available']])) as { qty_available: number }[]
        return Number(p?.qty_available ?? 0)
      },
      async historial(s, id) {
        const ms = (await ejecutar(s, 'mail.message', 'search_read', [[['model', '=', 'res.partner'], ['res_id', '=', Number(id)], ['tracking_value_ids', '!=', false]]], { fields: ['author_id', 'date', 'tracking_value_ids'] })) as { author_id: [number, string] | false; date: string; tracking_value_ids: number[] }[]
        const fuera = []
        for (const m of ms) {
          const vs = (await ejecutar(s, 'mail.tracking.value', 'read', [m.tracking_value_ids, ['old_value_char', 'new_value_char']])) as { old_value_char: string | false; new_value_char: string | false }[]
          for (const v of vs) fuera.push({ usuario: m.author_id ? m.author_id[1] : undefined, cuando: m.date, antes: v.old_value_char || '', despues: v.new_value_char || '' })
        }
        if (fuera.length) return fuera
        // sin seguimiento de campos: al menos quién y cuándo cambió por última vez
        const [p] = (await ejecutar(s, 'res.partner', 'read', [[Number(id)], ['write_uid', 'write_date']])) as { write_uid: [number, string] | false; write_date: string }[]
        return p?.write_uid ? [{ usuario: p.write_uid[1], cuando: p.write_date }] : []
      },
      ...(o.respaldo ? { respaldar: () => o.respaldo!.respaldar(), restaurar: () => o.respaldo!.restaurar() } : {}),
    },
  }
}

/** Cambia la contraseña del administrador que trae Odoo al crear la base (admin/admin) por una nueva, por la API. */
export async function cambiarClaveAdmin(base: string, db: string, nueva: string): Promise<boolean> {
  const call = async (service: string, method: string, args: unknown[]) => ((await pedir(base, 'POST', '/jsonrpc', { cuerpo: { jsonrpc: '2.0', method: 'call', params: { service, method, args } } })).json as { result?: unknown } | null)?.result
  const uid = await call('common', 'login', [db, 'admin', 'admin'])
  if (!uid) return false
  await call('object', 'execute_kw', [db, uid, 'admin', 'res.users', 'write', [[uid], { password: nueva }]])
  return !!(await call('common', 'login', [db, 'admin', nueva]))
}
