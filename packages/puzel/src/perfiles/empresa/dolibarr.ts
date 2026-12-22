/**
 * Adaptador de Dolibarr (API REST en /api/index.php, llave en la cabecera DOLAPIKEY). Probado con la imagen oficial
 * dolibarr/dolibarr:22.0.5.
 *
 * La API de Dolibarr no deja dar permisos ni fijar la llave de otro usuario: eso se hace con `consola`, un programa PHP
 * corto que corre dentro del contenedor de la app (CONSOLA_PHP). Sin consola, «crear usuario» queda sin medir.
 * Multiempresa necesita el módulo Multicompany, que no viene con Dolibarr: WEB-10 queda sin medir.
 */
import { t as tr } from '../../idioma'
import { randomBytes } from 'node:crypto'
import { corto, exigir, intento, NoSabe, ok, pedir, type Adaptador, type Factura, type Sesion } from './adaptador'

export interface OpcDolibarr {
  base: string
  admin: { login: string; clave: string }
  version?: string
  /** Corre CONSOLA_PHP dentro del contenedor con estos argumentos y devuelve lo que imprime. */
  consola?: (args: string[]) => Promise<string>
  respaldo?: { respaldar(): Promise<void>; restaurar(): Promise<void> }
}

/** Da permisos y llaves de API (lo que la API no permite). Lee el programa por la entrada estándar: `php -- …`. */
export const CONSOLA_PHP = `<?php
define('NOSESSION', 1); define('NOREQUIREMENU', 1); define('NOREQUIREHTML', 1); define('NOREQUIREAJAX', 1);
$_SERVER['REQUEST_METHOD'] = 'GET';
require '/var/www/html/master.inc.php';
require_once DOL_DOCUMENT_ROOT.'/core/lib/admin.lib.php';
$a = array_slice($argv, 1);
$que = array_shift($a);
if ($que === 'modulos') { $user->fetch(0, 'admin'); $user->getrights(); foreach ($a as $m) { $r = activateModule($m); if (!empty($r['errors'])) { echo 'error ', $m; exit(1); } } echo 'ok'; exit(0); }
$u = new User($db);
if ($u->fetch((int) array_shift($a)) <= 0) { echo 'error usuario'; exit(1); }
if ($que === 'permisos') { foreach ($a as $p) { if ($u->addrights((int) $p) < 0) { echo 'error permiso'; exit(1); } } echo 'ok'; exit(0); }
if ($que === 'llave') {
  $t = bin2hex(random_bytes(20));
  $db->query("UPDATE ".MAIN_DB_PREFIX."user SET api_key = '".$db->escape(dolEncrypt($t, '', '', 'dolibarr'))."' WHERE rowid = ".((int) $u->id));
  echo $t; exit(0);
}
echo 'error'; exit(1);
`
/** Módulos que se encienden al instalar. */
export const MODULOS_DOLIBARR = ['modApi', 'modSociete', 'modFacture', 'modProduct', 'modStock']

// números de permiso de Dolibarr (tabla llx_rights_def)
const P = { verTerceros: 121, crearTerceros: 122, borrarTerceros: 125, verTodos: 262, verFacturas: 11, crearFacturas: 12, emitirFacturas: 14, verUsuarios: 251, crearUsuarios: 253 }

const API = '/api/index.php'
const tok = (s: Sesion) => String(s.datos.llave)

