/**
 * Adaptador de ERPNext (Frappe REST: /api/resource/<DocType>, /api/method/…, «Authorization: token llave:secreto»).
 * Escrito para la imagen oficial frappe/erpnext v15 (frappe_docker).
 *
 * En ERPNext los clientes los ven todos los usuarios con el rol de ventas (se restringe con «permisos de usuario», que no
 * se configuran): WEB-08 «no aplica». Los clientes son compartidos entre empresas: WEB-10 queda sin medir. El número
 * de la factura se pone al crear el borrador (serie «ACC-SINV-…»), no al emitirla.
 */
import { randomBytes } from 'node:crypto'
import { corto, exigir, intento, NoSabe, ok, pedir, type Adaptador, type Factura, type Sesion } from './adaptador'

export interface OpcErpnext {
  base: string
  /** Nombre del sitio de Frappe: va en la cabecera X-Frappe-Site-Name (si no, Frappe busca el sitio por la dirección). */
  sitio?: string
  admin: { login: string; clave: string }
  version?: string
  respaldo?: { respaldar(): Promise<void>; restaurar(): Promise<void> }
}

export function adaptadorErpnext(o: OpcErpnext): Adaptador {
  const sitio: Record<string, string> = o.sitio ? { 'x-frappe-site-name': o.sitio } : {}
  const P = (metodo: string, ruta: string, x: Parameters<typeof pedir>[3] = {}) => pedir(o.base, metodo, ruta, { ...x, cabeceras: { ...sitio, ...x.cabeceras } })
  const cab = (s: Sesion | null): Record<string, string> => (s ? { authorization: `token ${String(s.datos.llave)}` } : {})
  const llamar = (s: Sesion | null, metodo: string, ruta: string, cuerpo?: unknown) => P(metodo, ruta, { cuerpo, cabeceras: cab(s) })
  const res = (doctype: string, nombre?: string) => `/api/resource/${encodeURIComponent(doctype)}${nombre ? `/${encodeURIComponent(nombre)}` : ''}`
  const datos = <T>(x: { json: unknown }) => (x.json as { data?: T } | null)?.data as T
  const consulta = (filtros: unknown[], campos: string[], tope = 500) => `?filters=${encodeURIComponent(JSON.stringify(filtros))}&fields=${encodeURIComponent(JSON.stringify(campos))}&limit_page_length=${tope}`
  /** Llave y secreto de API para un usuario (los genera el administrador). */
  const llaves = async (admin: { cookie?: string; s?: Sesion }, usuario: string) => {
    const c = admin.cookie ? { cookie: admin.cookie } : cab(admin.s!)
    const g = exigir(await P('POST', '/api/method/frappe.core.doctype.user.user.generate_keys', { cuerpo: { user: usuario }, cabeceras: c }), 'generar la llave de API')
    const msg = (g.json as { message?: { api_key?: string; api_secret?: string } }).message ?? {}
    const clave = msg.api_key ?? datos<{ api_key?: string }>(exigir(await P('GET', res('User', usuario), { cabeceras: c }), 'leer el usuario'))?.api_key
    if (!clave || !msg.api_secret) throw new Error('ERPNext no me dio la llave de API.')
    return `${clave}:${msg.api_secret}`
  }
  let servicio: string | null = null
  let bodega: string | null = null
  const leerF = async (s: Sesion, id: string): Promise<Factura> => {
    const x = await llamar(s, 'GET', res('Sales Invoice', id))
    if (x.estado === 404) return { existe: false, numero: null, estado: 'otro', total: null }
    const d = datos<{ name: string; docstatus: number; grand_total: number }>(exigir(x, 'leer la factura'))
    return { existe: true, numero: d.docstatus === 1 || d.docstatus === 2 ? d.name : null, estado: d.docstatus === 0 ? 'borrador' : d.docstatus === 1 ? 'emitida' : 'cancelada', total: d.grand_total }
  }
  const prepararBodega = async (s: Sesion) => {
    if (bodega) return bodega
    const x = exigir(await llamar(s, 'GET', `${res('Warehouse')}${consulta([['is_group', '=', 0]], ['name'], 1)}`), 'buscar una bodega')
    bodega = datos<{ name: string }[]>(x)?.[0]?.name ?? null
    if (!bodega) throw new Error('ERPNext no tiene bodegas (¿se completó la configuración inicial?).')
    return bodega
  }
  return {
    sistema: `ERPNext${o.version ? ` ${o.version}` : ''}`,
    clase: 'erp',
    base: o.base,
    entrada: '/login',
    cabeceras: sitio,
    salud: ['/api/method/ping'],
    privadas: [res('Customer'), res('Sales Invoice'), res('User'), res('Item'), `/api/method/frappe.client.get_list?doctype=Customer`],
    noAplica: { 'WEB-08': 'En ERPNext los clientes los ven todos los usuarios con el rol de ventas; «solo lo mío» se arma con «permisos de usuario», que no configuré.' },
    noSabe: {
      crearEmpresa: 'En ERPNext los clientes son compartidos entre empresas y la separación se arma con «permisos de usuario»: no la sé preparar todavía.',
      ...(o.respaldo ? {} : { respaldar: 'No sé cómo respaldar esta instalación de ERPNext.', restaurar: 'No sé cómo restaurarla.' }),
    },
    acciones: {
      async entrarAdmin() {
        const x = await P('POST', '/api/method/login', { cuerpo: { usr: o.admin.login, pwd: o.admin.clave } })
        const cookie = /sid=[^;]+/.exec(x.cabeceras?.get('set-cookie') ?? '')?.[0]
        if (!ok(x) || !cookie) throw new Error(`ERPNext no me dejó entrar como administrador (${corto(x)}).`)
        return { usuario: o.admin.login, id: o.admin.login, datos: { llave: await llaves({ cookie }, o.admin.login) } }
      },
      async crearUsuario(admin, u) {
        if (u.gestionaUsuarios) throw new NoSabe('crearUsuario', 'En ERPNext gestionar usuarios es del rol «System Manager», que ya es administrador.')
        if (u.empresa) throw new NoSabe('crearUsuario', 'Todavía no sé dejar a un usuario de ERPNext en una sola empresa.')
        const email = `${u.login}@example.com`
        const roles = [{ role: 'Sales User' }, ...(u.facturas ? [{ role: 'Accounts User' }] : [])]
        exigir(await llamar(admin, 'POST', res('User'), { email, first_name: u.login, new_password: `Pz-${randomBytes(12).toString('hex')}`, send_welcome_email: 0, user_type: 'System User', roles }), 'crear el usuario')
        return { usuario: email, id: email, datos: { llave: await llaves({ s: admin }, email) } }
      },
      async quitarAcceso(admin, u) {
        exigir(await llamar(admin, 'PUT', res('User', u.id), { enabled: 0 }), 'desactivar al usuario')
      },
      async usar(s) {
        return intento(await llamar(s, 'GET', '/api/method/frappe.auth.get_logged_user'))
      },
      async accionDeAdmin(s) {
        const n = `intruso${randomBytes(3).toString('hex')}`
        return intento(await llamar(s, 'POST', res('User'), { email: `${n}@example.com`, first_name: n, send_welcome_email: 0 }))
      },
      async crearRegistro(s, r) {
        const x = exigir(await llamar(s, 'POST', res('Customer'), { customer_name: r.nombre, customer_type: 'Company' }), 'crear el cliente')
        return datos<{ name: string }>(x).name
      },
      async leerRegistro(s, id) {
        const x = await llamar(s, 'GET', res('Customer', id))
        const nombre = ok(x) ? datos<{ customer_name?: string }>(x)?.customer_name : undefined
        return { ...intento(x), hecho: ok(x) && !!nombre, nombre }
      },
      async editarRegistro(s, id, nombre) {
        return intento(await llamar(s, 'PUT', res('Customer', id), { customer_name: nombre }))
      },
      async borrarRegistro(s, id) {
        return intento(await llamar(s, 'DELETE', res('Customer', id)))
      },
      async listarRegistros(s, texto) {
        const x = await llamar(s, 'GET', `${res('Customer')}${consulta([['customer_name', 'like', `%${texto}%`]], ['name', 'customer_name'])}`)
        return ok(x) ? (datos<{ customer_name: string }[]>(x) ?? []).map((c) => c.customer_name) : []
      },
      async crearFactura(s, f) {
        if (!servicio) {
          const codigo = `PZ-SERV-${randomBytes(3).toString('hex')}`
          exigir(await llamar(s, 'POST', res('Item'), { item_code: codigo, item_name: 'Servicio de prueba', item_group: 'All Item Groups', stock_uom: 'Nos', is_stock_item: 0 }), 'crear el servicio')
          servicio = codigo
        }
        const hoy = new Date().toISOString().slice(0, 10)
        const items = f.mala ? [] : [{ item_code: servicio, qty: 1, rate: f.monto }]
        const x = exigir(await llamar(s, 'POST', res('Sales Invoice'), { customer: f.cliente, posting_date: hoy, due_date: hoy, items }), 'crear la factura')
        return datos<{ name: string }>(x).name
      },
      async emitirFactura(s, id) {
        const x = await llamar(s, 'PUT', res('Sales Invoice', id), { docstatus: 1 })
        return { ...intento(x), hecho: ok(x) && (await leerF(s, id)).estado === 'emitida' }
      },
      leerFactura: leerF,
      async editarFactura(s, id) {
        const d = datos<{ items?: { name: string }[] }>(exigir(await llamar(s, 'GET', res('Sales Invoice', id)), 'leer la factura'))
        const linea = d.items?.[0]
        if (!linea) throw new NoSabe('editarFactura', 'La factura no tiene líneas que cambiar.')
        return intento(await llamar(s, 'PUT', res('Sales Invoice', id), { items: [{ name: linea.name, item_code: servicio, qty: 1, rate: 999_999 }] }))
      },
      async borrarFactura(s, id) {
        return intento(await llamar(s, 'DELETE', res('Sales Invoice', id)))
      },
      async cancelarFactura(s, id) {
        return intento(await llamar(s, 'POST', '/api/method/frappe.client.cancel', { doctype: 'Sales Invoice', name: id }))
      },
      async crearProducto(s, p) {
        const wh = await prepararBodega(s)
        const codigo = `PZ-${randomBytes(4).toString('hex')}`
        exigir(await llamar(s, 'POST', res('Item'), { item_code: codigo, item_name: p.nombre, item_group: 'All Item Groups', stock_uom: 'Nos', is_stock_item: 1 }), 'crear el producto')
        if (p.stock) exigir(await llamar(s, 'POST', res('Stock Entry'), { stock_entry_type: 'Material Receipt', docstatus: 1, items: [{ item_code: codigo, qty: p.stock, t_warehouse: wh, basic_rate: 10 }] }), 'cargar el stock')
        return codigo
      },
      async sacarStock(s, producto, cantidad) {
        const wh = await prepararBodega(s)
        return intento(await llamar(s, 'POST', res('Stock Entry'), { stock_entry_type: 'Material Issue', docstatus: 1, items: [{ item_code: producto, qty: cantidad, s_warehouse: wh }] }))
      },
      async leerStock(s, producto) {
        const wh = await prepararBodega(s)
        const x = exigir(await llamar(s, 'GET', `/api/method/erpnext.stock.utils.get_stock_balance?item_code=${encodeURIComponent(producto)}&warehouse=${encodeURIComponent(wh)}`), 'leer el stock')
        return Number((x.json as { message?: unknown }).message ?? 0)
      },
      async historial(s, id) {
        const x = exigir(await llamar(s, 'GET', `${res('Version')}${consulta([['ref_doctype', '=', 'Customer'], ['docname', '=', id]], ['owner', 'creation', 'data'])}`), 'leer el historial')
        return (datos<{ owner: string; creation: string; data: string }[]>(x) ?? []).flatMap((v) => {
          let d: { changed?: [string, unknown, unknown][] } = {}
          try {
            d = JSON.parse(v.data)
          } catch {}
          return (d.changed ?? []).map(([, antes, despues]) => ({ usuario: v.owner, cuando: v.creation, antes: String(antes ?? ''), despues: String(despues ?? '') }))
        })
      },
      ...(o.respaldo ? { respaldar: () => o.respaldo!.respaldar(), restaurar: () => o.respaldo!.restaurar() } : {}),
    },
  }
}

