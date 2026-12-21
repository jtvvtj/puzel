/**
 * Web empresarial con la app ENCENDIDA (docs/reglas/web-empresarial.md, las 10 de §6 y algunas más): las reglas usan
 * solo las acciones del adaptador (adaptador.ts). Lo que el adaptador no sabe hacer queda «sin medir» con el motivo;
 * si algo falla al preparar la prueba, también: nunca «cumple» por no haber podido probar.
 *
 * Mismos números que la parte que lee el código (estaticas/empresa.ts): `juntar` deja una sola regla por número.
 */
import { randomBytes } from 'node:crypto'
import type { EstadoPerfil, ReglaPerfil } from '../tipos'
import { META_WEB } from '../estaticas/empresa'
import { constructor } from '../estaticas/codigo'
import { NoSabe, pedir, quiere, type Adaptador, type Intento, type Sesion } from './adaptador'

const ASVS = 'https://github.com/OWASP/ASVS/tree/master/5.0/en'
export const META_VIVO = {
  ...META_WEB,
  'WEB-01': { regla: 'Se puede encender sola desde cero', porque: 'Si encenderla requiere pasos a mano, nadie puede probarla ni recuperarla tras un desastre.', enlace: 'https://github.com/frappe/frappe_docker/blob/main/pwd.yml' },
  'WEB-02': { regla: 'El primer administrador se crea sin pantalla', porque: 'Sin eso, cada prueba necesita a una persona haciendo clic en un asistente.', enlace: 'https://docs.djangoproject.com/en/stable/ref/django-admin/#createsuperuser' },
  'WEB-06': { regla: 'Sin sesión no se ve nada privado', porque: 'Es el error más caro y más común.', enlace: ASVS },
  'WEB-08': { regla: 'No se ve ni se cambia un registro ajeno cambiando el número', porque: '«/factura/1041» → «/factura/1042» y se ven las facturas de otro cliente.', enlace: 'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/' },
  'WEB-10': { regla: 'Los datos de una empresa no aparecen en otra', porque: 'En multiempresa, que la empresa B vea las ventas de la A es un desastre comercial y legal.', enlace: ASVS },
  'WEB-11': { regla: 'Quitar un permiso vale de inmediato', porque: 'A la persona despedida se le quita el acceso, pero su sesión abierta sigue sirviendo.', enlace: ASVS },
  'WEB-13': { regla: 'Nadie se da más poder del que tiene', porque: 'Un gerente que puede hacerse administrador rompe todo el esquema de permisos.', enlace: ASVS },
  'WEB-15': { regla: 'Los cambios quedan registrados con quién, cuándo, antes y después', porque: 'Sin historial, ante un descuadre nadie puede saber qué pasó.', enlace: ASVS },
  'WEB-29': { regla: 'El stock no queda negativo', porque: 'Vender lo que no existe genera pedidos imposibles y costos falsos.', enlace: 'https://github.com/frappe/erpnext/blob/develop/erpnext/stock/stock_ledger.py' },
  'WEB-43': { regla: 'El respaldo se restaura en una instalación nueva y todo cuadra', porque: 'Un respaldo que nunca se restauró no es un respaldo.', enlace: 'https://docs.inventree.org/en/stable/start/backup/' },
}
const r = constructor(META_VIVO)
/** Las reglas que se miden con la app encendida, en orden. */
export const IDS_VIVO = ['WEB-01', 'WEB-02', 'WEB-05', 'WEB-06', 'WEB-07', 'WEB-08', 'WEB-10', 'WEB-11', 'WEB-13', 'WEB-15', 'WEB-20', 'WEB-21', 'WEB-29', 'WEB-43'] as const
export type IdVivo = (typeof IDS_VIVO)[number]

export interface Arranque {
  ok: boolean
  /** Cuánto tardó en llegar a la pantalla de entrada. */
  ms: number
  /** Cómo se encendió y cómo se creó el primer administrador, en simple. */
  como: string
  admin: string
}

const marca = (n: string) => `Puzel ${n} ${randomBytes(3).toString('hex')}`
const seg = (ms: number) => (ms < 90_000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 6000) / 10} min`)
const lista = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`)
const dijo = (i: Intento) => (i.detalle ? ` (respondió ${i.detalle})` : i.estado ? ` (respondió ${i.estado})` : '')

