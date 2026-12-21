/**
 * Servidores de mentira que hablan como Dolibarr, InvenTree, Odoo, Twenty y ERPNext (solo lo que usan los
 * adaptadores), sobre el mismo núcleo de negocio (nucleo.ts). Sin Docker: corren en la suite normal.
 */
import { randomBytes } from 'node:crypto'
import { createServer, type IncomingHttpHeaders } from 'node:http'
import type { AddressInfo } from 'node:net'
import { Nucleo, Rechazo, responder, type Usuario } from './nucleo'

interface Pedido {
  metodo: string
  ruta: string
  q: URLSearchParams
  cuerpo: any
  cab: IncomingHttpHeaders
}
type Manejador = (p: Pedido) => Promise<{ estado: number; cuerpo: unknown; cabeceras?: Record<string, string> }>

export async function servir(h: Manejador): Promise<{ base: string; cerrar: () => Promise<void> }> {
  const srv = createServer((req, res) => {
    let datos = ''
    req.on('data', (d) => (datos += d))
    req.on('end', async () => {
      const u = new URL(req.url ?? '/', 'http://x')
      let cuerpo: unknown = null
      try {
        cuerpo = datos ? JSON.parse(datos) : null
      } catch {
        cuerpo = Object.fromEntries(new URLSearchParams(datos))
      }
      const r = await h({ metodo: req.method ?? 'GET', ruta: decodeURIComponent(u.pathname), q: u.searchParams, cuerpo, cab: req.headers }).catch((e: Error) => ({ estado: 500, cuerpo: { error: e.message } }))
      res.writeHead(r.estado, { 'content-type': 'application/json', ...('cabeceras' in r ? r.cabeceras : {}) })
      res.end(JSON.stringify(r.cuerpo))
    })
  })
  await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok))
  return { base: `http://127.0.0.1:${(srv.address() as AddressInfo).port}`, cerrar: () => new Promise((ok) => srv.close(() => ok())) }
}
const nuevaLlave = () => randomBytes(16).toString('hex')
const no = (estado: number, m = 'no') => ({ estado, cuerpo: { error: { code: estado, message: m }, detail: m } })
const salud = (n: Nucleo) => ({ estado: 200, cuerpo: n.f.saludFiltra ? { status: 'ok', db: 'postgres://app:secreta@db/app', path: '/var/www/html' } : { status: 'ok' } })

// ---------------------------------------------------------------- Dolibarr

