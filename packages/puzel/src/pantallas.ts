/**
 * Lo que muestran las pantallas de «Mi app» en el Studio, con los mismos análisis de la terminal y dicho en simple.
 * Solo leen la app; ninguna la ejecuta ni la cambia.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { conexionesAgregadas } from './adaptadores'
import { analyze } from './analyze'
import { codigoDe, sinEnlaces } from './comprobar/codigo'
import { cargarConexiones } from './conexiones'
import { comparar } from './comparar'
import { readEstado } from './estado'
import { t } from './idioma'
import type { Falta, Inventario } from './partir/inventario'
import { INDEX_PATH } from './paths'
import { reglas } from './reglas'

const NOMBRE = (): [RegExp, string][] => [[/(^|\/)page\.tsx$|portada|inicio|home/i, t('mapa.pantalla.archivo.portada')], [/carrito|cart|bag/i, t('mapa.pantalla.archivo.carrito')], [/finalizar|checkout/i, t('mapa.pantalla.archivo.comprar')], [/admin/i, t('mapa.pantalla.archivo.administracion')], [/pedido|order/i, t('mapa.pantalla.archivo.pedidos')], [/producto|product/i, t('mapa.pantalla.archivo.productos')], [/catalog/i, t('mapa.pantalla.archivo.catalogo')], [/cuenta|perfil|auth|login|entrar/i, t('mapa.pantalla.archivo.cuentas')], [/favorit|wishlist/i, t('mapa.pantalla.archivo.favoritos')], [/buscar|search/i, t('mapa.pantalla.archivo.buscador')], [/header|navbar|menu|encabezado/i, t('mapa.pantalla.archivo.menu_arriba')], [/footer|pie/i, t('mapa.pantalla.archivo.pie_pagina')], [/form/i, t('mapa.pantalla.archivo.formularios')], [/compartido|common|ui\b/i, t('mapa.pantalla.archivo.partes_repetidas')]]
/** Un nombre que entiende cualquiera para un archivo. */
export const enSimple = (f: string) => NOMBRE().find(([re]) => re.test(f))?.[1] ?? f.split('/').pop()!.replace(/\.\w+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ')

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
    conServidor && { nombre: t('mapa.pantalla.pieza.cuentas.titulo'), tipo: 'base', detalle: t('mapa.pantalla.pieza.cuentas.detalle') },
    conServidor && { nombre: t('mapa.pantalla.pieza.permisos.titulo'), tipo: 'base', detalle: t('mapa.pantalla.pieza.permisos.detalle') },
    conServidor && { nombre: t('mapa.pantalla.pieza.correos.titulo'), tipo: 'base', detalle: t('mapa.pantalla.pieza.correos.detalle') },
    conServidor && { nombre: t('mapa.pantalla.pieza.respaldos.titulo'), tipo: 'base', detalle: t('mapa.pantalla.pieza.respaldos.detalle') },
    tiene(/PAGO_URL|\/cobros/) && { nombre: t('mapa.pantalla.pieza.pagos.titulo'), tipo: 'base', detalle: t('mapa.pantalla.pieza.pagos.detalle') },
    tiene(/api\/productos|products/) && { nombre: t('mapa.pantalla.pieza.catalogo.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.catalogo.detalle') },
    tiene(/carrito|cart/) && { nombre: t('mapa.pantalla.pieza.carrito.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.carrito.detalle') },
    tiene(/pedidos|orders/) && { nombre: t('mapa.pantalla.pieza.pedidos.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.pedidos.detalle') },
    tiene(/stock/) && { nombre: t('mapa.pantalla.pieza.stock.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.stock.detalle') },
    ruta('cupon|coupon') && { nombre: t('mapa.pantalla.pieza.cupones.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.cupones.detalle') },
    tiene(/envio|shipping|despach/) && { nombre: t('mapa.pantalla.pieza.envios.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.envios.detalle') },
    tiene(/favorit|wishlist/i) && { nombre: t('mapa.pantalla.pieza.favoritos.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.favoritos.detalle') },
    ruta('reserva|booking|horas') && { nombre: t('mapa.pantalla.pieza.reservas.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.reservas.detalle') },
    ruta('articulo|posts?\\b|noticia|publicacion') && { nombre: t('mapa.pantalla.pieza.articulos.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.articulos.detalle') },
    ruta('mensaje|conversacion|chat') && { nombre: t('mapa.pantalla.pieza.mensajes.titulo'), tipo: 'adentro', detalle: t('mapa.pantalla.pieza.mensajes.detalle') },
    { nombre: t('mapa.pantalla.pieza.portada.titulo'), tipo: 'pagina', detalle: t('mapa.pantalla.pieza.portada.detalle') },
    tiene(/admin/i, paginas) && { nombre: t('mapa.pantalla.pieza.administrar.titulo'), tipo: 'pagina', detalle: t('mapa.pantalla.pieza.administrar.detalle') },
    tiene(/buscar|search/i, paginas) && { nombre: t('mapa.pantalla.pieza.buscador.titulo'), tipo: 'pagina', detalle: t('mapa.pantalla.pieza.buscador.detalle') },
    tiene(/dark|oscuro/i, paginas) && { nombre: t('mapa.pantalla.pieza.modo_oscuro.titulo'), tipo: 'pagina', detalle: t('mapa.pantalla.pieza.modo_oscuro.detalle') },
  ]
  const gente = grupo(/^(pagos|datos|velocidad|operacion|tareas)$/)
  if (gente) ps.push({ nombre: t('mapa.pantalla.pieza.mucha_gente.titulo'), tipo: 'prueba', detalle: t('mapa.pantalla.pieza.mucha_gente.detalle', { cumple: gente.cumple, total: gente.total }) })
  const seg = grupo(/^(ataques|secretos|cuentas|permisos|privacidad)$/)
  if (seg) ps.push({ nombre: t('mapa.pantalla.pieza.seguridad.titulo'), tipo: 'prueba', detalle: t('mapa.pantalla.pieza.seguridad.detalle', { cumple: seg.cumple, total: seg.total }) })
  const c = await comparar(dir, pedido).catch(() => null)
  for (const f of c?.faltan ?? []) ps.push({ nombre: f.replace(/\s*\(.*\)$/, ''), tipo: 'falta', detalle: t('mapa.pantalla.pieza.lo_tienen', { apps: c!.referencia.apps.slice(0, 2).map(([n]) => n).join(' y ') }) })
  return ps.filter((p): p is Pieza => !!p)
}

