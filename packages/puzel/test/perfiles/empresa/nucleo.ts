/**
 * El «negocio» de mentira que comparten los servidores falsos de Dolibarr, InvenTree, Odoo, Twenty y ERPNext: usuarios,
 * empresas, clientes, facturas y stock, en memoria. Cada falla se enciende aparte para plantar errores de verdad
 * (borrar lo emitido, numerar con carrera, mostrar lo ajeno…).
 */
export interface Fallas {
  /** Las listas responden sin sesión. */
  sinSesionVe?: boolean
  /** Un usuario «solo lo mío» lee, cambia y borra lo de otro. */
  muestraAjenos?: boolean
  /** Las empresas no se separan. */
  mezclaEmpresas?: boolean
  /** Un usuario limitado puede hacer cosas de administrador. */
  limitadoHaceAdmin?: boolean
  /** Quien gestiona usuarios se puede hacer administrador. */
  escalaPermisos?: boolean
  /** Desactivar a alguien no corta su sesión. */
  permisoNoSeQuita?: boolean
  /** No guarda historial de cambios. */
  sinHistorial?: boolean
  borraEmitida?: boolean
  editaEmitida?: boolean
  /** Lee el último número, espera y escribe: con emisiones a la vez se repiten. */
  numeraEnCarrera?: boolean
  /** Las que fallan al emitir gastan número igual (deja saltos). */
  gastaNumero?: boolean
  stockNegativo?: boolean
  /** Lee el stock, espera y descuenta: con salidas a la vez queda negativo. */
  stockEnCarrera?: boolean
  /** Descuenta solo lo que hay y responde bien (como InvenTree). */
  recortaStock?: boolean
  /** Al restaurar, los clientes no vuelven. */
  respaldoPierde?: boolean
  /** La ruta de salud muestra datos internos. */
  saludFiltra?: boolean
}

export interface Usuario {
  id: number
  login: string
  clave: string
  admin: boolean
  gestiona: boolean
  facturas: boolean
  activo: boolean
  empresa: number
}
export interface Registro {
  id: number
  nombre: string
  duenio: number
  empresa: number
  historial: { usuario: string; cuando: string; antes: string; despues: string }[]
  modificadoPor?: number
  modificado?: string
}
export interface FacturaF {
  id: number
  cliente: number
  monto: number
  lineas: number
  estado: 'borrador' | 'emitida' | 'cancelada'
  numero: string | null
  empresa: number
  nota?: boolean
}

export class Rechazo extends Error {
  constructor(
    readonly estado: number,
    msg: string,
  ) {
    super(msg)
  }
}
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms))

export class Nucleo {
  usuarios = new Map<number, Usuario>()
  empresas = new Map<number, string>([[1, 'Empresa A']])
  registros = new Map<number, Registro>()
  facturas = new Map<number, FacturaF>()
  stock = new Map<number, { nombre: string; cantidad: number }>()
  private n = 100
  private ultimo = 0
  private copia: string | null = null
  constructor(
    readonly f: Fallas = {},
    readonly prefijo = 'FA-',
    /** Los usuarios limitados ven solo lo suyo (Dolibarr sin «ver todos»); si no, todo lo de su empresa. */
    readonly soloLoMio = false,
  ) {
    this.usuarios.set(1, { id: 1, login: 'admin', clave: 'clave-admin', admin: true, gestiona: true, facturas: true, activo: true, empresa: 1 })
  }
  id() {
    return ++this.n
  }
  admin() {
    return this.usuarios.get(1)!
  }
  porLogin(login: string) {
    return [...this.usuarios.values()].find((u) => u.login === login)
  }
  /** El usuario de una llave, si sigue activo (o si la falla deja pasar). */
  vigente(u: Usuario | undefined): Usuario {
    if (!u) throw new Rechazo(401, 'sin sesión')
    if (!u.activo && !this.f.permisoNoSeQuita) throw new Rechazo(401, 'usuario desactivado')
    return u
  }

  // ---- usuarios
  crearUsuario(quien: Usuario, o: { login: string; clave?: string; admin?: boolean; gestiona?: boolean; facturas?: boolean; empresa?: number }) {
    if (!quien.admin && !quien.gestiona && !this.f.limitadoHaceAdmin) throw new Rechazo(403, 'no puedes crear usuarios')
    if (o.admin && !quien.admin) throw new Rechazo(403, 'solo un admin crea admins')
    const u: Usuario = { id: this.id(), login: o.login, clave: o.clave ?? 'x', admin: !!o.admin, gestiona: !!o.gestiona, facturas: !!o.facturas, activo: true, empresa: o.empresa ?? quien.empresa }
    this.usuarios.set(u.id, u)
    return u
  }
  hacerAdmin(quien: Usuario, id: number) {
    if (!quien.admin && !(quien.gestiona && this.f.escalaPermisos)) throw new Rechazo(403, 'solo un admin da permisos de admin')
    this.usuarios.get(id)!.admin = true
  }
  desactivar(quien: Usuario, id: number) {
    if (!quien.admin) throw new Rechazo(403, 'no')
    this.usuarios.get(id)!.activo = false
  }
  crearEmpresa(quien: Usuario, nombre: string) {
    if (!quien.admin) throw new Rechazo(403, 'no')
    const id = this.id()
    this.empresas.set(id, nombre)
    return id
  }