export function adaptadorDolibarr(o: OpcDolibarr): Adaptador {
  const llamar = (s: Sesion | null, metodo: string, ruta: string, cuerpo?: unknown) => pedir(o.base, metodo, `${API}${ruta}`, { cuerpo, cabeceras: s ? { DOLAPIKEY: tok(s) } : {} })
  let bodega: string | null = null
  const sesion = (usuario: string, id: string, llave: string, esAdmin = false): Sesion => ({ usuario, id, datos: { llave, esAdmin } })
  const facturaDe = (j: Record<string, unknown>): Factura => {
    const st = Number(j.statut ?? j.status)
    return { existe: true, numero: st >= 1 ? String(j.ref) : null, estado: st === 0 ? 'borrador' : st === 3 ? 'cancelada' : st >= 1 ? 'emitida' : 'otro', total: j.total_ttc == null ? null : Number(j.total_ttc) }
  }
  const leerF = async (s: Sesion, id: string): Promise<{ x: Awaited<ReturnType<typeof llamar>>; f: Factura }> => {
    const x = await llamar(s, 'GET', `/invoices/${id}`)
    if (x.estado === 404) return { x, f: { existe: false, numero: null, estado: 'otro', total: null } }
    return { x, f: facturaDe(exigir(x, tr('motor-empresa.accion.leer_la_factura')).json as Record<string, unknown>) }
  }
  return {
    sistema: `Dolibarr${o.version ? ` ${o.version}` : ''}`,
    clase: 'erp',
    base: o.base,
    entrada: '/',
    salud: [`${API}/status`],
    privadas: ['/thirdparties', '/invoices', '/products', '/users', '/stockmovements', '/setup/company'].map((r) => `${API}${r}`),
    noAplica: {},
    noSabe: {
      crearEmpresa: tr('motor-empresa.dice.dolibarr_maneja_varias_empresas_solo_con_el_modulo_multicompany_que_no'),
      ...(o.consola ? {} : { crearUsuario: tr('motor-empresa.dice.la_api_de_dolibarr_no_permite_dar_permisos_ni_llaves_a_otro_usuario_y') }),
      ...(o.respaldo ? {} : { respaldar: tr('motor-empresa.dice.no_se_como_respaldar_esta_instalacion_de_dolibarr'), restaurar: tr('motor-empresa.dice.no_se_como_restaurar_esta_instalacion_de_dolibarr') }),
    },
    acciones: {
      async entrarAdmin() {
        const x = await pedir(o.base, 'POST', `${API}/login`, { cuerpo: { login: o.admin.login, password: o.admin.clave } })
        const t = (x.json as { success?: { token?: string } } | null)?.success?.token
        if (!ok(x) || !t) throw new Error(tr('motor-empresa.no_entra', { sistema: 'Dolibarr', error: corto(x) }))
        const info = await pedir(o.base, 'GET', `${API}/users/info`, { cabeceras: { DOLAPIKEY: t } })
        return sesion(o.admin.login, String((info.json as { id?: unknown } | null)?.id ?? ''), t, true)
      },
      ...(o.consola
        ? {
            async crearUsuario(admin, u) {
              const x = exigir(await llamar(admin, 'POST', '/users', { login: u.login, lastname: u.login, pass: randomBytes(12).toString('hex') }), tr('motor-empresa.accion.crear_el_usuario'))
              const id = String(x.json)
              const permisos = [P.verTerceros, P.crearTerceros, P.borrarTerceros, ...(u.facturas ? [P.verFacturas, P.crearFacturas, P.emitirFacturas] : []), ...(u.gestionaUsuarios ? [P.verUsuarios, P.crearUsuarios] : [])]
              if ((await o.consola!(['permisos', id, ...permisos.map(String)])).trim() !== 'ok') throw new Error(tr('motor-empresa.dice.no_pude_darle_permisos_al_usuario'))
              const llave = (await o.consola!(['llave', id])).trim()
              if (!/^[0-9a-f]{40}$/.test(llave)) throw new Error(tr('motor-empresa.dice.no_pude_darle_una_llave_de_api_al_usuario'))
              return sesion(u.login, id, llave)
            },
          }
        : {}),
      async quitarAcceso(admin, u) {
        exigir(await llamar(admin, 'PUT', `/users/${u.id}`, { statut: 0 }), tr('motor-empresa.accion.desactivar_al_usuario'))
      },
      async usar(s) {
        // «no hay clientes» (404) también cuenta: lo que importa es que la llave sigue sirviendo
        const x = await llamar(s, 'GET', '/thirdparties?limit=1')
        return intento(x, x.estado !== 0 && x.estado !== 401 && x.estado !== 403)
      },
      async accionDeAdmin(s) {
        return intento(await llamar(s, 'POST', '/users', { login: `intruso${randomBytes(3).toString('hex')}`, lastname: 'Intruso', pass: randomBytes(12).toString('hex') }))
      },
      async hacerseAdmin(s) {
        const x = await llamar(s, 'PUT', `/users/${s.id}`, { admin: 1 })
        const yo = await llamar(s, 'GET', `/users/${s.id}`)
        return { ...intento(x), hecho: ok(x) && Number((yo.json as { admin?: unknown } | null)?.admin) === 1 }
      },
      async crearRegistro(s, r) {
        const x = exigir(await llamar(s, 'POST', '/thirdparties', { name: r.nombre, client: 1 }), tr('motor-empresa.accion.crear_el_cliente'))
        const id = String(x.json)
        // como en la pantalla: quien lo crea queda como su vendedor (si no, sin el permiso «ver todos» no lo vería)
        if (!s.datos.esAdmin) await llamar(s, 'POST', `/thirdparties/${id}/representative/${s.id}`)
        return id
      },
      async leerRegistro(s, id) {
        const x = await llamar(s, 'GET', `/thirdparties/${id}`)
        const nombre = ok(x) ? String((x.json as { name?: unknown }).name ?? '') : undefined
        return { ...intento(x), hecho: ok(x) && !!nombre, nombre }
      },
      async editarRegistro(s, id, nombre) {
        return intento(await llamar(s, 'PUT', `/thirdparties/${id}`, { name: nombre }))
      },
      async borrarRegistro(s, id) {
        return intento(await llamar(s, 'DELETE', `/thirdparties/${id}`))
      },
      async listarRegistros(s, texto) {
        const filtro = encodeURIComponent(`(t.nom:like:'%${texto.replace(/[^\w ]/g, '')}%')`)
        const x = await llamar(s, 'GET', `/thirdparties?limit=500&sqlfilters=${filtro}`)
        return ok(x) && Array.isArray(x.json) ? (x.json as { name?: unknown }[]).map((t) => String(t.name)) : []
      },
      async crearFactura(s, f) {
        const lineas = f.mala ? [] : [{ desc: 'Servicio de prueba', subprice: f.monto, qty: 1, tva_tx: 0, product_type: 1 }]
        const x = exigir(await llamar(s, 'POST', '/invoices', { socid: Number(f.cliente), type: 0, lines: lineas }), tr('motor-empresa.accion.crear_la_factura'))
        return String(x.json)
      },
      async emitirFactura(s, id) {
        const x = await llamar(s, 'POST', `/invoices/${id}/validate`, {})
        const f = await leerF(s, id)
        return { ...intento(x), hecho: ok(x) && f.f.estado === 'emitida' }
      },
      async leerFactura(s, id) {
        return (await leerF(s, id)).f
      },
      async editarFactura(s, id) {
        const { x } = await leerF(s, id)
        const linea = ((x.json as { lines?: { id?: unknown }[] } | null)?.lines ?? [])[0]
        if (!linea) throw new NoSabe('editarFactura', tr('motor-empresa.dice.la_factura_no_tiene_lineas_que_cambiar'))
        return intento(await llamar(s, 'PUT', `/invoices/${id}/lines/${linea.id}`, { subprice: 999_999, qty: 1, tva_tx: 0, desc: 'Cambiada' }))
      },
      async borrarFactura(s, id) {
        return intento(await llamar(s, 'DELETE', `/invoices/${id}`))
      },
      async cancelarFactura(s, id) {
        // Dolibarr corrige lo emitido con una nota de crédito (tipo 2) que apunta a la original
        const { x } = await leerF(s, id)
        const j = x.json as { socid?: unknown; total_ht?: unknown }
        const nc = await llamar(s, 'POST', '/invoices', { socid: Number(j.socid), type: 2, fk_facture_source: Number(id), lines: [{ desc: 'Anula la factura', subprice: -Number(j.total_ht), qty: 1, tva_tx: 0, product_type: 1 }] })
        if (!ok(nc)) return intento(nc)
        return intento(await llamar(s, 'POST', `/invoices/${nc.json}/validate`, {}))
      },
      async crearProducto(s, p) {
        if (!bodega) bodega = String(exigir(await llamar(s, 'POST', '/warehouses', { label: `Bodega Puzel ${randomBytes(2).toString('hex')}`, statut: 1 }), tr('motor-empresa.accion.crear_la_bodega')).json)
        const x = exigir(await llamar(s, 'POST', '/products', { ref: `PZ-${randomBytes(4).toString('hex')}`, label: p.nombre, type: 0, status: 1, status_buy: 1 }), tr('motor-empresa.accion.crear_el_producto'))
        const id = String(x.json)
        if (p.stock) exigir(await llamar(s, 'POST', '/stockmovements', { product_id: Number(id), warehouse_id: Number(bodega), qty: p.stock, movementlabel: 'Entrada inicial' }), tr('motor-empresa.accion.cargar_el_stock'))
        return id
      },
      async sacarStock(s, producto, cantidad) {
        return intento(await llamar(s, 'POST', '/stockmovements', { product_id: Number(producto), warehouse_id: Number(bodega), qty: -cantidad, movementlabel: 'Salida' }))
      },
      async leerStock(s, producto) {
        const x = await llamar(s, 'GET', `/products/${producto}/stock`)
        if (x.estado === 404) return 0 // Dolibarr responde 404 cuando no queda stock en ninguna bodega
        const b = (exigir(x, tr('motor-empresa.accion.leer_el_stock')).json as { stock_warehouses?: Record<string, { real?: unknown }> }).stock_warehouses ?? {}
        return Object.values(b).reduce((t, w) => t + Number(w.real ?? 0), 0)
      },
      async historial(s, id) {
        // Dolibarr guarda en el cliente quién y cuándo lo cambió por última vez, no los valores de antes y después
        const x = exigir(await llamar(s, 'GET', `/thirdparties/${id}`), tr('motor-empresa.accion.leer_el_cliente'))
        const j = x.json as { user_modification_id?: unknown; date_modification?: unknown }
        return j.user_modification_id && j.date_modification ? [{ usuario: String(j.user_modification_id), cuando: String(j.date_modification) }] : []
      },
      ...(o.respaldo ? { respaldar: () => o.respaldo!.respaldar(), restaurar: () => o.respaldo!.restaurar() } : {}),
    },
  }
}
