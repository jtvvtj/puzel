/**
 * La Tienda de conexiones en el taller:
 *   GET  /conexiones            el catálogo activo (sin las retiradas), con lo que se traduce en el idioma pedido y si
 *                               tiene adaptador («Agregar a tu app») y qué claves pide.
 *   POST /conexiones/agregar    { app, id } copia el adaptador a la app y anota las claves en su ejemplo de .env.
 */
import { existsSync, readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { adaptadores, agregarAdaptador, formaDe } from './adaptadores'
import { cargarConexiones, CATEGORIAS, type Catalogo } from './conexiones'
import { t } from './idioma'
import { PUZEL_ROOT } from './paths'

/** Texto traducido si existe la clave; si no, el original del catálogo (en español). */
const o = (clave: string, original: string) => {
  const x = t(clave)
  return x === clave ? original : x
}
const llave = (id: string) => id.replace(/-/g, '_')

/** Los íconos públicos de cada sitio (data/conexiones/iconos, los baja packages/puzel/scripts/iconos-conexiones.ts).
 *  La pantalla los trae con su propio armado; aquí solo se dice cuál le toca a cada una y si necesita fondo. */
export const ICONOS_DIR = join(PUZEL_ROOT, 'data', 'conexiones', 'iconos')
type Tono = 'oscuro' | 'claro' | null
export function iconosDeConexiones(dir = ICONOS_DIR): Map<string, { archivo: string; tono: Tono }> {
  const m = new Map<string, { archivo: string; tono: Tono }>()
  try {
    const f = JSON.parse(readFileSync(join(dir, 'fuentes.json'), 'utf8')) as { iconos?: Record<string, { tono?: Tono }> }
    for (const [id, x] of Object.entries(f.iconos ?? {})) if (/^[a-z0-9-]+$/.test(id) && existsSync(join(dir, `${id}.png`))) m.set(id, { archivo: `${id}.png`, tono: x.tono ?? null })
  } catch { /* sin íconos: la pantalla dibuja las iniciales */ }
  return m
}

let cache: Catalogo | null = null
let iconos: ReturnType<typeof iconosDeConexiones> | null = null
export function catalogoParaPantalla(c: Catalogo = (cache ??= cargarConexiones())) {
  const ads = new Map(adaptadores().map((a) => [a.id, a]))
  const ics = (iconos ??= iconosDeConexiones())
  const activas = c.conexiones.filter((x) => x.estado === 'activo')
  const paises = [...new Set(activas.flatMap((x) => x.paises))].sort((a, b) => (a === 'global' ? -1 : b === 'global' ? 1 : a.localeCompare(b)))
  return {
    revisado: c.revisado,
    aviso: o('conexiones.catalogo.aviso', c.aviso),
    categorias: CATEGORIAS.filter((k) => activas.some((x) => x.categoria === k)),
    paises,
    conexiones: activas.map((x) => {
      const a = ads.get(x.id)
      return {
        id: x.id,
        nombre: x.nombre,
        categoria: x.categoria,
        paises: x.paises,
        que_hace: o(`conexiones.cat.${llave(x.id)}.que_hace`, x.que_hace),
        acceso: x.acceso,
        gratis: x.pruebas.gratis,
        como_probar: o(`conexiones.cat.${llave(x.id)}.como_probar`, x.pruebas.como),
        requisitos: o(`conexiones.cat.${llave(x.id)}.requisitos`, x.requisitos),
        condiciones: o(`conexiones.cat.${llave(x.id)}.condiciones`, x.condiciones),
        docs: x.docs,
        mcp: x.mcp ?? null,
        verificado: x.verificado,
        logo: x.logo.estado,
        // el ícono público de su sitio (nombre de archivo en data/conexiones/iconos) y si pide fondo; null = iniciales
        icono: ics.get(x.id)?.archivo ?? null,
        icono_tono: ics.get(x.id)?.tono ?? null,
        // solo las que se muestran (activas); el validador ya revisó que existan
        alternativas: (x.alternativas ?? []).filter((id) => activas.some((y) => y.id === id)),
        adaptador: a ? { claves: a.claves.map((k) => ({ nombre: k.nombre, obligatoria: k.obligatoria, secreta: k.secreta, explica: t(k.explica), forma: formaDe(a, k.nombre) })), formas: a.grupos?.length ?? 0, uso: t(a.uso) } : null,
      }
    }),
  }
}

export async function rutasConexiones(
  carpetaDe: (app: string) => string,
  req: IncomingMessage,
  res: ServerResponse,
  ruta: string,
  cuerpo: (r: IncomingMessage) => Promise<Record<string, unknown>>,
): Promise<boolean> {
  const json = (s: number, x: unknown) => res.writeHead(s, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(JSON.stringify(x))
  if (req.method === 'GET' && ruta === '/conexiones') return json(200, catalogoParaPantalla()), true
  if (req.method === 'POST' && ruta === '/conexiones/agregar') {
    const b = await cuerpo(req)
    const id = typeof b.id === 'string' ? b.id : ''
    const app = typeof b.app === 'string' ? b.app : ''
    const c = (cache ??= cargarConexiones()).conexiones.find((x) => x.id === id && x.estado === 'activo')
    if (!c || !app) return json(400, { error: t('tienda.agregar.sin_adaptador') }), true
    try {
      return json(200, agregarAdaptador(carpetaDe(app), id, c.nombre)), true
    } catch (e) {
      return json(400, { error: e instanceof Error ? e.message : String(e) }), true
    }
  }
  return false
}
