/**
 * Formato de «adaptador» de web empresarial (docs/reglas/web-empresarial.md §3.2): traduce las acciones que piden las
 * reglas («entrar como admin», «crear factura», «emitirla», «borrarla»…) a la API real de una app (Dolibarr, InvenTree,
 * Odoo, Twenty, ERPNext). Las reglas (reglas.ts) usan solo estas acciones, sin IA y siempre igual.
 *
 * Una acción que el adaptador no sabe hacer no existe en `acciones` (o lanza `NoSabe` con el motivo): la regla queda
 * «sin medir» con ese motivo, nunca «cumple».
 *
 * Las sesiones (tokens, cookies) viven solo en memoria y nunca se escriben en los resultados.
 */
import { t as tr } from '../../idioma'

/** Lo que pasó al intentar algo: `hecho` = la app lo aceptó (y, al leer, devolvió el dato). */
export interface Intento {
  hecho: boolean
  /** Código HTTP (0 si no respondió). */
  estado: number
  /** Qué respondió, corto y sin datos privados. */
  detalle?: string
}

export interface Factura {
  existe: boolean
  numero: string | null
  estado: 'borrador' | 'emitida' | 'cancelada' | 'otro'
  total: number | null
}

/** Una sesión abierta. `datos` es del adaptador (token, cookie, id…); las reglas no lo miran. */
export interface Sesion {
  usuario: string
  id?: string
  datos: Record<string, unknown>
}

export interface CambioHistorial {
  usuario?: string
  cuando?: string
  antes?: string
  despues?: string
}

export interface Acciones {
  /** Entra como el administrador creado al encender (sin pantalla). */
  entrarAdmin(): Promise<Sesion>
  /**
   * Crea un usuario con permisos limitados: ver y crear clientes «solo lo suyo» y, si `facturas`, crear y emitir
   * facturas; nunca administrar. `empresa` lo deja solo en esa empresa; `gestionaUsuarios` le deja crear usuarios (no
   * admins).
   */
  crearUsuario(admin: Sesion, o: { login: string; empresa?: string; facturas?: boolean; gestionaUsuarios?: boolean }): Promise<Sesion>
  /** Le quita el acceso (lo desactiva o le quita los permisos). */
  quitarAcceso(admin: Sesion, u: Sesion): Promise<void>
  /** Una lectura normal que el usuario sí puede hacer (para saber si su sesión sigue sirviendo). */
  usar(s: Sesion): Promise<Intento>
  /** Algo que solo hace un administrador (crear un usuario). */
  accionDeAdmin(s: Sesion): Promise<Intento>
  /** Un usuario que gestiona usuarios intenta hacerse administrador. */
  hacerseAdmin(s: Sesion): Promise<Intento>
  /** Crea una empresa (multiempresa) y devuelve su id. */
  crearEmpresa(admin: Sesion, nombre: string): Promise<string>
  /** Crea un cliente (o contacto, o parte) y devuelve su id. */
  crearRegistro(s: Sesion, o: { nombre: string; empresa?: string }): Promise<string>
  leerRegistro(s: Sesion, id: string): Promise<Intento & { nombre?: string }>
  editarRegistro(s: Sesion, id: string, nombre: string): Promise<Intento>
  borrarRegistro(s: Sesion, id: string): Promise<Intento>
  /** Nombres de los clientes que ve (lista o búsqueda). */
  listarRegistros(s: Sesion, texto: string): Promise<string[]>
  /** Factura en borrador. `mala`: una que no se podrá emitir (sin líneas o sin monto). */
  crearFactura(s: Sesion, o: { cliente: string; monto: number; empresa?: string; mala?: boolean }): Promise<string>
  emitirFactura(s: Sesion, id: string): Promise<Intento>
  leerFactura(s: Sesion, id: string): Promise<Factura>
  /** Intenta cambiar el monto. */
  editarFactura(s: Sesion, id: string): Promise<Intento>
  borrarFactura(s: Sesion, id: string): Promise<Intento>
  /** Anula o emite nota de crédito, según la app. */
  cancelarFactura(s: Sesion, id: string): Promise<Intento>
  crearProducto(s: Sesion, o: { nombre: string; stock: number }): Promise<string>
  sacarStock(s: Sesion, producto: string, cantidad: number): Promise<Intento>
  leerStock(s: Sesion, producto: string): Promise<number>
  historial(s: Sesion, id: string): Promise<CambioHistorial[]>
  /** Respalda todo (base y archivos) con el comando de la app o de su base. */
  respaldar(): Promise<void>
  /** Borra la instalación, enciende una limpia y restaura ahí el último respaldo. */
  restaurar(): Promise<void>
}
export type Accion = keyof Acciones

