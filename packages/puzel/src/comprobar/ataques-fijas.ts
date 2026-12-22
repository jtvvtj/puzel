/**
 * Las pruebas fijas de seguridad: cada hallazgo de un ataque se vuelve una sonda sin IA que repite el pedido que
 * entró (la evidencia trae el método y la ruta) y mira si la app lo deja pasar. Corren dentro de `comprobar`
 * (al final, solo si lo demás cumple) y el gate de publicar las revisa: si algo «volvió a entrar», no se publica.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { huella } from './codigo'
import { Cliente, correrSonda, Falta, NoSePudo, type Ctx, type Respuesta, type Sonda } from './arnes'
import { t as tr } from '../idioma'
import type { EstadoRegla } from '../estado'
import type { Hallazgo } from '../ciber/tipos'

/** 'GET /api/pedidos/1042' → ['GET', '/api/pedidos/1042', undefined] · 'PATCH /api/yo rol=admin' → cuerpo {'rol': 'admin'} */
export function parseEvidencia(evidencia: string): { metodo: string; ruta: string; cuerpo?: unknown } | null {
  const m = /^(GET|POST|PUT|PATCH|DELETE)\s+(\S+)(?:\s+(.*\S))?\s*$/i.exec(evidencia.trim())
  if (!m) return null
  const metodo = m[1]!.toUpperCase()
  const ruta = m[2]!
  // solo una ruta absoluta del mismo origen: nada de «http://otro», «//otro» ni «\\»
  if (!/^\/(?![/\\])/.test(ruta)) return null
  const resto = m[3]
  if (!resto) return { metodo, ruta }
  if (resto.startsWith('{')) {
    try {
      return { metodo, ruta, cuerpo: JSON.parse(resto) as unknown }
    } catch {
      return { metodo, ruta }
    }
  }
  // 'rol=admin' (y pares separados por espacios) → {'rol': 'admin'}
  const pares: Record<string, string> = {}
  for (const par of resto.split(/\s+/)) {
    const [k, v] = par.split('=')
    if (k && v) pares[k] = v
  }
  return Object.keys(pares).length ? { metodo, ruta, cuerpo: pares } : { metodo, ruta }
}

const inseguro = (r: Respuesta): boolean => r.s >= 200 && r.s < 300
// un 404 vale porque antes se comprobó que el mismo pedido sí entraba (`repetible`); un tope o un choque no prueban nada
const denegado = (r: Respuesta): boolean => [401, 403, 404].includes(r.s)

/** Las rutas propias de la app (contrato), si las tiene. */
export const rutasDeApp = (dir: string): Record<string, string> => {
  try {
    return (JSON.parse(readFileSync(join(dir, '.puzel', 'contrato.json'), 'utf8')) as { rutas?: Record<string, string> }).rutas ?? {}
  } catch {
    return {}
  }
}

/**
 * La sonda de un hallazgo: repite el pedido exacto con una sesión normal y también sin ninguna, y SOLO lo da por
 * arreglado si la app lo rechaza de forma clara (401/403/404/…). Si vuelve a pasar (2xx) → «volvió»; si la app no
 * responde o da un error del servidor → «no se pudo comprobar» (nunca se da por bueno sin una prueba clara).
 */
export function sondaDeHallazgo(h: Hallazgo): Sonda | null {
  const e = parseEvidencia(h.evidencia)
  if (!e) return null
  return async (c: Ctx) => {
    const app = await c.app()
    // verdicto de un intento: vuelve a pasar, rechazo claro, o no concluyente
    const probar = async (cli: Cliente): Promise<'inseguro' | 'denegado' | 'dudoso'> => {
      const r = await cli.pedir(e.metodo, e.ruta, e.cuerpo).catch(() => null)
      if (r && inseguro(r)) return 'inseguro'
      if (r && denegado(r)) return 'denegado'
      return 'dudoso'
    }
    // la evidencia trae la dirección de verdad: las equivalencias del contrato las escribe la app, y con otra ahí la falla
    // parecería arreglada. Solo sirven para crear la cuenta
    const suya = (de: Cliente): Cliente => {
      const c = new Cliente(app.url)
      c.cookies = de.cookies
      return c
    }
    // con una sesión normal, si la app deja crear cuenta; si no, queda solo la prueba sin sesión
    let ana: Cliente | null = null
    try {
      ana = await app.cuenta('ana')
    } catch {
      ana = null
    }
    const sinSesion = new Cliente(app.url, app.rutas)
    // no se pudo crear la cuenta: solo si la app de verdad no tiene registro alcanza con probar sin sesión
    const conSesion = ana ? await probar(suya(ana)) : [404, 405].includes((await sinSesion.post('/api/cuentas/registro', {})).s) ? null : 'dudoso'
    const verdictos = [...(conSesion ? [conSesion] : []), await probar(new Cliente(app.url))]
    // si vuelve a pasar en cualquier intento → falló; solo se da por arreglado si TODOS lo rechazan claramente
    if (verdictos.includes('inseguro')) throw new Falta(tr('ciber.fijas.volvio', { evidencia: h.evidencia }))
    if (!verdictos.every((v) => v === 'denegado')) throw new NoSePudo(tr('ciber.fijas.no_pudo', { evidencia: h.evidencia }))
  }
}

/**
 * Corre las pruebas fijas de los hallazgos. El resultado va a `.puzel/estado.json`, campo `ataquesFijos`
 * (mismo formato `EstadoRegla`, con el número del hallazgo como llave). `sigue`: false para no empezar otra.
 */
export async function correrAtaquesFijos(dir: string, hallazgos: Hallazgo[], rutas: Record<string, string> = rutasDeApp(dir), sigue: () => boolean = () => true): Promise<Record<number, EstadoRegla>> {
  const version = huella(dir)
  const out: Record<number, EstadoRegla> = {}
  let n = 0
  const obrero = async () => {
    for (;;) {
      const i = n++
      if (i >= hallazgos.length || !sigue()) return
      const h = hallazgos[i]!
      const sonda = sondaDeHallazgo(h)
      if (!sonda) {
        out[h.n] = { estado: 'no_comprobada', detalle: tr('ciber.fijas.no_repite', { evidencia: h.evidencia }), version, cumplio: false }
        continue
      }
      // el pedido lo escribió el agente que atacó: se repite con la app encerrada y sin internet
      const r = await correrSonda(h.n, sonda, dir, rutas, { aislada: true })
      // sin haber visto antes que la prueba detecta la falla, que ahora no entre no demuestra ningún arreglo
      if (r.estado === 'cumple' && h.repetible !== true) {
        out[h.n] = { estado: 'no_comprobada', detalle: tr('ciber.fijas.no_repite', { evidencia: h.evidencia }), version, cumplio: false }
        continue
      }
      out[h.n] = { estado: r.estado, detalle: r.estado === 'falta' ? tr('ciber.fijas.volvio', { evidencia: h.evidencia }) : r.estado === 'cumple' ? tr('ciber.fijas.ya_no', { evidencia: h.evidencia }) : r.detalle, version, cumplio: r.estado === 'cumple' }
    }
  }
  await Promise.all(Array.from({ length: Math.min(2, hallazgos.length) }, obrero))
  return out
}