export interface PasoFalta { id: string; titulo: string; porque: string; listo: boolean; hacer?: 'abrir' | 'seguir' | 'fotos' | 'textos' | 'copia' | 'correos' | 'pagos' | 'conexion' | 'publicar'; conexion?: string }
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
    { id: 'hecha', titulo: t('mapa.falta.hecha.titulo'), porque: o.inv ? t('mapa.falta.hecha.porque_inv', { n: o.inv.paginas.length }) : t('mapa.falta.hecha.porque_simple'), listo: o.hecha, hacer: o.hecha ? 'abrir' : 'seguir' },
    ...(o.pagina ? [] : [{ id: 'probada', titulo: t('mapa.falta.probada.titulo'), porque: o.reglas ? t('mapa.falta.probada.porque_reglas', { cumple: o.reglas.cumple, total: o.reglas.total }) : t('mapa.falta.probada.porque_simple'), listo: firme, hacer: 'seguir' as const }]),
    ...(o.detalles.length ? [{ id: 'detalles', titulo: t(o.detalles.length === 1 ? 'mapa.falta.detalles.titulo_uno' : 'mapa.falta.detalles.titulo_varios', { n: o.detalles.length }), porque: t('mapa.falta.detalles.porque', { donde: o.detalles[0]!.donde, que: o.detalles[0]!.que }), listo: false, hacer: 'seguir' as const }] : []),
    ...(usaRelleno ? [{ id: 'fotos', titulo: t('mapa.falta.fotos.titulo'), porque: t('mapa.falta.fotos.porque'), listo: false, hacer: 'fotos' as const }] : []),
    ...(porEscribir.length ? [{ id: 'textos', titulo: t('mapa.falta.textos.titulo'), porque: t('mapa.falta.textos.porque', { lista: [...new Set(porEscribir)].slice(0, 2).join(', ') }), listo: false, hacer: 'textos' as const }] : []),
    { id: 'copia', titulo: t('mapa.falta.copia.titulo'), porque: t('mapa.falta.copia.porque'), listo: !!o.copia, hacer: 'copia' },
    ...(o.pagina ? [] : [{ id: 'correos', titulo: t('mapa.falta.correos.titulo'), porque: t('mapa.falta.correos.porque'), listo: puesta('RESEND_API_KEY'), hacer: 'correos' as const }]),
    ...(usa(/PAGO_URL|\/cobros/) ? [{ id: 'pagos', titulo: t('mapa.falta.pagos.titulo'), porque: t('mapa.falta.pagos.porque'), listo: puesta('MP_ACCESS_TOKEN'), hacer: 'pagos' as const }] : []),
    // lo que se agregó desde la Tienda de conexiones y todavía no tiene sus claves en .env
    ...conexionesAgregadas(dir).map((c) => ({ id: `conexion-${c.id}`, titulo: t('tienda.falta.titulo', { nombre: nombreConexion(c.id) }), porque: c.faltan.length ? t('tienda.falta.porque', { claves: c.faltan.join(', ') }) : t('tienda.falta.lista'), listo: !c.faltan.length, hacer: 'conexion' as const, conexion: c.id })),
    { id: 'publicar', titulo: t('mapa.falta.publicar.titulo'), porque: t('mapa.falta.publicar.porque'), listo: false, hacer: 'publicar' },
  ]
}
let nombres: Map<string, string> | null = null
const nombreConexion = (id: string) => {
  try {
    nombres ??= new Map(cargarConexiones().conexiones.map((c) => [c.id, c.nombre]))
  } catch {
    nombres = new Map()
  }
  return nombres.get(id) ?? id
}
/** Cuándo se armó el índice de piezas (para «Mi computador»). */
export const piezasListas = () => existsSync(INDEX_PATH) && statSync(INDEX_PATH).size > 1000