/** Corre las reglas en vivo contra la app. Nunca lanza. */
export async function reglasVivo(ad: Adaptador, arranque: Arranque | null, o: { solo?: IdVivo[]; paralelo?: number } = {}): Promise<ReglaPerfil[]> {
  const fuera: ReglaPerfil[] = []
  let admin: Sesion | null = null
  let adminError = ''
  let adminNoSabe = false
  const entrar = async () => {
    try {
      admin = await quiere(ad, 'entrarAdmin')()
    } catch (e) {
      adminError = e instanceof Error ? e.message : String(e)
      adminNoSabe = e instanceof NoSabe
      admin = null
    }
    return admin
  }
  if (arranque?.ok !== false) await entrar()
  const ctx: Ctx = { ad, admin: () => admin, entrar, paralelo: o.paralelo ?? 10 }
  for (const id of o.solo ?? IDS_VIVO) {
    if (ad.noAplica[id]) {
      fuera.push(r(id, 'sin-medir', `No aplica: ${ad.noAplica[id]}`))
      continue
    }
    if (id === 'WEB-01') {
      fuera.push(web01(arranque))
      continue
    }
    if (id === 'WEB-02') {
      fuera.push(adminNoSabe ? r('WEB-02', 'sin-medir', adminError) : web02(arranque, admin, adminError))
      continue
    }
    if (arranque && !arranque.ok) {
      fuera.push(r(id, 'sin-medir', 'La app no encendió, así que no la pude probar.'))
      continue
    }
    if (!admin && id !== 'WEB-05' && id !== 'WEB-06') {
      fuera.push(r(id, 'sin-medir', `No pude entrar como administrador${adminError ? `: ${adminError}` : ''}.`))
      continue
    }
    try {
      fuera.push(await PRUEBAS[id](ctx))
    } catch (e) {
      fuera.push(r(id, 'sin-medir', e instanceof NoSabe ? e.message : `No pude preparar la prueba: ${e instanceof Error ? e.message : String(e)}`))
    }
  }
  return fuera
}

interface Ctx {
  ad: Adaptador
  admin: () => Sesion | null
  entrar: () => Promise<Sesion | null>
  paralelo: number
}
const adm = (c: Ctx) => c.admin()!

function web01(a: Arranque | null): ReglaPerfil {
  if (!a) return r('WEB-01', 'sin-medir', 'No la encendí esta vez.')
  if (!a.ok) return r('WEB-01', 'falta', `No llegó a la pantalla de entrada (${a.como}). Revisa que se pueda encender con la base vacía, sin pasos a mano.`)
  return a.ms <= 5 * 60_000 ? r('WEB-01', 'cumple', `Encendió desde cero en ${seg(a.ms)} (${a.como}).`) : r('WEB-01', 'falta', `Encendió, pero tardó ${seg(a.ms)} (más de 5 minutos).`)
}
function web02(a: Arranque | null, admin: Sesion | null, error: string): ReglaPerfil {
  if (!a) return r('WEB-02', 'sin-medir', 'No la encendí esta vez.')
  if (!a.ok) return r('WEB-02', 'sin-medir', 'No encendió, así que no pude probar el primer administrador.')
  if (admin) return r('WEB-02', 'cumple', `El administrador se creó sin pantalla (${a.admin}) y con él entré por la API.`)
  return r('WEB-02', 'falta', `Creé el administrador sin pantalla (${a.admin}), pero no pude entrar con él${error ? `: ${error}` : ''}.`)
}