export function dolibarrFalso(n: Nucleo) {
  const llaves = new Map<string, number>()
  const consola = async (args: string[]) => {
    const [que, id, ...resto] = args
    const u = n.usuarios.get(Number(id))!
    if (que === 'permisos') {
      u.facturas = resto.includes('12')
      u.gestiona = resto.includes('253')
      return 'ok'
    }
    const t = randomBytes(20).toString('hex')
    llaves.set(t, u.id)
    return t
  }
  const h: Manejador = async ({ metodo, ruta, q, cuerpo, cab }) => {
    const r = ruta.replace(/^\/api\/index\.php/, '')
    if (r === '/status') return n.f.saludFiltra ? salud(n) : no(401, 'Unauthorized')
    if (metodo === 'POST' && r === '/login') {
      const u = n.porLogin(cuerpo.login)
      if (!u || u.clave !== cuerpo.password) return no(403)
      const t = nuevaLlave()
      llaves.set(t, u.id)
      return { estado: 200, cuerpo: { success: { token: t } } }
    }
    let u: Usuario
    try {
      u = n.vigente(n.usuarios.get(llaves.get(String(cab.dolapikey)) ?? -1))
    } catch (e) {
      if (n.f.sinSesionVe && metodo === 'GET' && r === '/thirdparties') return { estado: 200, cuerpo: [...n.registros.values()].map((x) => ({ id: x.id, name: x.nombre })) }
      return no((e as Rechazo).estado, 'Unauthorized')
    }
    const m = (re: RegExp) => re.exec(r)
    return responder(async () => {
      let x: RegExpExecArray | null
      if (r === '/users/info') return { id: u.id }
      if (metodo === 'POST' && r === '/users') return n.crearUsuario(u, { login: cuerpo.login, clave: cuerpo.pass }).id
      if ((x = m(/^\/users\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'GET') return { id, admin: n.usuarios.get(id)?.admin ? 1 : 0 }
        if (cuerpo.statut === 0) n.desactivar(u, id)
        if (cuerpo.admin === 1) n.hacerAdmin(u, id)
        return { id }
      }
      if (metodo === 'POST' && r === '/thirdparties') return n.crearRegistro(u, cuerpo.name).id
      if (m(/^\/thirdparties\/\d+\/representative\/\d+$/)) return 1
      if ((x = m(/^\/thirdparties\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'GET') {
          const t = n.registro(u, id)
          return { id, name: t.nombre, ...(t.modificadoPor && !n.f.sinHistorial ? { user_modification_id: t.modificadoPor, date_modification: t.modificado } : {}) }
        }
        if (metodo === 'PUT') return n.editarRegistro(u, id, cuerpo.name), { id }
        if (metodo === 'DELETE') return n.borrarRegistro(u, id), { success: {} }
      }
      if (r === '/thirdparties') {
        const texto = /%([^%]*)%/.exec(q.get('sqlfilters') ?? '')?.[1] ?? ''
        const l = n.listar(u, texto)
        if (!l.length) throw new Rechazo(404, 'No third parties found')
        return l.map((t) => ({ id: t.id, name: t.nombre }))
      }
      if (metodo === 'POST' && r === '/invoices') {
        if (cuerpo.type === 2) {
          const f = n.crearFactura(u, cuerpo.socid, 0, 1)
          f.nota = true
          return f.id
        }
        if (!u.admin && !u.facturas) throw new Rechazo(403, 'sin permiso de facturas')
        const lineas = cuerpo.lines ?? []
        return n.crearFactura(u, cuerpo.socid, lineas.reduce((t: number, l: { subprice: number }) => t + l.subprice, 0), lineas.length).id
      }
      if ((x = m(/^\/invoices\/(\d+)\/validate$/))) {
        const f = n.factura(Number(x[1]))
        if (f.nota) return void (f.estado = 'emitida')
        return n.emitir(f.id)
      }
      if ((x = m(/^\/invoices\/(\d+)\/lines\/\d+$/))) return n.editarFactura(Number(x[1]), cuerpo.subprice)
      if ((x = m(/^\/invoices\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'DELETE') return n.borrarFactura(id), { success: { message: 'Invoice deleted' } }
        const f = n.factura(id)
        return { id, ref: f.numero ?? `(PROV${id})`, statut: f.estado === 'borrador' ? 0 : f.estado === 'emitida' ? 1 : 3, total_ttc: f.monto, total_ht: f.monto, socid: f.cliente, lines: f.lineas ? [{ id: 1 }] : [] }
      }
      if (metodo === 'POST' && r === '/warehouses') return 1
      if (metodo === 'POST' && r === '/products') return n.crearProducto(cuerpo.label, 0)
      if (metodo === 'POST' && r === '/stockmovements') {
        if (cuerpo.qty > 0) return void (n.stock.get(cuerpo.product_id)!.cantidad += cuerpo.qty)
        return n.sacar(cuerpo.product_id, -cuerpo.qty)
      }
      if ((x = m(/^\/products\/(\d+)\/stock$/))) {
        const c = n.stock.get(Number(x[1]))!.cantidad
        if (c === 0) throw new Rechazo(404, 'No stock found')
        return { stock_warehouses: { 1: { real: c } } }
      }
      throw new Rechazo(404, `no conozco ${metodo} ${r}`)
    })
  }
  return { h, consola }
}

// ---------------------------------------------------------------- InvenTree

export function inventreeFalso(n: Nucleo) {
  const llaves = new Map<string, number>()
  const grupos = new Map<number, string[]>()
  const reglas = new Map<number, { grupo: number; nombre: string }>()
  const deGrupo = new Map<number, number>()
  const partes = new Map<number, number>() // parte → producto del núcleo
  const items = new Map<number, number>() // ítem de stock → producto
  const h: Manejador = async ({ metodo, ruta, cuerpo, cab, q }) => {
    if (ruta === '/api/system/health/') return salud(n)
    const auth = String(cab.authorization ?? '')
    if (ruta === '/api/user/me/token/' && auth.startsWith('Basic ')) {
      const [l, c] = Buffer.from(auth.slice(6), 'base64').toString().split(':')
      const u = n.porLogin(l!)
      if (!u || u.clave !== c || !u.activo) return no(401, 'Invalid username/password.')
      const t = `inv-${nuevaLlave()}`
      llaves.set(t, u.id)
      return { estado: 200, cuerpo: { token: t } }
    }
    let u: Usuario
    try {
      u = n.vigente(n.usuarios.get(llaves.get(auth.replace(/^Token /, '')) ?? -1))
    } catch {
      if (n.f.sinSesionVe && metodo === 'GET' && ruta === '/api/company/') return { estado: 200, cuerpo: [...n.registros.values()].map((x) => ({ pk: x.id, name: x.nombre })) }
      return no(401, 'User inactive or deleted.')
    }
    const m = (re: RegExp) => re.exec(ruta)
    let x: RegExpExecArray | null
    return responder(async () => {
      if (ruta === '/api/user/me/') return { pk: u.id, is_superuser: u.admin }
      if (metodo === 'POST' && ruta === '/api/user/group/') {
        const pk = n.id()
        const roles = ['admin', 'part', 'stock', 'sales_order'].map((nombre) => {
          const r = n.id()
          reglas.set(r, { grupo: pk, nombre })
          return { pk: r, name: nombre }
        })
        grupos.set(pk, [])
        return { pk, name: cuerpo.name, roles }
      }
      if ((x = m(/^\/api\/user\/ruleset\/(\d+)\/$/))) {
        const rr = reglas.get(Number(x[1]))!
        grupos.get(rr.grupo)!.push(rr.nombre)
        return { pk: Number(x[1]) }
      }
      if (metodo === 'POST' && ruta === '/api/user/') {
        if (!u.admin && !(u.gestiona && cuerpo.is_staff === undefined) && !n.f.limitadoHaceAdmin) throw new Rechazo(403, 'You do not have permission to perform this action.')
        const g = (cuerpo.group_ids ?? [])[0]
        const nu = n.crearUsuario(u.admin ? u : n.admin(), { login: cuerpo.username, gestiona: !!cuerpo.is_staff })
        if (g) deGrupo.set(nu.id, g)
        return { pk: nu.id }
      }
      if ((x = m(/^\/api\/user\/(\d+)\/set-password\/$/))) return void (n.usuarios.get(Number(x[1]))!.clave = cuerpo.password)
      if ((x = m(/^\/api\/user\/(\d+)\/$/))) {
        const id = Number(x[1])
        if (cuerpo.is_active === false) n.desactivar(u, id)
        if (cuerpo.is_superuser) n.hacerAdmin(u, id)
        return { pk: id }
      }
      const puede = u.admin || grupos.get(deGrupo.get(u.id) ?? -1)?.includes('sales_order')
      if (ruta.startsWith('/api/company/') && !puede) throw new Rechazo(403, 'You do not have permission to perform this action.')
      if (metodo === 'POST' && ruta === '/api/company/') return { pk: n.crearRegistro(u, cuerpo.name).id }
      if (ruta === '/api/company/') return { results: n.listar(u, q.get('search') ?? '').map((t) => ({ pk: t.id, name: t.nombre })) }
      if ((x = m(/^\/api\/company\/(\d+)\/$/))) {
        const id = Number(x[1])
        if (metodo === 'GET') return { pk: id, name: n.registro(u, id).nombre }
        if (metodo === 'PATCH') return n.editarRegistro(u, id, cuerpo.name), { pk: id }
        if (metodo === 'DELETE') return n.borrarRegistro(u, id)
      }
      if (ruta === '/api/stock/location/') return { pk: 1 }
      if (metodo === 'POST' && ruta === '/api/part/') {
        const pk = n.id()
        partes.set(pk, n.crearProducto(cuerpo.name, 0))
        return { pk }
      }
      if (metodo === 'POST' && ruta === '/api/stock/') {
        const prod = partes.get(cuerpo.part)!
        n.stock.get(prod)!.cantidad += cuerpo.quantity
        const pk = n.id()
        items.set(pk, prod)
        return [{ pk }]
      }
      if (ruta === '/api/stock/remove/') return n.sacar(items.get(cuerpo.items[0].pk)!, cuerpo.items[0].quantity)
      if ((x = m(/^\/api\/part\/(\d+)\/$/))) return { pk: Number(x[1]), in_stock: n.stock.get(partes.get(Number(x[1]))!)!.cantidad }
      throw new Rechazo(404, `no conozco ${metodo} ${ruta}`)
    })
  }
  return { h }
}

// ---------------------------------------------------------------- Odoo (JSON-RPC)

export function odooFalso(n: Nucleo) {
  const xml: Record<string, number> = { 'base.group_user': 1, 'base.group_partner_manager': 2, 'account.group_account_invoice': 3, 'base.group_erp_manager': 4, 'base.group_system': 5, 'stock.stock_location_customers': 9 }
  const pickings = new Map<number, { prod: number; cant: number; estado: string }>()
  const h: Manejador = async ({ metodo, ruta, cuerpo }) => {
    if (ruta === '/web/health') return salud(n)
    if (ruta === '/web/login') return { estado: 200, cuerpo: 'login' }
    if (metodo !== 'POST' || ruta !== '/jsonrpc') return no(404)
    const { service, method, args } = cuerpo.params
    const err = (e: unknown) => ({ estado: 200, cuerpo: { jsonrpc: '2.0', error: { message: 'Odoo Server Error', data: { name: e instanceof Rechazo && e.estado === 401 ? 'odoo.exceptions.AccessDenied' : 'odoo.exceptions.AccessError', message: e instanceof Error ? e.message : String(e) } } } })
    const res = (r: unknown) => ({ estado: 200, cuerpo: { jsonrpc: '2.0', result: r ?? null } })
    if (service === 'common' && method === 'login') {
      const u = n.porLogin(args[1])
      return res(u && u.clave === args[2] && u.activo ? u.id : false)
    }
    const [, uid, clave, modelo, met, a, kw] = args
    try {
      const yo = n.usuarios.get(Number(uid))
      if (!yo || yo.clave !== clave) throw new Rechazo(401, 'Access Denied')
      const u = n.vigente(yo)
      const k = `${modelo}.${met}`
      const ids = (a[0] ?? []) as number[]
      if (k === 'ir.model.data.search_read') return res([{ res_id: xml[`${a[0][0][2]}.${a[0][1][2]}`] }])
      if (k === 'res.users.read') return res(ids.map((id) => ({ id, company_id: [n.usuarios.get(id)!.empresa], all_group_ids: n.usuarios.get(id)!.admin ? [5] : [1] })))
      if (k === 'res.users.create') {
        const g = (a[0].group_ids?.[0]?.[2] ?? []) as number[]
        return res(n.crearUsuario(u, { login: a[0].login, clave: a[0].password, gestiona: g.includes(4), facturas: g.includes(3), empresa: a[0].company_id }).id)
      }
      if (k === 'res.users.write') {
        if (a[1].active === false) n.desactivar(u, ids[0]!)
        if (a[1].group_ids?.[0]?.[1] === 5) n.hacerAdmin(u, ids[0]!)
        return res(true)
      }
      if (k === 'res.company.create') return res(n.crearEmpresa(u, a[0].name))
      if (k === 'account.chart.template.try_loading') return res(true)
      if (k === 'res.partner.create') return res(n.crearRegistro(u, a[0].name, a[0].company_id).id)
      if (k === 'res.partner.read') return res(ids.map((id) => ({ id, name: n.registro(u, id).nombre, write_uid: n.registros.get(id)!.modificadoPor ? [1, 'admin'] : false, write_date: n.registros.get(id)!.modificado })))
      if (k === 'res.partner.write') return res(n.editarRegistro(u, ids[0]!, a[1].name))
      if (k === 'res.partner.unlink') return res(n.borrarRegistro(u, ids[0]!))
      if (k === 'res.partner.search_read') return res(n.listar(u, a[0][0]?.[2] ?? '').map((t) => ({ id: t.id, name: t.nombre })))
      if (k === 'mail.message.search_read') {
        const r = n.registros.get(a[0][1][2])!
        return res(r.historial.map((h, i) => ({ author_id: [1, h.usuario], date: h.cuando, tracking_value_ids: [r.id * 100 + i] })))
      }
      if (k === 'mail.tracking.value.read') return res(ids.map((v) => ({ old_value_char: n.registros.get(Math.floor(v / 100))!.historial[v % 100]!.antes, new_value_char: n.registros.get(Math.floor(v / 100))!.historial[v % 100]!.despues })))
      if (k === 'account.move.create') {
        if (!u.admin && !u.facturas) throw new Rechazo(403, 'sin permiso de facturas')
        const l = a[0].invoice_line_ids as [number, number, { price_unit: number }][]
        return res(n.crearFactura(u, a[0].partner_id, l.reduce((t, x) => t + x[2].price_unit, 0), l.length, a[0].company_id).id)
      }
      if (k === 'account.move.search_read') {
        const f = n.facturas.get(a[0][0][2])
        return res(f ? [{ name: f.numero ?? '/', state: f.estado === 'borrador' ? 'draft' : f.estado === 'emitida' ? 'posted' : 'cancel', amount_total: f.monto }] : [])
      }
      if (k === 'account.move.read') return res([{ invoice_line_ids: [1], journal_id: [1] }])
      if (k === 'account.move.action_post') return res(await n.emitir(ids[0]!))
      if (k === 'account.move.write') return res(n.editarFactura(ids[0]!, a[1].invoice_line_ids[0][2].price_unit))
      if (k === 'account.move.unlink') return res(n.borrarFactura(ids[0]!))
      if (k === 'account.move.reversal.create') return res(a[0].move_ids[0][2][0])
      if (k === 'account.move.reversal.refund_moves') return res({})
      if (k === 'stock.warehouse.search_read') return res([{ lot_stock_id: [7], out_type_id: [8] }])
      if (k === 'product.product.create') return res(n.crearProducto(a[0].name, 0))
      if (k === 'stock.quant.create') return res((n.stock.get(a[0].product_id)!.cantidad += a[0].inventory_quantity, 1))
      if (k === 'stock.quant.action_apply_inventory') return res(true)
      if (k === 'stock.picking.create') {
        const id = n.id()
        pickings.set(id, { prod: a[0].move_ids[0][2].product_id, cant: a[0].move_ids[0][2].product_uom_qty, estado: 'draft' })
        return res(id)
      }
      if (k === 'stock.picking.action_confirm' || k === 'stock.picking.action_assign') return res(true)
      if (k === 'stock.picking.read') {
        const p = pickings.get(ids[0]!)!
        return res([{ move_ids: [ids[0]], state: p.estado }])
      }
      if (k === 'stock.move.write') return res(true)
      if (k === 'stock.picking.button_validate') {
        const p = pickings.get(ids[0]!)!
        await n.sacar(p.prod, p.cant)
        p.estado = 'done'
        return res(true)
      }
      if (k === 'product.product.read') return res([{ qty_available: n.stock.get(ids[0]!)!.cantidad }])
      throw new Error(`no conozco ${k}`)
    } catch (e) {
      return err(e)
    }
  }
  return { h }
}

// ---------------------------------------------------------------- Twenty

export function twentyFalso(n: Nucleo) {
  const llaves = new Map<string, number>()
  const invitacion = new Map<number, string>([[1, 'hash-a']])
  const espacioDe = (u: Usuario) => String(u.empresa)
  const tok = (u: Usuario) => {
    const t = `tw-${nuevaLlave()}`
    llaves.set(t, u.id)
    return t
  }
  const login = new Map<string, number>()
  const h: Manejador = async ({ metodo, ruta, cuerpo, cab, q }) => {
    if (ruta === '/healthz') return salud(n)
    const t = String(cab.authorization ?? '').replace(/^Bearer /, '')
    const quien = () => n.vigente(n.usuarios.get(llaves.get(t) ?? -1))
    if (ruta === '/metadata') {
      const qy = String(cuerpo.query)
      const v = cuerpo.variables ?? {}
      const ok = (data: unknown) => ({ estado: 200, cuerpo: { data } })
      const mal = (m: string) => ({ estado: 200, cuerpo: { errors: [{ message: m }] } })
      try {
        if (qy.includes('signIn(')) {
          const u = n.porLogin(v.e)
          if (!u || u.clave !== v.p) return mal('Wrong password')
          return ok({ signIn: { tokens: {}, availableWorkspaces: { availableWorkspacesForSignIn: [{ id: espacioDe(u), workspaceUrls: { subdomainUrl: 'http://a.localhost' } }] } } })
        }
        if (qy.includes('getLoginTokenFromCredentials')) {
          const u = n.porLogin(v.e)
          if (!u || u.clave !== v.p || !u.activo) return mal('Wrong password')
          const lt = nuevaLlave()
          login.set(lt, u.id)
          return ok({ getLoginTokenFromCredentials: { loginToken: { token: lt } } })
        }
        if (qy.includes('getAuthTokensFromLoginToken')) return ok({ getAuthTokensFromLoginToken: { tokens: { accessOrWorkspaceAgnosticToken: { token: tok(n.usuarios.get(login.get(v.t)!)!) } } } })
        if (qy.includes('currentWorkspace')) {
          const u = quien()
          return ok({ currentWorkspace: { id: espacioDe(u), inviteHash: invitacion.get(u.empresa), workspaceUrls: { subdomainUrl: 'http://a.localhost' } } })
        }
        if (qy.includes('getRoles')) return ok({ getRoles: [{ id: 'rol-admin', label: 'Admin' }, { id: 'rol-member', label: 'Member' }] })
        if (qy.includes('signUpInWorkspace')) {
          if (invitacion.get(Number(v.w)) !== v.h) return mal('bad invite')
          const nu = n.crearUsuario(n.admin(), { login: v.e, clave: v.p, empresa: Number(v.w) })
          const lt = nuevaLlave()
          login.set(lt, nu.id)
          return ok({ signUpInWorkspace: { loginToken: { token: lt } } })
        }
        if (qy.includes('signUp(')) {
          const nu = n.crearUsuario(n.admin(), { login: v.e, clave: v.p, admin: true, empresa: -1 })
          return ok({ signUp: { tokens: { accessOrWorkspaceAgnosticToken: { token: tok(nu) } } } })
        }
        if (qy.includes('signUpInNewWorkspace')) {
          const u = n.usuarios.get(llaves.get(t)!)!
          const e = n.crearEmpresa(n.admin(), v.n)
          u.empresa = e
          invitacion.set(e, `hash-${e}`)
          const lt = nuevaLlave()
          login.set(lt, u.id)
          return ok({ signUpInNewWorkspace: { loginToken: { token: lt }, workspace: { id: String(e), workspaceUrls: { subdomainUrl: 'http://b.localhost' } } } })
        }
        if (qy.includes('activateWorkspace')) return ok({ activateWorkspace: { id: '1' } })
        if (qy.includes('createApiKey')) {
          const u = quien()
          if (!u.admin && !n.f.limitadoHaceAdmin) return mal('Entity performing the request does not have permission')
          return ok({ createApiKey: { id: 'k1' } })
        }
        if (qy.includes('deleteUserFromWorkspace')) {
          n.desactivar(quien(), Number(v.m))
          return ok({ deleteUserFromWorkspace: { id: v.m } })
        }
        return mal(`no conozco ${qy.slice(0, 40)}`)
      } catch (e) {
        return mal(e instanceof Error ? e.message : String(e))
      }
    }
    let u: Usuario
    try {
      u = quien()
    } catch {
      if (n.f.sinSesionVe && ruta === '/rest/companies') return { estado: 200, cuerpo: { data: { companies: [...n.registros.values()].map((x) => ({ id: String(x.id), name: x.nombre })) } } }
      return no(401, 'USER_NOT_FOUND')
    }
    const m = (re: RegExp) => re.exec(ruta)
    let x: RegExpExecArray | null
    return responder(async () => {
      if (ruta === '/rest/workspaceMembers') return { data: { workspaceMembers: [{ id: String(n.porLogin(/"(.+)"/.exec(q.get('filter') ?? '')![1]!)!.id) }] } }
      if (metodo === 'POST' && ruta === '/rest/companies') return { data: { createCompany: { id: String(n.crearRegistro(u, cuerpo.name).id) } } }
      if (ruta === '/rest/companies') return { data: { companies: n.listar(u, /%(.*)%/.exec(q.get('filter') ?? '')?.[1] ?? '').map((c) => ({ id: String(c.id), name: c.nombre })) } }
      if ((x = m(/^\/rest\/companies\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'GET') return { data: { company: { id: String(id), name: n.registro(u, id).nombre } } }
        if (metodo === 'PATCH') return n.editarRegistro(u, id, cuerpo.name), { data: {} }
        if (metodo === 'DELETE') return n.borrarRegistro(u, id), { data: {} }
      }
      if (ruta === '/rest/timelineActivities') {
        const r = n.registros.get(Number(/"(\d+)"/.exec(q.get('filter') ?? '')![1]))!
        return { data: { timelineActivities: r.historial.map((h) => ({ timelineActivityTypeSnapshot: { name: 'recordUpdated' }, happensAt: h.cuando, workspaceMemberId: h.usuario, properties: { diff: { name: { before: h.antes, after: h.despues } } } })) } }
      }
      throw new Rechazo(404, `no conozco ${metodo} ${ruta}`)
    })
  }
  return { h }
}

// ---------------------------------------------------------------- ERPNext (Frappe REST)

export function erpnextFalso(n: Nucleo) {
  const llaves = new Map<string, number>()
  const sesiones = new Map<string, number>()
  const items = new Map<string, number>()
  const h: Manejador = async ({ metodo, ruta, cuerpo, cab, q }) => {
    if (ruta === '/api/method/ping') return n.f.saludFiltra ? salud(n) : { estado: 200, cuerpo: { message: 'pong' } }
    if (ruta === '/api/method/login') {
      const u = n.porLogin(cuerpo.usr)
      if (!u || u.clave !== cuerpo.pwd || !u.activo) return no(401, 'Invalid login credentials')
      const sid = nuevaLlave()
      sesiones.set(sid, u.id)
      return { estado: 200, cuerpo: { message: 'Logged In' }, cabeceras: { 'set-cookie': `sid=${sid}; Path=/; HttpOnly` } }
    }
    const auth = String(cab.authorization ?? '')
    const sid = /sid=(\w+)/.exec(String(cab.cookie ?? ''))?.[1]
    let u: Usuario
    try {
      u = n.vigente(n.usuarios.get(auth.startsWith('token ') ? (llaves.get(auth.slice(6)) ?? -1) : (sesiones.get(sid ?? '') ?? -1)))
    } catch {
      if (n.f.sinSesionVe && ruta === '/api/resource/Customer') return { estado: 200, cuerpo: { data: [...n.registros.values()].map((x) => ({ name: String(x.id), customer_name: x.nombre })) } }
      return no(403, 'Not permitted')
    }
    const m = (re: RegExp) => re.exec(ruta)
    let x: RegExpExecArray | null
    const data = (d: unknown) => ({ data: d })
    return responder(async () => {
      if (ruta === '/api/method/frappe.core.doctype.user.user.generate_keys') {
        const quien = n.porLogin(cuerpo.user)!
        if (!u.admin) throw new Rechazo(403, 'Not permitted')
        const s = nuevaLlave()
        llaves.set(`${quien.login}:${s}`, quien.id)
        return { message: { api_secret: s } }
      }
      if (ruta === '/api/method/frappe.auth.get_logged_user') return { message: u.login }
      if (metodo === 'POST' && ruta === '/api/resource/User') {
        const roles = (cuerpo.roles ?? []).map((r: { role: string }) => r.role) as string[]
        if (!u.admin && !n.f.limitadoHaceAdmin) throw new Rechazo(403, 'Insufficient Permission for User')
        return data({ name: n.crearUsuario(u.admin ? u : n.admin(), { login: cuerpo.email, clave: cuerpo.new_password, facturas: roles.includes('Accounts User'), admin: roles.includes('System Manager') }).login })
      }
      if ((x = m(/^\/api\/resource\/User\/(.+)$/))) {
        const otro = n.porLogin(x[1]!)!
        if (cuerpo?.enabled === 0) n.desactivar(u, otro.id)
        if (cuerpo?.roles) n.hacerAdmin(u, otro.id)
        return data({ name: otro.login, api_key: otro.login, roles: otro.admin ? [{ role: 'System Manager' }] : [] })
      }
      if (metodo === 'POST' && ruta === '/api/resource/Customer') return data({ name: String(n.crearRegistro(u, cuerpo.customer_name).id) })
      if (ruta === '/api/resource/Customer') {
        const filtro = JSON.parse(q.get('filters') ?? '[]') as [string, string, string][]
        return data(n.listar(u, (filtro[0]?.[2] ?? '').replace(/%/g, '')).map((c) => ({ name: String(c.id), customer_name: c.nombre })))
      }
      if ((x = m(/^\/api\/resource\/Customer\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'GET') return data({ name: String(id), customer_name: n.registro(u, id).nombre })
        if (metodo === 'PUT') return n.editarRegistro(u, id, cuerpo.customer_name), data({})
        if (metodo === 'DELETE') return n.borrarRegistro(u, id), { message: 'ok' }
      }
      if (ruta === '/api/resource/Version') {
        const id = Number((JSON.parse(q.get('filters') ?? '[]') as string[][])[1]![2])
        return data(n.registros.get(id)!.historial.map((h) => ({ owner: h.usuario, creation: h.cuando, data: JSON.stringify({ changed: [['customer_name', h.antes, h.despues]] }) })))
      }
      if (metodo === 'POST' && ruta === '/api/resource/Sales Invoice') {
        const its = (cuerpo.items ?? []) as { rate: number }[]
        if (!its.length) throw new Rechazo(417, 'Items are mandatory')
        return data({ name: String(n.crearFactura(u, Number(cuerpo.customer), its.reduce((t, i) => t + i.rate, 0), its.length).id) })
      }
      if ((x = m(/^\/api\/resource\/Sales Invoice\/(\d+)$/))) {
        const id = Number(x[1])
        if (metodo === 'DELETE') return n.borrarFactura(id), { message: 'ok' }
        if (metodo === 'PUT') {
          if (cuerpo.docstatus === 1) return await n.emitir(id), data({})
          return n.editarFactura(id, cuerpo.items[0].rate), data({})
        }
        const f = n.factura(id)
        return data({ name: f.numero ?? `borrador-${id}`, docstatus: f.estado === 'borrador' ? 0 : f.estado === 'emitida' ? 1 : 2, grand_total: f.monto, items: [{ name: 'l1' }] })
      }
      if (ruta === '/api/method/frappe.client.cancel') return n.cancelar(Number(cuerpo.name))
      if (ruta === '/api/resource/Warehouse') return data([{ name: 'Stores - PZ' }])
      if (metodo === 'POST' && ruta === '/api/resource/Item') {
        items.set(cuerpo.item_code, n.crearProducto(cuerpo.item_name, 0))
        return data({ name: cuerpo.item_code })
      }
      if (metodo === 'POST' && ruta === '/api/resource/Stock Entry') {
        const it = cuerpo.items[0]
        const prod = items.get(it.item_code)!
        if (cuerpo.stock_entry_type === 'Material Receipt') n.stock.get(prod)!.cantidad += it.qty
        else await n.sacar(prod, it.qty)
        return data({ name: 'SE-1' })
      }
      if (ruta === '/api/method/erpnext.stock.utils.get_stock_balance') return { message: n.stock.get(items.get(q.get('item_code')!)!)!.cantidad }
      throw new Rechazo(404, `no conozco ${metodo} ${ruta}`)
    })
  }
  return { h }
}