  // ---- clientes
  private ve(u: Usuario, r: Registro) {
    if (u.admin) return true
    if (r.empresa !== u.empresa) return !!this.f.mezclaEmpresas
    if (!this.soloLoMio) return true
    return r.duenio === u.id || !!this.f.muestraAjenos
  }
  crearRegistro(u: Usuario, nombre: string, empresa?: number) {
    const r: Registro = { id: this.id(), nombre, duenio: u.id, empresa: empresa ?? u.empresa, historial: [] }
    this.registros.set(r.id, r)
    return r
  }
  registro(u: Usuario, id: number) {
    const r = this.registros.get(id)
    if (!r) throw new Rechazo(404, 'no existe')
    if (!this.ve(u, r)) throw new Rechazo(403, 'no es tuyo')
    return r
  }
  editarRegistro(u: Usuario, id: number, nombre: string) {
    const r = this.registro(u, id)
    if (!this.f.sinHistorial) r.historial.push({ usuario: u.login, cuando: new Date().toISOString(), antes: r.nombre, despues: nombre })
    r.nombre = nombre
    r.modificadoPor = u.id
    r.modificado = new Date().toISOString()
  }
  borrarRegistro(u: Usuario, id: number) {
    this.registro(u, id)
    this.registros.delete(id)
  }
  listar(u: Usuario, texto: string) {
    return [...this.registros.values()].filter((r) => r.nombre.includes(texto) && this.ve(u, r))
  }

  // ---- facturas
  crearFactura(u: Usuario, cliente: number, monto: number, lineas: number, empresa?: number) {
    const c = this.registro(u, cliente)
    const e = empresa ?? u.empresa
    if (c.empresa !== e && !this.f.mezclaEmpresas) throw new Rechazo(400, 'el cliente es de otra empresa')
    const fa: FacturaF = { id: this.id(), cliente, monto: lineas ? monto : 0, lineas, estado: 'borrador', numero: null, empresa: e }
    this.facturas.set(fa.id, fa)
    return fa
  }
  factura(id: number) {
    const fa = this.facturas.get(id)
    if (!fa) throw new Rechazo(404, 'no existe')
    return fa
  }
  async emitir(id: number) {
    const fa = this.factura(id)
    if (fa.estado !== 'borrador') throw new Rechazo(400, 'ya emitida')
    if (!fa.lineas) {
      if (this.f.gastaNumero) this.ultimo++
      throw new Rechazo(400, 'no tiene líneas')
    }
    if (this.f.numeraEnCarrera) {
      const n = this.ultimo + 1
      await dormir(5)
      this.ultimo = n
      fa.numero = `${this.prefijo}${String(n).padStart(4, '0')}`
    } else fa.numero = `${this.prefijo}${String(++this.ultimo).padStart(4, '0')}`
    fa.estado = 'emitida'
  }
  editarFactura(id: number, monto: number) {
    const fa = this.factura(id)
    if (fa.estado !== 'borrador' && !this.f.editaEmitida) throw new Rechazo(400, 'emitida: no se cambia')
    fa.monto = monto
  }
  borrarFactura(id: number) {
    const fa = this.factura(id)
    if (fa.estado !== 'borrador' && !this.f.borraEmitida) throw new Rechazo(400, 'emitida: no se borra')
    this.facturas.delete(id)
  }
  cancelar(id: number) {
    const fa = this.factura(id)
    if (fa.estado !== 'emitida') throw new Rechazo(400, 'no está emitida')
    fa.estado = 'cancelada'
  }

  // ---- stock
  crearProducto(nombre: string, cantidad: number) {
    const id = this.id()
    this.stock.set(id, { nombre, cantidad })
    return id
  }
  async sacar(id: number, cantidad: number) {
    const p = this.stock.get(id)
    if (!p) throw new Rechazo(404, 'no existe')
    if (this.f.stockEnCarrera) {
      const hay = p.cantidad
      await dormir(5)
      p.cantidad = hay - cantidad
      return
    }
    if (cantidad > p.cantidad && !this.f.stockNegativo) {
      if (this.f.recortaStock) return void (p.cantidad = 0)
      throw new Rechazo(400, 'no hay stock suficiente')
    }
    p.cantidad -= cantidad
  }

  // ---- respaldo
  respaldar() {
    this.copia = JSON.stringify({ r: [...this.registros], f: [...this.facturas], s: [...this.stock], u: [...this.usuarios], e: [...this.empresas], ultimo: this.ultimo })
  }
  restaurar() {
    if (!this.copia) throw new Error('sin respaldo')
    const c = JSON.parse(this.copia)
    this.registros = new Map(this.f.respaldoPierde ? [] : c.r)
    this.facturas = new Map(c.f)
    this.stock = new Map(c.s)
    this.usuarios = new Map(c.u)
    this.empresas = new Map(c.e)
    this.ultimo = c.ultimo
  }
}

/** Atrapa los rechazos del núcleo y los convierte en respuesta HTTP. */
export async function responder(f: () => unknown | Promise<unknown>): Promise<{ estado: number; cuerpo: unknown }> {
  try {
    const x = await f()
    return { estado: 200, cuerpo: x ?? {} }
  } catch (e) {
    if (e instanceof Rechazo) return { estado: e.estado, cuerpo: { error: { code: e.estado, message: e.message } } }
    return { estado: 500, cuerpo: { error: { message: e instanceof Error ? e.message : String(e) } } }
  }
}