/** La configuración inicial (empresa, moneda, año contable) por la API, sin pantalla. */
export async function configurarErpnext(base: string, admin: { login: string; clave: string }, sitio?: string): Promise<void> {
  const h: Record<string, string> = sitio ? { 'x-frappe-site-name': sitio } : {}
  const x = await pedir(base, 'POST', '/api/method/login', { cuerpo: { usr: admin.login, pwd: admin.clave }, cabeceras: h })
  const cookie = /sid=[^;]+/.exec(x.cabeceras?.get('set-cookie') ?? '')?.[0]
  if (!ok(x) || !cookie) throw new Error(`ERPNext no me dejó entrar para configurarlo (${corto(x)}).`)
  const anio = new Date().getFullYear()
  const args = { language: 'English', country: 'United States', timezone: 'America/New_York', currency: 'USD', full_name: 'Administrador', email: 'admin@example.com', company_name: 'Puzel Pruebas', company_abbr: 'PZ', chart_of_accounts: 'Standard', fy_start_date: `${anio}-01-01`, fy_end_date: `${anio}-12-31`, setup_demo: 0 }
  const r = await pedir(base, 'POST', '/api/method/frappe.desk.page.setup_wizard.setup_wizard.setup_complete', { cuerpo: { args }, cabeceras: { ...h, cookie }, timeout: 600_000 })
  if (!ok(r)) throw new Error(`La configuración inicial de ERPNext falló (${corto(r)}).`)
  // puede quedar trabajando en segundo plano: se espera a que exista la empresa
  for (let i = 0; i < 60; i++) {
    const c = await pedir(base, 'GET', '/api/resource/Company', { cabeceras: { ...h, cookie } })
    if (ok(c) && ((c.json as { data?: unknown[] }).data ?? []).length) return
    await new Promise((s) => setTimeout(s, 5000))
  }
  throw new Error('La configuración inicial de ERPNext no terminó.')
}
