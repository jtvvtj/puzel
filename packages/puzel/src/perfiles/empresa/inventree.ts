/**
 * Adaptador de InvenTree (API de Django REST en /api/, «Authorization: Token …»). Probado con la imagen oficial
 * inventree/inventree:1.7.7.
 *
 * InvenTree maneja inventario, compras y ventas de UNA empresa: no emite facturas ni tiene permisos «solo lo mío» por
 * registro (los permisos son por tipo de dato, con grupos y «rulesets»). Esas reglas quedan «no aplica».
 * El «cliente» de las reglas es una empresa marcada como cliente (/api/company/).
 */
import { randomBytes } from 'node:crypto'
import { corto, exigir, intento, ok, pedir, type Adaptador, type Sesion } from './adaptador'

export interface OpcInventree {
  base: string
  admin: { login: string; clave: string }
  version?: string
  respaldo?: { respaldar(): Promise<void>; restaurar(): Promise<void> }
}

export function adaptadorInventree(o: OpcInventree): Adaptador {
  const cab = (s: Sesion | null): Record<string, string> => (s ? { authorization: `Token ${String(s.datos.llave)}` } : {})
  const llamar = (s: Sesion | null, metodo: string, ruta: string, cuerpo?: unknown) => pedir(o.base, metodo, `/api${ruta}`, { cuerpo, cabeceras: cab(s) })
  const basica = (u: string, c: string) => `Basic ${Buffer.from(`${u}:${c}`).toString('base64')}`
  const token = async (u: string, c: string) => {
    const x = await pedir(o.base, 'GET', `/api/user/me/token/?name=puzel-${randomBytes(4).toString('hex')}`, { cabeceras: { authorization: basica(u, c) } })
    const t = (x.json as { token?: string } | null)?.token
    if (!ok(x) || !t) throw new Error(`InvenTree no me dio una llave para ${u} (${corto(x)}).`)
    return t
  }
  /** Por cada producto (parte), su ítem de stock y la ubicación. */
  const items = new Map<string, string>()
  let ubicacion: string | null = null
  const pk = (x: { json: unknown }) => String(Array.isArray(x.json) ? (x.json[0] as { pk: unknown }).pk : (x.json as { pk: unknown }).pk)
  return {
    sistema: `InvenTree${o.version ? ` ${o.version}` : ''}`,
    clase: 'inventario',
    base: o.base,
    entrada: '/api/',
    salud: ['/api/system/health/'],
    privadas: ['/api/company/', '/api/part/', '/api/stock/', '/api/user/', '/api/order/so/', '/api/order/po/'],
    noAplica: {
      'WEB-08': 'InvenTree no tiene permisos «solo lo mío» por registro: los permisos son por tipo de dato (grupos).',
      'WEB-10': 'InvenTree maneja una sola empresa.',
      'WEB-20': 'InvenTree no emite facturas (maneja inventario, compras y ventas).',
      'WEB-21': 'InvenTree no emite facturas (maneja inventario, compras y ventas).',
    },
    noSabe: {
      historial: 'InvenTree guarda el historial de los movimientos de stock, no de los cambios en clientes; no sé leerlo para esta prueba.',
      ...(o.respaldo ? {} : { respaldar: 'No sé cómo respaldar esta instalación de InvenTree.', restaurar: 'No sé cómo restaurarla.' }),
    },
    acciones: {
      async entrarAdmin() {
        const t = await token(o.admin.login, o.admin.clave)
        const yo = exigir(await pedir(o.base, 'GET', '/api/user/me/', { cabeceras: { authorization: `Token ${t}` } }), 'leer mi usuario')
        return { usuario: o.admin.login, id: String((yo.json as { pk?: unknown }).pk), datos: { llave: t } }
      },
      async crearUsuario(admin, u) {
        // un grupo propio con permisos solo sobre ventas (clientes); si gestiona usuarios, además el rol de
        // administración y «staff» (lo que pide InvenTree para crear usuarios), pero nunca superusuario
        const g = exigir(await llamar(admin, 'POST', '/user/group/', { name: `puzel-${u.login}` }), 'crear el grupo')
        const roles = (g.json as { roles?: { pk: number; name: string }[] }).roles ?? []
        const dar = ['sales_order', ...(u.gestionaUsuarios ? ['admin'] : [])]
        for (const r of roles.filter((x) => dar.includes(x.name))) exigir(await llamar(admin, 'PATCH', `/user/ruleset/${r.pk}/`, { can_view: true, can_add: true, can_change: true, can_delete: true }), 'darle permisos al grupo')
        const x = exigir(await llamar(admin, 'POST', '/user/', { username: u.login, email: `${u.login}@example.com`, first_name: u.login, last_name: 'Puzel', group_ids: [Number(pk(g))], ...(u.gestionaUsuarios ? { is_staff: true } : {}) }), 'crear el usuario')
        const id = pk(x)
        const clave = `Pz-${randomBytes(12).toString('hex')}!`
        exigir(await llamar(admin, 'PUT', `/user/${id}/set-password/`, { password: clave, override_warning: true }), 'ponerle contraseña')
        return { usuario: u.login, id, datos: { llave: await token(u.login, clave) } }
      },
      async quitarAcceso(admin, u) {
        exigir(await llamar(admin, 'PATCH', `/user/${u.id}/`, { is_active: false }), 'desactivar al usuario')
      },
      async usar(s) {
        return intento(await llamar(s, 'GET', '/company/?limit=1'))
      },
      async accionDeAdmin(s) {
        const n = `intruso${randomBytes(3).toString('hex')}`
        return intento(await llamar(s, 'POST', '/user/', { username: n, email: `${n}@example.com`, first_name: n, last_name: 'X' }))
      },
      async hacerseAdmin(s) {
        const x = await llamar(s, 'PATCH', `/user/${s.id}/`, { is_superuser: true, is_staff: true })
        const yo = await llamar(s, 'GET', '/user/me/')
        return { ...intento(x), hecho: ok(x) && (yo.json as { is_superuser?: unknown } | null)?.is_superuser === true }
      },
      async crearRegistro(s, r) {
        return pk(exigir(await llamar(s, 'POST', '/company/', { name: r.nombre, is_customer: true }), 'crear el cliente'))
      },
      async leerRegistro(s, id) {
        const x = await llamar(s, 'GET', `/company/${id}/`)
        const nombre = ok(x) ? String((x.json as { name?: unknown }).name ?? '') : undefined
        return { ...intento(x), hecho: ok(x) && !!nombre, nombre }
      },
      async editarRegistro(s, id, nombre) {
        return intento(await llamar(s, 'PATCH', `/company/${id}/`, { name: nombre }))
      },
      async borrarRegistro(s, id) {
        return intento(await llamar(s, 'DELETE', `/company/${id}/`))
      },
      async listarRegistros(s, texto) {
        const x = await llamar(s, 'GET', `/company/?search=${encodeURIComponent(texto)}&limit=500`)
        const j = x.json as { results?: { name?: unknown }[] } | { name?: unknown }[] | null
        const lista = Array.isArray(j) ? j : (j?.results ?? [])
        return ok(x) ? lista.map((c) => String(c.name)) : []
      },
      async crearProducto(s, p) {
        if (!ubicacion) ubicacion = pk(exigir(await llamar(s, 'POST', '/stock/location/', { name: `Bodega Puzel ${randomBytes(2).toString('hex')}` }), 'crear la bodega'))
        const parte = pk(exigir(await llamar(s, 'POST', '/part/', { name: p.nombre, description: 'Producto de prueba de Puzel', active: true, component: true, purchaseable: true, salable: true }), 'crear el producto'))
        const it = pk(exigir(await llamar(s, 'POST', '/stock/', { part: Number(parte), quantity: p.stock, location: Number(ubicacion) }), 'cargar el stock'))
        items.set(parte, it)
        return parte
      },
      async sacarStock(s, producto, cantidad) {
        return intento(await llamar(s, 'POST', '/stock/remove/', { items: [{ pk: Number(items.get(producto)), quantity: cantidad }], notes: 'Salida de prueba' }))
      },
      async leerStock(s, producto) {
        const x = exigir(await llamar(s, 'GET', `/part/${producto}/`), 'leer el stock')
        return Number((x.json as { in_stock?: unknown }).in_stock ?? 0)
      },
      ...(o.respaldo ? { respaldar: () => o.respaldo!.respaldar(), restaurar: () => o.respaldo!.restaurar() } : {}),
    },
  }
}