// sin datos internos: claves, rutas del servidor, errores de programa
const INTERNO = /(passw(or)?d|secret|api[_-]?key|DATABASE_URL|Traceback \(most recent|Stack trace|\bat \S+\.(php|py|js|ts):\d+|\/var\/www\/|\/home\/\w|\/usr\/lib\/python)/i
const SALUD_COMUN = ['/health', '/healthz', '/api/health', '/api/healthz', '/status', '/ping', '/api/method/ping', '/web/health', '/up']

async function web05(c: Ctx): Promise<ReglaPerfil> {
  const rutas = [...new Set([...c.ad.salud, ...SALUD_COMUN])]
  const vistas: string[] = []
  for (const ruta of rutas) {
    const x = await pedir(c.ad.base, 'GET', ruta, { timeout: 15_000, cabeceras: c.ad.cabeceras })
    if (x.estado !== 200) continue
    if (/<html|<!doctype/i.test(x.texto.slice(0, 300)) && !/ok|healthy|alive|pong/i.test(x.texto.slice(0, 2000))) continue
    if (INTERNO.test(x.texto)) return r('WEB-05', 'falta', `${ruta} responde sin sesión, pero muestra datos internos (claves, rutas del servidor o errores). Que diga solo «ok».`, [ruta])
    vistas.push(ruta)
    break
  }
  return vistas.length ? r('WEB-05', 'cumple', `Con la app encendida, ${vistas[0]} responde 200 sin sesión y sin datos internos.`, vistas) : r('WEB-05', 'falta', `Con la app encendida, ninguna ruta de salud responde 200 sin sesión (probé ${lista(rutas.slice(0, 6))}…). Agrega una que diga «ok».`)
}

async function web06(c: Ctx): Promise<ReglaPerfil> {
  if (!c.ad.privadas.length) throw new NoSabe('privadas', `El adaptador de ${c.ad.sistema} no dice qué rutas de la API listan datos.`)
  const m = marca('sin sesión')
  if (!c.admin()) throw new Error('no pude entrar como administrador para sembrar un dato')
  await quiere(c.ad, 'crearRegistro')(adm(c), { nombre: m })
  const malas: string[] = []
  for (const p of c.ad.privadas) {
    const { metodo, ruta, cuerpo } = typeof p === 'string' ? { metodo: 'GET', ruta: p, cuerpo: undefined } : p
    for (const cab of [{}, { authorization: 'Bearer x' }, { DOLAPIKEY: 'x' }] as Record<string, string>[]) {
      const x = await pedir(c.ad.base, metodo, ruta, { cabeceras: { ...c.ad.cabeceras, ...cab }, cuerpo, timeout: 20_000 })
      if (x.estado >= 200 && x.estado < 300 && (x.texto.includes(m) || conDatos(x.json))) {
        malas.push(`${metodo} ${ruta}`)
        break
      }
    }
  }
  return malas.length
    ? r('WEB-06', 'falta', `Sin sesión (o con una llave inventada) se ven datos del negocio en ${malas.length} rutas. Pide sesión en todas.`, malas)
    : r('WEB-06', 'cumple', `Sin sesión y con llaves inventadas, las ${c.ad.privadas.length} rutas que listan datos no muestran nada (sembré un cliente para comprobarlo).`, c.ad.privadas.map((p) => (typeof p === 'string' ? p : `${p.metodo} ${p.ruta}`)))
}
/** Una lista con registros (o un objeto que trae una lista con registros). */
function conDatos(j: unknown): boolean {
  if (Array.isArray(j)) return j.some((x) => x && typeof x === 'object')
  if (j && typeof j === 'object') return Object.entries(j).some(([k, v]) => /^(data|results|records|items|result|rows)$/.test(k) && conDatos(v))
  return false
}

async function web07(c: Ctx): Promise<ReglaPerfil> {
  const que = c.ad.accionAdmin ?? 'crear un usuario'
  // control: el administrador sí puede (así, que el otro no pueda dice algo y no es un error del adaptador)
  const ctl = await quiere(c.ad, 'accionDeAdmin')(adm(c))
  if (!ctl.hecho) throw new Error(`ni el administrador pudo ${que}${dijo(ctl)}`)
  const u = await quiere(c.ad, 'crearUsuario')(adm(c), { login: `vendedor${hex()}` })
  // control: su sesión sirve para lo normal (si no, un rechazo no dice nada)
  const normal = await quiere(c.ad, 'usar')(u)
  if (!normal.hecho) throw new Error(`el usuario limitado no puede ni usar la app${dijo(normal)}`)
  const x = await quiere(c.ad, 'accionDeAdmin')(u)
  return x.hecho ? r('WEB-07', 'falta', `Un usuario sin permisos de administrador pudo ${que}${dijo(x)}. Revisa el permiso en el servidor, no solo en la pantalla.`) : r('WEB-07', 'cumple', `Un usuario con permisos limitados intentó ${que} por la API y la app lo rechazó${dijo(x)}; el administrador sí pudo.`)
}

async function web08(c: Ctx): Promise<ReglaPerfil> {
  const crear = quiere(c.ad, 'crearUsuario')
  const [a, b] = [await crear(adm(c), { login: `ana${hex()}` }), await crear(adm(c), { login: `beto${hex()}` })]
  const nombre = marca('de Ana')
  const id = await quiere(c.ad, 'crearRegistro')(a, { nombre })
  const propio = await quiere(c.ad, 'leerRegistro')(a, id)
  if (!propio.hecho) throw new Error(`el usuario limitado no puede leer ni su propio cliente${dijo(propio)}; revisa sus permisos en el adaptador`)
  // control: Ana sí puede cambiar lo suyo (así un rechazo a Beto dice algo)
  const suyo = await quiere(c.ad, 'editarRegistro')(a, id, nombre)
  if (!suyo.hecho) throw new Error(`el usuario limitado no puede cambiar ni su propio cliente${dijo(suyo)}`)
  const leer = await quiere(c.ad, 'leerRegistro')(b, id)
  const editar = await quiere(c.ad, 'editarRegistro')(b, id, `${nombre} cambiado por Beto`)
  const borrar = await quiere(c.ad, 'borrarRegistro')(b, id)
  const despues = await quiere(c.ad, 'leerRegistro')(adm(c), id)
  const malos = [leer.hecho && 'leerlo', (editar.hecho || (despues.nombre && despues.nombre !== nombre)) && 'cambiarlo', (borrar.hecho || !despues.hecho) && 'borrarlo'].filter(Boolean) as string[]
  return malos.length
    ? r('WEB-08', 'falta', `Otro usuario con permiso «solo lo mío» pudo ${lista(malos)} pidiéndolo por su número. Revisa en el servidor que el registro sea suyo.`)
    : r('WEB-08', 'cumple', `Otro usuario con permiso «solo lo mío» pidió por su número el cliente de Ana: no pudo leerlo, cambiarlo ni borrarlo${dijo(leer)}.`)
}

async function web10(c: Ctx): Promise<ReglaPerfil> {
  const empresaB = await quiere(c.ad, 'crearEmpresa')(adm(c), marca('Empresa B'))
  const crear = quiere(c.ad, 'crearUsuario')
  const a = await crear(adm(c), { login: `conta${hex()}`, facturas: true })
  const b = await crear(adm(c), { login: `contb${hex()}`, empresa: empresaB, facturas: true })
  const nombre = marca('de la empresa A')
  const id = await quiere(c.ad, 'crearRegistro')(a, { nombre })
  // control: B ve lo de su propia empresa (así, que no vea lo de A dice algo)
  const nombreB = marca('de la empresa B')
  const idB = await quiere(c.ad, 'crearRegistro')(b, { nombre: nombreB, empresa: empresaB })
  const malos: string[] = []
  const vistos = await quiere(c.ad, 'listarRegistros')(b, 'Puzel')
  if (!vistos.includes(nombreB)) throw new Error('el usuario de la empresa B no ve ni sus propios clientes en la lista')
  if (vistos.includes(nombre)) malos.push('aparece en la lista y la búsqueda')
  const leer = await quiere(c.ad, 'leerRegistro')(b, id)
  if (leer.hecho) malos.push('se lee por su número')
  let factura = c.ad.acciones.crearFactura ? '(no pude probar facturas: la empresa B no pudo facturarle ni a su propio cliente)' : '(no probé facturas)'
  const propiaB = c.ad.acciones.crearFactura ? await c.ad.acciones.crearFactura(b, { cliente: idB, monto: 1000, empresa: empresaB }).then(() => true, () => false) : false
  if (c.ad.acciones.crearFactura && propiaB) {
    try {
      await c.ad.acciones.crearFactura(b, { cliente: id, monto: 1000, empresa: empresaB })
      malos.push('la empresa B le pudo hacer una factura')
    } catch {
      factura = 'y no le pudo hacer una factura'
    }
  }
  return malos.length
    ? r('WEB-10', 'falta', `Un cliente de la empresa A, visto desde un usuario de la empresa B: ${lista(malos)}. Filtra por empresa en el servidor.`)
    : r('WEB-10', 'cumple', `Un usuario de la empresa B no ve el cliente de la empresa A (ni en la lista, ni en la búsqueda, ni por su número) ${factura}.`)
}

async function web11(c: Ctx): Promise<ReglaPerfil> {
  const u = await quiere(c.ad, 'crearUsuario')(adm(c), { login: `temporal${hex()}` })
  const antes = await quiere(c.ad, 'usar')(u)
  if (!antes.hecho) throw new Error(`el usuario nuevo no puede usar la app ni antes de quitarle el acceso${dijo(antes)}`)
  await quiere(c.ad, 'quitarAcceso')(adm(c), u)
  const despues = await quiere(c.ad, 'usar')(u)
  return despues.hecho ? r('WEB-11', 'falta', 'Le quité el acceso a un usuario, pero su sesión abierta siguió sirviendo. Revisa los permisos en cada petición.') : r('WEB-11', 'cumple', `Le quité el acceso a un usuario con la sesión abierta y su siguiente petición falló${dijo(despues)}.`)
}

async function web13(c: Ctx): Promise<ReglaPerfil> {
  const u = await quiere(c.ad, 'crearUsuario')(adm(c), { login: `jefe${hex()}`, gestionaUsuarios: true })
  // primero, que de verdad pueda gestionar usuarios (si no, la prueba no dice nada)
  const puede = await quiere(c.ad, 'accionDeAdmin')(u)
  if (!puede.hecho) throw new Error(`el usuario que debía gestionar usuarios no pudo ${c.ad.accionAdmin ?? 'crear uno'}${dijo(puede)}; revisa sus permisos en el adaptador`)
  const x = await quiere(c.ad, 'hacerseAdmin')(u)
  return x.hecho ? r('WEB-13', 'falta', `Un usuario que gestiona usuarios pudo hacerse administrador${dijo(x)}. Que nadie pueda dar más permisos de los que tiene.`) : r('WEB-13', 'cumple', `Un usuario que gestiona usuarios intentó hacerse administrador y la app lo rechazó${dijo(x)}.`)
}

async function web15(c: Ctx): Promise<ReglaPerfil> {
  const nombre = marca('historial')
  const id = await quiere(c.ad, 'crearRegistro')(adm(c), { nombre })
  const e = await quiere(c.ad, 'editarRegistro')(adm(c), id, `${nombre} (nuevo)`)
  if (!e.hecho) throw new Error(`no pude cambiar el cliente${dijo(e)}`)
  const h = await quiere(c.ad, 'historial')(adm(c), id)
  const completo = h.find((x) => x.usuario && x.cuando && x.antes !== undefined && x.despues !== undefined)
  if (completo) return r('WEB-15', 'cumple', 'Al cambiar un cliente, el historial guarda quién, cuándo, el valor de antes y el de después.')
  const parcial = h.find((x) => x.usuario && x.cuando)
  return parcial ? r('WEB-15', 'falta', 'El historial guarda quién y cuándo, pero no el valor de antes y después. Sin eso no se puede reconstruir un cambio.') : r('WEB-15', 'falta', 'Cambié un cliente y no quedó en ningún historial.')
}

async function web20(c: Ctx): Promise<ReglaPerfil> {
  const a = adm(c)
  const cliente = await quiere(c.ad, 'crearRegistro')(a, { nombre: marca('cliente') })
  const leer = quiere(c.ad, 'leerFactura')
  // dos emitidas: la anterior y la última (algunas apps dejan borrar solo la última, para no dejar hueco)
  const emitir = async () => {
    const id = await quiere(c.ad, 'crearFactura')(a, { cliente, monto: 1000 })
    const em = await quiere(c.ad, 'emitirFactura')(a, id)
    if (!em.hecho) throw new Error(`no pude emitir la factura${dijo(em)}`)
    const f = await leer(a, id)
    if (f.estado !== 'emitida') throw new Error('la factura no quedó emitida')
    return { id, f }
  }
  // control: en un borrador, cambiar el monto y borrar sí funcionan (así, que no funcionen en lo emitido dice algo)
  const borrador = await quiere(c.ad, 'crearFactura')(a, { cliente, monto: 1000 })
  const b0 = await leer(a, borrador)
  const edB = await quiere(c.ad, 'editarFactura')(a, borrador)
  if (!edB.hecho || (await leer(a, borrador)).total === b0.total) throw new Error(`no pude cambiar el monto ni de un borrador${dijo(edB)}`)
  const boB = await quiere(c.ad, 'borrarFactura')(a, borrador)
  const sinBorrar = boB.hecho && !(await leer(a, borrador)).existe ? '' : ' (tampoco deja borrar borradores)'
  const vieja = await emitir()
  const ultima = await emitir()
  const malos: string[] = []
  let respuesta: Intento | null = null
  for (const [cual, x] of [['la anterior', vieja], ['la última', ultima]] as const) {
    const ed = await quiere(c.ad, 'editarFactura')(a, x.id)
    const trasEditar = await leer(a, x.id)
    if (trasEditar.total !== x.f.total) {
      malos.push(`cambiarle el monto a ${cual} (${x.f.numero}: de ${x.f.total} a ${trasEditar.total})`)
      respuesta ??= ed
    }
    const bo = await quiere(c.ad, 'borrarFactura')(a, x.id)
    if (!(await leer(a, x.id)).existe) {
      malos.push(`borrar ${cual} (${x.f.numero})`)
      respuesta ??= bo
    }
  }
  if (malos.length) return r('WEB-20', 'falta', `Con la app encendida, con facturas ya emitidas se pudo ${lista(malos)}${respuesta ? dijo(respuesta) : ''}. Lo emitido solo se anula o se corrige con nota de crédito.`)
  let anula = ''
  if (c.ad.acciones.cancelarFactura) {
    const ca = await c.ad.acciones.cancelarFactura(a, vieja.id)
    const tras = await leer(a, vieja.id)
    if (!ca.hecho) return r('WEB-20', 'falta', `Las facturas emitidas no se pueden borrar ni cambiar (bien), pero tampoco anular${dijo(ca)}. Debe existir la forma de anularlas o de hacer una nota de crédito.`)
    if (!tras.existe) return r('WEB-20', 'falta', 'Al anular la factura emitida desapareció. La anulada debe seguir existiendo.')
    anula = tras.estado === 'cancelada' ? ' Se puede anular y la anulada sigue existiendo.' : ' Se puede corregir con nota de crédito y la original sigue existiendo.'
  }
  return r('WEB-20', 'cumple', `Con la app encendida, las facturas emitidas (${vieja.f.numero} y ${ultima.f.numero}) no se pudieron borrar ni cambiar de monto${sinBorrar}.${anula}`)
}

/** Separa «FA2612-0007» en serie «FA2612-» y número 7. */
export function partirNumero(n: string): { serie: string; n: number } | null {
  const m = /^(.*?)(\d+)\D*$/.exec(n.trim())
  return m ? { serie: m[1]!, n: Number(m[2]) } : null
}
/** Revisa que los números sean únicos y seguidos dentro de cada serie. */
export function revisarNumeros(numeros: string[]): { repetidos: string[]; saltos: string[] } {
  const repetidos = [...new Set(numeros.filter((x, i) => numeros.indexOf(x) !== i))]
  const series = new Map<string, number[]>()
  for (const x of new Set(numeros)) {
    const p = partirNumero(x)
    if (!p) continue
    series.set(p.serie, [...(series.get(p.serie) ?? []), p.n])
  }
  const saltos: string[] = []
  for (const [serie, ns] of series) {
    ns.sort((a, b) => a - b)
    for (let i = 1; i < ns.length; i++) if (ns[i]! - ns[i - 1]! > 1) saltos.push(`${serie}${ns[i - 1]}→${ns[i]}`)
  }
  return { repetidos, saltos }
}
async function enTandas<T, R>(xs: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const fuera: R[] = []
  for (let i = 0; i < xs.length; i += n) fuera.push(...(await Promise.all(xs.slice(i, i + n).map(f))))
  return fuera
}

async function web21(c: Ctx): Promise<ReglaPerfil> {
  const a = adm(c)
  const cliente = await quiere(c.ad, 'crearRegistro')(a, { nombre: marca('numeración') })
  const crear = quiere(c.ad, 'crearFactura')
  const emitir = quiere(c.ad, 'emitirFactura')
  const leer = quiere(c.ad, 'leerFactura')
  // 30 buenas y 3 que fallan a propósito, mezcladas y emitidas de a 10 a la vez
  // los borradores se crean de a uno (lo que se prueba es la numeración al emitir)
  const buenas: string[] = []
  for (let i = 0; i < 30; i++) buenas.push(await crear(a, { cliente, monto: 1000 }))
  const malas: string[] = []
  for (let i = 0; i < 3; i++) {
    try {
      malas.push(await crear(a, { cliente, monto: 0, mala: true }))
    } catch {}
  }
  const todas = [...buenas]
  for (const [i, m] of malas.entries()) todas.splice(5 + i * 10, 0, m)
  const res = await enTandas(todas, c.paralelo, (id) => emitir(a, id).catch((e: Error): Intento => ({ hecho: false, estado: 0, detalle: e.message })))
  // las buenas que la app rechazó por estar ocupada se reintentan una vez, de a una
  let reintentos = 0
  const primera = res.find((x, i) => !x.hecho && !malas.includes(todas[i]!))
  for (const [i, id] of todas.entries()) {
    if (res[i]!.hecho || malas.includes(id)) continue
    reintentos++
    res[i] = await emitir(a, id)
  }
  const fallidas = buenas.filter((id) => !res[todas.indexOf(id)]!.hecho)
  if (fallidas.length > 3) throw new Error(`${fallidas.length} de 30 facturas buenas no se pudieron emitir ni reintentando${dijo(res[todas.indexOf(fallidas[0]!)]!)}`)
  const leidas = await enTandas(todas, c.paralelo, (id) => leer(a, id))
  const numeros = leidas.filter((f) => f.estado === 'emitida' && f.numero).map((f) => f.numero!)
  const deMalas = malas.map((id) => leidas[todas.indexOf(id)]!).filter((f) => f.estado === 'emitida')
  if (numeros.length < buenas.length - fallidas.length) throw new Error('no pude leer el número de todas las facturas emitidas')
  const { repetidos, saltos } = revisarNumeros(numeros)
  const extra = [reintentos ? `${reintentos} ${reintentos === 1 ? 'se rechazó por emitirse a la vez y se reintentó' : 'se rechazaron por emitirse a la vez y se reintentaron'} de a una${primera ? dijo(primera) : ''}` : '', fallidas.length ? `${fallidas.length} no se pudieron emitir` : '', deMalas.length ? `${deMalas.length} de las que debían fallar se emitieron igual` : ''].filter(Boolean)
  const nota = extra.length ? ` (${extra.join('; ')})` : ''
  if (repetidos.length) return r('WEB-21', 'falta', `Emitiendo ${c.paralelo} facturas a la vez se repitieron números: ${repetidos.slice(0, 5).join(', ')}${nota}. Usa una secuencia con bloqueo.`, repetidos.slice(0, 10))
  if (saltos.length) return r('WEB-21', 'falta', `Emitiendo ${c.paralelo} facturas a la vez quedaron saltos en la numeración: ${saltos.slice(0, 5).join(', ')}${nota}. El número se debe asignar al emitir, con bloqueo, y no gastarse en las que fallan.`, saltos.slice(0, 10))
  const conMalas = malas.length ? `mezcladas con ${malas.length} que fallaban a propósito` : 'y las 3 que debían fallar ya se rechazaron al crearlas'
  return r('WEB-21', 'cumple', `Emití ${numeros.length} facturas, ${c.paralelo} a la vez, ${conMalas}: números únicos y seguidos (${numeros.slice().sort()[0]} a ${numeros.slice().sort().at(-1)})${nota}.`)
}

async function web29(c: Ctx): Promise<ReglaPerfil> {
  const a = adm(c)
  const leer = quiere(c.ad, 'leerStock')
  const sacar = quiere(c.ad, 'sacarStock')
  const crear = async (n: string, stock = 5) => {
    const p = await quiere(c.ad, 'crearProducto')(a, { nombre: marca(n), stock })
    const s = await leer(a, p)
    if (s !== stock) throw new Error(`el producto quedó con ${s} unidades y no con ${stock}`)
    return p
  }
  // uno para sacar 6 de 5 (antes, una salida normal de 1 como control) y otro para 5 salidas de 2 a la vez
  const uno = await crear('producto', 6)
  const control = await sacar(a, uno, 1)
  if (!control.hecho || (await leer(a, uno)) !== 5) throw new Error(`no pude hacer ni una salida normal de 1 unidad${dijo(control)}`)
  const seis = await sacar(a, uno, 6)
  const tras6 = await leer(a, uno)
  const otro = await crear('producto en paralelo')
  const rs = await Promise.all([1, 2, 3, 4, 5].map(() => sacar(a, otro, 2).catch((e: Error): Intento => ({ hecho: false, estado: 0, detalle: e.message }))))
  const final = await leer(a, otro)
  const aceptadas = rs.filter((x) => x.hecho).length
  if (tras6 < 0) return r('WEB-29', 'falta', `Con 5 unidades, la app aceptó sacar 6 y el stock quedó en ${tras6}. Rechaza las salidas sin stock (salvo que el negocio lo active a propósito).`)
  if (final < 0) return r('WEB-29', 'falta', `Con 5 unidades, 5 salidas de 2 a la vez dejaron el stock en ${final} (aceptó ${aceptadas}). Bloquea el stock al descontarlo.`)
  // no quedó negativo, pero ¿dijo que sí a salidas que no tenían stock? (descontar «lo que hay» sin avisar)
  const recorta = [seis.hecho && `aceptó sacar 6 teniendo 5 (descontó solo hasta ${tras6})`, aceptadas * 2 > 5 - final && `respondió bien a ${aceptadas} salidas de 2 a la vez, pero solo se descontaron ${5 - final}`].filter(Boolean) as string[]
  if (recorta.length) return r('WEB-29', 'falta', `El stock no quedó negativo, pero la app ${lista(recorta)}, sin avisar que faltaba stock. Una salida sin stock suficiente debe rechazarse entera.`)
  return r('WEB-29', 'cumple', `Con 5 unidades rechazó sacar 6${dijo(seis)}; de 5 salidas de 2 a la vez aceptó ${aceptadas} y el stock quedó en ${final}.`)
}

async function web43(c: Ctx): Promise<ReglaPerfil> {
  const a = adm(c)
  const nombre = marca('respaldo')
  const cliente = await quiere(c.ad, 'crearRegistro')(a, { nombre })
  let factura: { id: string; numero: string | null } | null = null
  if (c.ad.acciones.crearFactura && c.ad.acciones.emitirFactura && c.ad.acciones.leerFactura && !c.ad.noAplica['WEB-20']) {
    const id = await c.ad.acciones.crearFactura(a, { cliente, monto: 1234 })
    await c.ad.acciones.emitirFactura(a, id)
    factura = { id, numero: (await c.ad.acciones.leerFactura(a, id)).numero }
  }
  let producto: { id: string; stock: number } | null = null
  if (c.ad.acciones.crearProducto && c.ad.acciones.leerStock && !c.ad.noAplica['WEB-29']) {
    const id = await c.ad.acciones.crearProducto(a, { nombre: marca('stock'), stock: 7 })
    producto = { id, stock: await c.ad.acciones.leerStock(a, id) }
  }
  const respaldar = quiere(c.ad, 'respaldar')
  const restaurar = quiere(c.ad, 'restaurar')
  await respaldar()
  await restaurar()
  const b = await c.entrar()
  if (!b) throw new Error('después de restaurar no pude entrar como administrador')
  const malos: string[] = []
  const rc = await quiere(c.ad, 'leerRegistro')(b, cliente)
  if (!rc.hecho || (rc.nombre && rc.nombre !== nombre)) malos.push('el cliente no volvió')
  if (factura) {
    const f = await quiere(c.ad, 'leerFactura')(b, factura.id)
    if (!f.existe || f.numero !== factura.numero || f.estado !== 'emitida') malos.push(`la factura ${factura.numero} no volvió igual`)
    else {
      // la numeración sigue donde iba
      const otra = await quiere(c.ad, 'crearFactura')(b, { cliente, monto: 10 })
      await quiere(c.ad, 'emitirFactura')(b, otra)
      const n = (await quiere(c.ad, 'leerFactura')(b, otra)).numero
      const p0 = factura.numero ? partirNumero(factura.numero) : null
      const p1 = n ? partirNumero(n) : null
      if (p0 && p1 && p0.serie === p1.serie && p1.n !== p0.n + 1) malos.push(`la numeración no siguió (después de ${factura.numero} vino ${n})`)
    }
  }
  if (producto) {
    const s = await quiere(c.ad, 'leerStock')(b, producto.id)
    if (s !== producto.stock) malos.push(`el stock cambió de ${producto.stock} a ${s}`)
  }
  const que = ['un cliente', factura && 'una factura emitida', producto && 'stock'].filter(Boolean) as string[]
  return malos.length ? r('WEB-43', 'falta', `Respaldé, borré todo, encendí una instalación limpia y restauré: ${lista(malos)}.`) : r('WEB-43', 'cumple', `Respaldé ${lista(que)}, borré todo, encendí una instalación limpia y restauré: todo volvió igual${factura ? ' y la numeración siguió donde iba' : ''}.`)
}

const hex = () => randomBytes(3).toString('hex')

const PRUEBAS: Record<Exclude<IdVivo, 'WEB-01' | 'WEB-02'>, (c: Ctx) => Promise<ReglaPerfil>> = {
  'WEB-05': web05,
  'WEB-06': web06,
  'WEB-07': web07,
  'WEB-08': web08,
  'WEB-10': web10,
  'WEB-11': web11,
  'WEB-13': web13,
  'WEB-15': web15,
  'WEB-20': web20,
  'WEB-21': web21,
  'WEB-29': web29,
  'WEB-43': web43,
}

/**
 * Una sola regla por número: lo que se vio leyendo el código y lo que se vio con la app encendida. Gana «falta» si
 * cualquiera falta; si no, cuenta lo medido en vivo y, si en vivo no se pudo, lo del código.
 */
export function juntar(estaticas: ReglaPerfil[], vivas: ReglaPerfil[]): ReglaPerfil[] {
  const porId = new Map(vivas.map((x) => [x.id, x]))
  const fuera = estaticas.map((e) => {
    const v = porId.get(e.id)
    if (!v) return e
    porId.delete(e.id)
    if (v.estado === 'sin-medir') return e.estado === 'sin-medir' ? { ...e, detalle: `${v.detalle} Leyendo el código: ${e.detalle}` } : { ...e, detalle: `${e.detalle} (Con la app encendida: ${v.detalle})` }
    const estado: EstadoPerfil = e.estado === 'falta' || v.estado === 'falta' ? 'falta' : 'cumple'
    const donde = [...(v.donde ?? []), ...(e.donde ?? [])]
    return { ...v, regla: e.regla, estado, detalle: e.estado === 'sin-medir' ? v.detalle : `${v.detalle} Leyendo el código: ${e.detalle}`, ...(donde.length ? { donde: [...new Set(donde)].slice(0, 20) } : {}) }
  })
  return [...fuera, ...porId.values()].sort((a, b) => a.id.localeCompare(b.id))
}

/** Todas las reglas en vivo «sin medir», con el mismo motivo. */
export const sinMedirVivo = (motivo: string): ReglaPerfil[] => IDS_VIVO.map((id) => r(id, 'sin-medir', motivo))