export interface Adaptador {
  /** «Dolibarr 22.0.5». */
  sistema: string
  clase: 'erp' | 'crm' | 'inventario'
  /** http://ip:puerto, sin / al final. */
  base: string
  /** Cabeceras que van en todo pedido, también en los sin sesión (p. ej. el sitio de Frappe). */
  cabeceras?: Record<string, string>
  /** La pantalla de entrada (WEB-01). */
  entrada: string
  /** Qué hace `accionDeAdmin`, en simple (por defecto «crear un usuario»). */
  accionAdmin?: string
  /** Rutas de salud que se prueban sin sesión (WEB-05). */
  salud: string[]
  /** Rutas de la API que listan datos del negocio (WEB-06): un GET o un pedido con método y cuerpo. */
  privadas: (string | { metodo: string; ruta: string; cuerpo?: unknown })[]
  /** Reglas que no corresponden a esta app, con el motivo (un CRM no tiene facturas ni stock). */
  noAplica: Record<string, string>
  /** Lo que no sabe hacer, con el motivo (se usa si la acción no está). */
  noSabe?: Partial<Record<Accion, string>>
  acciones: Partial<Acciones>
}

export class NoSabe extends Error {
  constructor(
    readonly accion: string,
    motivo: string,
  ) {
    super(motivo)
  }
}

/** La acción del adaptador o un error NoSabe con el motivo. */
export function quiere<K extends Accion>(a: Adaptador, k: K): NonNullable<Acciones[K]> {
  const f = a.acciones[k]
  if (!f) throw new NoSabe(k, a.noSabe?.[k] ?? tr('motor-empresa.no_sabe', { sistema: a.sistema, que: nombreAccion(k) }))
  return f.bind(a.acciones) as NonNullable<Acciones[K]>
}
export const sabe = (a: Adaptador, ...ks: Accion[]) => ks.every((k) => !!a.acciones[k])

const ACCIONES: Record<Accion, string> = {
  entrarAdmin: 'motor-empresa.accion.entrar_como_administrador',
  crearUsuario: 'motor-empresa.accion.crear_un_usuario_con_permisos_limitados',
  quitarAcceso: 'motor-empresa.accion.quitarle_el_acceso_a_un_usuario',
  usar: 'motor-empresa.accion.usar_la_app_con_un_usuario',
  accionDeAdmin: 'motor-empresa.accion.intentar_algo_de_administrador',
  hacerseAdmin: 'motor-empresa.accion.intentar_hacerse_administrador',
  crearEmpresa: 'motor-empresa.accion.crear_una_segunda_empresa',
  crearRegistro: 'motor-empresa.accion.crear_un_cliente',
  leerRegistro: 'motor-empresa.accion.leer_un_cliente_por_su_numero',
  editarRegistro: 'motor-empresa.accion.cambiar_un_cliente',
  borrarRegistro: 'motor-empresa.accion.borrar_un_cliente',
  listarRegistros: 'motor-empresa.accion.listar_o_buscar_clientes',
  crearFactura: 'motor-empresa.accion.crear_una_factura_en_borrador',
  emitirFactura: 'motor-empresa.accion.emitir_una_factura',
  leerFactura: 'motor-empresa.accion.leer_una_factura',
  editarFactura: 'motor-empresa.accion.cambiar_el_monto_de_una_factura',
  borrarFactura: 'motor-empresa.accion.borrar_una_factura',
  cancelarFactura: 'motor-empresa.accion.anular_una_factura',
  crearProducto: 'motor-empresa.accion.crear_un_producto_con_stock',
  sacarStock: 'motor-empresa.accion.sacar_stock',
  leerStock: 'motor-empresa.accion.leer_el_stock',
  historial: 'motor-empresa.accion.leer_el_historial_de_cambios',
  respaldar: 'motor-empresa.accion.respaldar',
  restaurar: 'motor-empresa.accion.restaurar_un_respaldo',
}
const nombreAccion = (k: Accion) => tr(ACCIONES[k])

