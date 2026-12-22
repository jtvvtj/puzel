/**
 * Lo que muestran las pantallas de «Mi app» en el Studio, con los mismos análisis de la terminal y dicho en simple.
 * Solo leen la app; ninguna la ejecuta ni la cambia.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { conexionesAgregadas } from './adaptadores'
import { analyze } from './analyze'
import { codigoDe, sinEnlaces } from './comprobar/codigo'
import { completarPiezas, nombreRecurso, recursosDe, type PiezaMapa, type Semilla } from './mapa-piezas'
import { cargarConexiones } from './conexiones'
import { comparar } from './comparar'
import { readEstado } from './estado'
import { t } from './idioma'
import type { Falta, Inventario } from './partir/inventario'
import { INDEX_PATH } from './paths'
import { reglas } from './reglas'
import { textoIdea } from './textos-reglas'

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

/** «Mapa»: las partes de la app como piezas; las que faltan salen de comparar con las grandes. Cada pieza lleva sus
 *  archivos, el servicio de afuera que usa, con qué otras se conecta y de dónde salió (mapa-piezas.ts). */
export async function mapaDe(dir: string, pedido?: string): Promise<PiezaMapa[]> {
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
  const pz = (id: string, tipo: Semilla['tipo'], icono: string, extra: Partial<Semilla> & { clave?: string; v?: Record<string, string | number> } = {}): Semilla => {
    const { clave = id, v, ...resto } = extra
    return { id, tipo, icono, nombre: t(`mapa.pantalla.pieza.${clave}.titulo`), detalle: t(`mapa.pantalla.pieza.${clave}.detalle`, v), ...resto }
  }
  // lo que atiende el servidor de la app (no la base): el mismo texto que decide si la pieza está
  const sv = (re: RegExp, api: RegExp): Partial<Semilla> => ({ busca: re, en: 'servidor', api })
  const ADENTRO: [string, boolean, RegExp, RegExp, string][] = [
    ['catalogo', tiene(/api\/productos|products/), /api\/productos|products/, /\/api\/(productos|products)/, 'catalogo'],
    ['carrito', tiene(/carrito|cart/), /carrito|cart/, /\/api\/(carrito|cart)/, 'carrito'],
    ['pedidos', tiene(/pedidos|orders/), /pedidos|orders/, /\/api\/(pedidos|orders)/, 'pedidos'],
    ['stock', tiene(/stock/), /stock/, /\/api\/stock/, 'stock'],
    ['cupones', ruta('cupon|coupon'), /cupon|coupon/i, /\/api\/(cupon|coupon)/i, 'cupones'],
    ['envios', tiene(/envio|shipping|despach/), /envio|shipping|despach/, /\/api\/(envio|shipping|despach)/, 'envios'],
    ['favoritos', tiene(/favorit|wishlist/i), /favorit|wishlist/i, /\/api\/(favorit|wishlist)/i, 'favoritos'],
    ['reservas', ruta('reserva|booking|horas'), /reserva|booking|horas/i, /\/api\/(reserva|booking|horas)/i, 'reservas'],
    ['articulos', ruta('articulo|posts?\\b|noticia|publicacion'), /articulo|posts?\b|noticia|publicacion/i, /\/api\/(articulo|posts?\b|noticia|publicacion)/i, 'articulos'],
    ['mensajes', ruta('mensaje|conversacion|chat'), /mensaje|conversacion|chat/i, /\/api\/(mensaje|conversacion|chat)/i, 'mensajes'],
  ]
  const ps: (Semilla | false)[] = [
    conServidor && pz('cuentas', 'base', 'cuentas', { origen: { tipo: 'base' }, fijos: ['servidor/base/cuentas.ts', 'src/base/cuentas.tsx', 'src/base/paginas-cuentas.tsx'], api: /\/api\/cuentas/ }),
    conServidor && pz('permisos', 'base', 'permisos', { origen: { tipo: 'base' }, fijos: ['servidor/base/seguridad.ts'], uso: /exigir(Admin|Persona)\(/ }),
    conServidor && pz('correos', 'base', 'correos', { origen: { tipo: 'base' }, fijos: ['servidor/base/correo.ts'] }),
    conServidor && pz('respaldos', 'base', 'respaldos', { origen: { tipo: 'base' }, fijos: ['servidor/base/respaldo.ts'] }),
    tiene(/PAGO_URL|\/cobros/) && pz('pagos', 'base', 'pagos', { origen: { tipo: 'base' }, fijos: ['servidor/base/mercadopago.ts', 'src/base/pago.tsx'], busca: /PAGO_URL|\/cobros/, en: 'servidor' }),
    ...ADENTRO.map(([id, esta, re, api, icono]) => esta && pz(id, 'adentro', icono, sv(re, api))),
    // lo propio de la app que no calza con ninguna pieza conocida: cada /api/<recurso> del servidor
    ...recursosDe(fs, ADENTRO.map(([, , , api]) => api)).map((r): Semilla => ({ id: `recurso:${r}`, tipo: 'adentro', icono: 'recurso', nombre: nombreRecurso(r), detalle: t('mapa.pantalla.pieza.recurso.detalle', { ruta: `/api/${r}` }), busca: new RegExp(`['"\`]/api/${r}\\b`), en: 'servidor', api: new RegExp(`/api/${r}\\b`) })),
    // las conexiones agregadas desde la Tienda
    ...conexionesAgregadas(dir).map((c): Semilla => ({ id: `conexion:${c.id}`, tipo: 'base', icono: 'conexion', nombre: nombreConexion(c.id), detalle: c.faltan.length ? t('tienda.falta.porque', { claves: c.faltan.join(', ') }) : t('tienda.falta.lista'), origen: { tipo: 'tienda' }, proveedores: [{ id: c.id, nombre: nombreConexion(c.id), conexion: c.id, listo: !c.faltan.length }] })),
    pz('portada', 'pagina', 'portada', { fijos: ['src/page.tsx', 'src/app/page.tsx', 'app/page.tsx', 'src/App.tsx', 'src/pages/index.tsx'] }),
    tiene(/admin/i, paginas) && pz('administrar', 'pagina', 'administrar', { busca: /admin/i, en: 'src' }),
    tiene(/buscar|search/i, paginas) && pz('buscador', 'pagina', 'buscador', { busca: /buscar|search/i, en: 'src' }),
    tiene(/dark|oscuro/i, paginas) && pz('modo_oscuro', 'pagina', 'modo_oscuro', { busca: /dark|oscuro/i, en: 'src' }),
  ]
  const gente = grupo(/^(pagos|datos|velocidad|operacion|tareas)$/)
  if (gente) ps.push(pz('mucha_gente', 'prueba', 'mucha_gente', { v: gente, origen: { tipo: 'pruebas', ...gente } }))
  const seg = grupo(/^(ataques|secretos|cuentas|permisos|privacidad)$/)
  if (seg) ps.push(pz('seguridad', 'prueba', 'seguridad', { v: seg, origen: { tipo: 'pruebas', ...seg } }))
  const c = await comparar(dir, pedido).catch(() => null)
  const apps = c?.referencia.apps.slice(0, 2).map(([n]) => n) ?? []
  for (const f of c?.faltan ?? []) {
    const nombre = f.replace(/\s*\(.*\)$/, '')
    ps.push({ id: `idea:${nombre.toLowerCase()}`, nombre: textoIdea(f).replace(/\s*[(（].*[)）]$/, ''), original: nombre, tipo: 'falta', icono: 'idea', detalle: t('mapa.pantalla.pieza.lo_tienen', { apps: apps.join(t('servicios-gasto.gasto.join_y')) }), origen: { tipo: 'idea', apps } })
  }
  return completarPiezas(dir, fs, ps.filter((p): p is Semilla => !!p))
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
