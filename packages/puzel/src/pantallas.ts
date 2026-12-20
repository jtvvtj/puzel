/**
 * Lo que muestran las pantallas de «Mi app» en el Studio, con los mismos análisis de la terminal y dicho en simple.
 * Solo leen la app; ninguna la ejecuta ni la cambia.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { analyze } from './analyze'
import { codigoDe, sinEnlaces } from './comprobar/codigo'
import { comparar } from './comparar'
import { readEstado } from './estado'
import type { Falta, Inventario } from './partir/inventario'
import { INDEX_PATH } from './paths'
import { reglas } from './reglas'

const NOMBRE: [RegExp, string][] = [[/(^|\/)page\.tsx$|portada|inicio|home/i, 'La portada'], [/carrito|cart|bag/i, 'El carrito'], [/finalizar|checkout/i, 'Terminar la compra'], [/admin/i, 'Administración'], [/pedido|order/i, 'Los pedidos'], [/producto|product/i, 'Los productos'], [/catalog/i, 'El catálogo'], [/cuenta|perfil|auth|login|entrar/i, 'Las cuentas'], [/favorit|wishlist/i, 'Los favoritos'], [/buscar|search/i, 'El buscador'], [/header|navbar|menu|encabezado/i, 'El menú de arriba'], [/footer|pie/i, 'El pie de página'], [/form/i, 'Los formularios'], [/compartido|common|ui\b/i, 'Partes que se repiten']]
/** Un nombre que entiende cualquiera para un archivo. */
export const enSimple = (f: string) => NOMBRE.find(([re]) => re.test(f))?.[1] ?? f.split('/').pop()!.replace(/\.\w+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ')

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|from|to|via|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/gi
/** «Revisar»: cómo está hecha y qué conviene ordenar. */
export function revisarApp(dir: string, finder: Parameters<typeof analyze>[1], librerias: Set<string>) {
  sinEnlaces(dir)
  const a = analyze(dir, finder, librerias)
  const colores = codigoDe(dir).filter((f) => /^src\/.*\.(tsx|jsx)$/.test(f.archivo) && !/^src\/(base|puente)\//.test(f.archivo)).map((f) => ({ archivo: f.archivo, nombre: enSimple(f.archivo), colores: f.texto.match(COLOR)?.length ?? 0 })).filter((x) => x.colores > 2).sort((x, y) => y.colores - x.colores)
  const conServidor = existsSync(join(dir, 'servidor'))
  return {
    partes: a.componentes.length,
    colores,
    huecos: a.huecos.map((h) => ({ nombre: h.componente, usadoEn: h.usadoEn.map(enSimple) })),
    problemas: a.componentes.map((c) => ({ ...c, problemas: c.problemas.filter((p) => !/^tema:/.test(p)) })).filter((c) => c.problemas.length && !/^src\/(base|puente)\//.test(c.archivo)).map((c) => ({ nombre: enSimple(c.archivo), archivo: c.archivo, que: c.problemas })).slice(0, 20),
    conServidor,
  }
}

/** «Mapa»: las partes de la app como piezas; las que faltan salen de comparar con las grandes. */
export async function mapaDe(dir: string, pedido?: string) {
  sinEnlaces(dir)
  const fs = codigoDe(dir)
  const rutas = fs.filter((f) => /^servidor\/(?!base\/)/.test(f.archivo)).map((f) => f.texto).join('\n')
  const paginas = fs.filter((f) => /^src\/.*\.(tsx|jsx)$/.test(f.archivo) && !/^src\/puente\//.test(f.archivo)).map((f) => `${f.archivo}\n${f.texto}`).join('\n')
  const tiene = (re: RegExp, en = rutas) => re.test(en)
  /** Solo cuenta si la app tiene una dirección para eso: la palabra suelta engaña («reserva de stock»). */
  const ruta = (x: string) => new RegExp(`['"\`]/[\\w/:-]*(?:${x})`, 'i').test(rutas)
  const conServidor = existsSync(join(dir, 'servidor'))
  const est = readEstado(dir)?.reglas ?? {}
  const grupo = (re: RegExp) => {
    const rs = reglas().filter((r) => re.test(r.grupo) && est[r.n])
    return rs.length ? { cumple: rs.filter((r) => est[r.n]!.estado === 'cumple').length, total: rs.length } : null
  }
  type Pieza = { nombre: string; tipo: 'base' | 'adentro' | 'pagina' | 'prueba' | 'falta'; detalle: string }
  const ps: (Pieza | false)[] = [
    conServidor && { nombre: 'Cuentas', tipo: 'base', detalle: 'Crear cuenta, entrar y recuperar la clave. Es de Puzel, ya probado.' },
    conServidor && { nombre: 'Permisos', tipo: 'base', detalle: 'Cada persona ve solo lo suyo.' },
    conServidor && { nombre: 'Correos', tipo: 'base', detalle: 'Los manda en segundo plano y reintenta si fallan.' },
    conServidor && { nombre: 'Respaldos', tipo: 'base', detalle: 'Una copia diaria de los datos.' },
    tiene(/PAGO_URL|\/cobros/) && { nombre: 'Pagos', tipo: 'base', detalle: 'No cobra dos veces, aunque aprieten comprar varias veces.' },
    tiene(/api\/productos|products/) && { nombre: 'Catálogo', tipo: 'adentro', detalle: 'Los productos, su precio y sus fotos.' },
    tiene(/carrito|cart/) && { nombre: 'Carrito', tipo: 'adentro', detalle: 'Guarda lo elegido aunque la persona salga y vuelva.' },
    tiene(/pedidos|orders/) && { nombre: 'Pedidos', tipo: 'adentro', detalle: 'Desde que se paga hasta que se entrega.' },
    tiene(/stock/) && { nombre: 'Stock', tipo: 'adentro', detalle: 'No vende lo que no queda.' },
    ruta('cupon|coupon') && { nombre: 'Cupones', tipo: 'adentro', detalle: 'Descuentos con fecha y cantidad de usos.' },
    tiene(/envio|shipping|despach/) && { nombre: 'Envíos', tipo: 'adentro', detalle: 'Dirección, costo y despacho.' },
    tiene(/favorit|wishlist/i) && { nombre: 'Favoritos', tipo: 'adentro', detalle: 'Lo que cada persona guarda para después.' },
    ruta('reserva|booking|horas') && { nombre: 'Reservas', tipo: 'adentro', detalle: 'Horas disponibles, sin choques.' },
    ruta('articulo|posts?\\b|noticia|publicacion') && { nombre: 'Artículos', tipo: 'adentro', detalle: 'Escribir, publicar y editar.' },
    ruta('mensaje|conversacion|chat') && { nombre: 'Mensajes', tipo: 'adentro', detalle: 'Conversaciones entre personas.' },
    { nombre: 'Portada', tipo: 'pagina', detalle: 'Lo primero que ve la gente.' },
    tiene(/admin/i, paginas) && { nombre: 'Administrar', tipo: 'pagina', detalle: 'La parte que ves solo tú.' },
    tiene(/buscar|search/i, paginas) && { nombre: 'Buscador', tipo: 'pagina', detalle: 'Encontrar algo escribiendo.' },
    tiene(/dark|oscuro/i, paginas) && { nombre: 'Modo oscuro', tipo: 'pagina', detalle: 'Para usarla de noche.' },
  ]
  const gente = grupo(/^(pagos|datos|velocidad|operacion|tareas)$/)
  if (gente) ps.push({ nombre: 'Mucha gente', tipo: 'prueba', detalle: `${gente.cumple} de ${gente.total} pruebas de pagos, datos y mucha gente a la vez.` })
  const seg = grupo(/^(ataques|secretos|cuentas|permisos|privacidad)$/)
  if (seg) ps.push({ nombre: 'Seguridad', tipo: 'prueba', detalle: `${seg.cumple} de ${seg.total} pruebas de seguridad.` })
  const c = await comparar(dir, pedido).catch(() => null)
  for (const f of c?.faltan ?? []) ps.push({ nombre: f.replace(/\s*\(.*\)$/, ''), tipo: 'falta', detalle: `Lo tienen ${c!.referencia.apps.slice(0, 2).map(([n]) => n).join(' y ')}.` })
  return ps.filter((p): p is Pieza => !!p)
}

export interface PasoFalta { id: string; titulo: string; porque: string; listo: boolean; hacer?: 'abrir' | 'seguir' | 'fotos' | 'textos' | 'copia' | 'correos' | 'pagos' | 'publicar' }
/** «Qué falta» para que la use otra gente. */
export function queFalta(dir: string, o: { hecha: boolean; fase: string; reglas: { cumple: number; total: number } | null; detalles: Falta[]; inv: Inventario | null; copia: string | null; pagina: boolean }): PasoFalta[] {
  sinEnlaces(dir)
  const fs = codigoDe(dir)
  const env = existsSync(join(dir, '.env')) ? readFileSync(join(dir, '.env'), 'utf8') : ''
  const puesta = (k: string) => new RegExp(`^${k}=\\S+`, 'm').test(env)
  const usa = (re: RegExp) => fs.some((f) => /^servidor\/(?!base\/)/.test(f.archivo) && re.test(f.texto))
  const rellenos = existsSync(join(dir, 'public', 'relleno')) ? readdirSync(join(dir, 'public', 'relleno')).length : 0
  const usaRelleno = rellenos > 0 && fs.some((f) => f.texto.includes('/relleno/'))
  const porEscribir = fs.filter((f) => /^src\/(?!base\/|puente\/)/.test(f.archivo)).flatMap((f) => f.texto.match(/\[[\p{Lu}][\p{Lu}\s/—–-]{5,}[^\]\n]{0,60}\]/gu) ?? [])
  const firme = !!o.reglas && o.reglas.cumple === o.reglas.total
  return [
    { id: 'hecha', titulo: 'Está hecha', porque: o.inv ? `Con todo lo de la original: ${o.inv.paginas.length} páginas` : 'Se puede abrir y usar', listo: o.hecha, hacer: o.hecha ? 'abrir' : 'seguir' },
    ...(o.pagina ? [] : [{ id: 'probada', titulo: 'Está probada', porque: o.reglas ? `Pasa ${o.reglas.cumple} de ${o.reglas.total} pruebas` : 'Todavía no la pruebo', listo: firme, hacer: 'seguir' as const }]),
    ...(o.detalles.length ? [{ id: 'detalles', titulo: `Arreglar ${o.detalles.length === 1 ? '1 detalle' : `${o.detalles.length} detalles`} que se ven mal`, porque: `${o.detalles[0]!.donde}: ${o.detalles[0]!.que}`, listo: false, hacer: 'seguir' as const }] : []),
    ...(usaRelleno ? [{ id: 'fotos', titulo: 'Poner tus fotos', porque: 'Ahora hay dibujos en su lugar: las fotos de la original no venían con ella', listo: false, hacer: 'fotos' as const }] : []),
    ...(porEscribir.length ? [{ id: 'textos', titulo: 'Completar textos', porque: `La original dejó espacios para ti: ${[...new Set(porEscribir)].slice(0, 2).join(', ')}`, listo: false, hacer: 'textos' as const }] : []),
    { id: 'copia', titulo: 'Guardar una copia segura', porque: 'Si tu computador se echa a perder, no pierdes nada', listo: !!o.copia, hacer: 'copia' },
    ...(o.pagina ? [] : [{ id: 'correos', titulo: 'Conectar los correos', porque: 'Para que la gente reciba sus confirmaciones', listo: puesta('RESEND_API_KEY'), hacer: 'correos' as const }]),
    ...(usa(/PAGO_URL|\/cobros/) ? [{ id: 'pagos', titulo: 'Conectar los pagos', porque: 'Para cobrar de verdad con Mercado Pago', listo: puesta('MP_ACCESS_TOKEN'), hacer: 'pagos' as const }] : []),
    { id: 'publicar', titulo: 'Ponerla en internet', porque: 'Para que cualquiera pueda entrar', listo: false, hacer: 'publicar' },
  ]
}
/** Cuándo se armó el índice de piezas (para «Mi computador»). */
export const piezasListas = () => existsSync(INDEX_PATH) && statSync(INDEX_PATH).size > 1000