// ---------------------------------------------------------------- HTTP para los adaptadores

export interface Respuesta {
  estado: number
  texto: string
  json: unknown
  cabeceras: Headers | null
}

/** Pide algo a la app. Nunca lanza por HTTP: estado 0 si no respondió. */
export async function pedir(base: string, metodo: string, ruta: string, o: { cuerpo?: unknown; cabeceras?: Record<string, string>; timeout?: number; form?: Record<string, string> } = {}): Promise<Respuesta> {
  const cabeceras: Record<string, string> = { accept: 'application/json', ...o.cabeceras }
  let body: string | undefined
  if (o.form) {
    body = new URLSearchParams(o.form).toString()
    cabeceras['content-type'] = 'application/x-www-form-urlencoded'
  } else if (o.cuerpo !== undefined) {
    body = JSON.stringify(o.cuerpo)
    cabeceras['content-type'] = 'application/json'
  }
  try {
    const r = await fetch(`${base}${ruta}`, { method: metodo, headers: cabeceras, body, redirect: 'manual', signal: AbortSignal.timeout(o.timeout ?? 60_000) })
    const texto = await r.text()
    let json: unknown = null
    try {
      json = JSON.parse(texto)
    } catch {}
    return { estado: r.status, texto, json, cabeceras: r.headers }
  } catch (e) {
    return { estado: 0, texto: e instanceof Error ? e.message : String(e), json: null, cabeceras: null }
  }
}
export const ok = (r: Respuesta) => r.estado >= 200 && r.estado < 300
/** Un Intento a partir de una respuesta, con un detalle corto (sin tokens). */
export const intento = (r: Respuesta, hecho = ok(r)): Intento => ({ hecho, estado: r.estado, detalle: corto(r) })
export function corto(r: Respuesta): string {
  const j = r.json as Record<string, unknown> | null
  // Frappe: el tipo de error y el primer mensaje del servidor (viene como JSON dentro de JSON)
  if (j && typeof j.exc_type === 'string') {
    let m = ''
    try {
      m = String((JSON.parse(JSON.parse(String(j._server_messages ?? '[]'))[0] ?? '{}') as { message?: unknown }).message ?? '')
    } catch {}
    return `${r.estado}: ${j.exc_type}${m ? `: ${m.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 140)}` : ''}`
  }
  const msg =
    (j && typeof j === 'object' && (pick(j, ['error', 'message']) ?? pick(j, ['message']) ?? pick(j, ['exception']) ?? pick(j, ['detail']) ?? pick(j, ['error', 'data', 'message']) ?? pick(j, ['errors', 0, 'message']))) ||
    r.texto.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return `${r.estado}${msg ? `: ${String(msg).replace(/[0-9a-f]{32,}/gi, '…').slice(0, 160)}` : ''}`
}
function pick(o: unknown, camino: (string | number)[]): unknown {
  let x: unknown = o
  for (const k of camino) {
    if (!x || typeof x !== 'object') return undefined
    x = (x as Record<string | number, unknown>)[k]
  }
  return typeof x === 'string' || typeof x === 'number' ? x : undefined
}
/** Lanza un error claro si la app no aceptó algo que la regla necesitaba para preparar la prueba. */
export function exigir(r: Respuesta, que: string): Respuesta {
  if (!ok(r)) throw new Error(tr('motor-empresa.no_pude', { que, error: corto(r) }))
  return r
}
