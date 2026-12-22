/**
 * Google Maps Platform: convertir una dirección en coordenadas (Geocoding API) y calcular distancia y tiempo de viaje
 * entre dos puntos (Routes API). Sirve para cobrar despacho por distancia o estimar cuánto tarda un envío. Lo agregó
 * Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la clave nunca debe llegar al navegador.
 * Documentación: https://developers.google.com/maps/documentation/geocoding/requests-geocoding y
 * https://developers.google.com/maps/documentation/routes/compute_route_directions
 *
 *   import { geocodificar, calcularRuta } from './conexiones/google-maps.ts'
 *   const [lugar] = await geocodificar('Av. Providencia 1234, Santiago')   // { direccion, lat, lng, lugarId }
 *   const r = await calcularRuta('Plaza de Armas, Santiago', { lat: -33.45, lng: -70.66 })   // { metros, segundos }
 *
 * Claves en .env: GOOGLE_MAPS_CLAVE (obligatoria) y GOOGLE_MAPS_REGION (opcional, dos letras como «cl»: prefiere
 * resultados de ese país).
 * Cuídala (https://developers.google.com/maps/api-security-best-practices): en Google Cloud > Credenciales, restringe
 * la clave a «Geocoding API» y «Routes API» y, si tu servidor tiene IP fija, a esa IP. Una alerta de presupuesto avisa
 * pero NO corta: para poner tope, baja la cuota diaria de cada API.
 * Costos (revisado 2026-12-21, https://developers.google.com/maps/billing-and-pricing/pricing): cada producto trae
 * llamadas gratis al mes. Geocoding y «Compute Routes Essentials»: 10.000 gratis al mes cada uno; después 5 dólares por
 * cada 1.000. Calcular con tráfico (`conTrafico`) pasa a «Compute Routes Pro»: 5.000 gratis y 10 dólares por 1.000.
 * Hay que activar la facturación en Google Cloud para usarlo en tu app.
 */

type Env = Record<string, string | undefined>

/** Para probar con un servidor de mentira se acepta GOOGLE_MAPS_URL, pero solo en este computador. */
export function direcciones(env: Env = process.env) {
  const u = env.GOOGLE_MAPS_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return { geocodificar: u, rutas: u }
  return { geocodificar: 'https://maps.googleapis.com', rutas: 'https://routes.googleapis.com' }
}

function clave(env: Env) {
  const c = env.GOOGLE_MAPS_CLAVE?.trim()
  if (!c) throw new Error('Google Maps: falta GOOGLE_MAPS_CLAVE en .env (se crea en console.cloud.google.com > APIs y servicios > Credenciales > Crear credenciales > Clave de API).')
  if (!/^[\w-]{20,100}$/.test(c)) throw new Error('Google Maps: GOOGLE_MAPS_CLAVE no se ve bien (son letras, números y guiones, sin espacios).')
  return c
}
function region(env: Env, o?: string) {
  const r = (o ?? env.GOOGLE_MAPS_REGION ?? '').trim().toLowerCase()
  if (r && !/^[a-z]{2}$/.test(r)) throw new Error('Google Maps: la región va con dos letras, como «cl» o «mx».')
  return r
}
function idioma(i: string | undefined) {
  const v = (i ?? 'es').trim()
  if (!/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(v)) throw new Error('Google Maps: el idioma va como «es» o «es-419».')
  return v
}

const LIMITE = 'Google Maps: llegaste al límite de pedidos (por minuto o la cuota diaria que pusiste). Espera un momento o sube la cuota en Google Cloud.'

export interface Lugar { direccion: string; lat: number; lng: number; lugarId?: string }

/** Convierte una dirección en coordenadas. Devuelve [] si Google no encontró nada. */
export async function geocodificar(direccion: string, o: { region?: string; idioma?: string } = {}, env: Env = process.env): Promise<Lugar[]> {
  const d = String(direccion ?? '').trim()
  if (!d || d.length > 500 || /[\r\n]/.test(d)) throw new Error('Google Maps: escribe una dirección (hasta 500 letras), por ejemplo «Av. Providencia 1234, Santiago».')
  const q = new URLSearchParams({ address: d, language: idioma(o.idioma), key: clave(env) })
  const reg = region(env, o.region)
  if (reg) q.set('region', reg)
  const r = await fetch(`${direcciones(env).geocodificar}/maps/api/geocode/json?${q}`, { signal: AbortSignal.timeout(15_000) })
  const j = (await r.json().catch(() => null)) as { status?: string; error_message?: string; results?: { formatted_address?: string; place_id?: string; geometry?: { location?: { lat?: number; lng?: number } } }[] } | null
  // la clave va en la dirección (así lo pide la Geocoding API): nunca se muestra la dirección ni error_message completos
  const st = j?.status
  if (st === 'ZERO_RESULTS') return []
  if (st === 'OVER_QUERY_LIMIT' || r.status === 429) throw new Error(LIMITE)
  if (st === 'REQUEST_DENIED' || st === 'OVER_DAILY_LIMIT') throw new Error('Google Maps no aceptó la clave para Geocoding: revisa GOOGLE_MAPS_CLAVE, que «Geocoding API» esté activada y permitida en la clave, y que el proyecto tenga facturación.')
  if (st === 'INVALID_REQUEST') throw new Error('Google Maps: la dirección no se pudo leer. Escríbela más completa.')
  if (st !== 'OK' || !Array.isArray(j?.results)) throw new Error(`Google Maps respondió con un problema (${st ?? r.status}): ${st ? 'vuelve a intentar en un rato' : 'respuesta inesperada'}`)
  return j.results
    .filter((x) => typeof x.geometry?.location?.lat === 'number' && typeof x.geometry?.location?.lng === 'number')
    .map((x) => ({ direccion: x.formatted_address ?? '', lat: x.geometry!.location!.lat!, lng: x.geometry!.location!.lng!, ...(x.place_id ? { lugarId: x.place_id } : {}) }))
}

export type Punto = string | { lat: number; lng: number }
function punto(p: Punto, nombre: string) {
  if (typeof p === 'string') {
    const d = p.trim()
    if (!d || d.length > 500 || /[\r\n]/.test(d)) throw new Error(`Google Maps: el ${nombre} está vacío o es muy largo (hasta 500 letras).`)
    return { address: d }
  }
  const { lat, lng } = p ?? ({} as { lat: number; lng: number })
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Error(`Google Maps: el ${nombre} va como dirección o como { lat, lng } con números válidos.`)
  return { location: { latLng: { latitude: lat, longitude: lng } } }
}

const MODOS = { auto: 'DRIVE', bicicleta: 'BICYCLE', a_pie: 'WALK' } as const

export interface OpcionesRuta {
  /** auto (por defecto), bicicleta o a_pie. */
  modo?: keyof typeof MODOS
  /** Considera el tráfico de ahora (solo en auto). Cuesta más: pasa a «Compute Routes Pro». */
  conTrafico?: boolean
  idioma?: string
  region?: string
}

/** Distancia (metros) y tiempo de viaje (segundos) por calle entre dos puntos. */
export async function calcularRuta(origen: Punto, destino: Punto, o: OpcionesRuta = {}, env: Env = process.env): Promise<{ metros: number; segundos: number }> {
  const modo = o.modo ?? 'auto'
  if (!(modo in MODOS)) throw new Error("Google Maps: el modo va como 'auto', 'bicicleta' o 'a_pie'.")
  if (o.conTrafico && modo !== 'auto') throw new Error('Google Maps: el tráfico solo se calcula en auto.')
  const cuerpo: Record<string, unknown> = { origin: punto(origen, 'origen'), destination: punto(destino, 'destino'), travelMode: MODOS[modo], languageCode: idioma(o.idioma), units: 'METRIC' }
  if (o.conTrafico) cuerpo.routingPreference = 'TRAFFIC_AWARE'
  const reg = region(env, o.region)
  if (reg) cuerpo.regionCode = reg
  const k = clave(env)
  const r = await fetch(`${direcciones(env).rutas}/directions/v2:computeRoutes`, {
    method: 'POST',
    // sin lista de campos la Routes API responde error; pedir solo estos dos también mantiene el precio bajo
    headers: { 'content-type': 'application/json', 'x-goog-api-key': k, 'x-goog-fieldmask': 'routes.distanceMeters,routes.duration' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { routes?: { distanceMeters?: number; duration?: string }[]; error?: { code?: number; message?: string; status?: string } } | null
  const estado = typeof j?.error?.code === 'number' ? j.error.code : r.status
  const msg = j?.error?.message ?? ''
  if (estado === 429) throw new Error(LIMITE)
  if (estado === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) throw new Error('Google Maps: la Routes API no está activada en tu proyecto. Actívala en Google Cloud, en «APIs y servicios» > «Biblioteca».')
  if (estado === 401 || estado === 403) throw new Error('Google Maps no aceptó la clave para Routes: revisa GOOGLE_MAPS_CLAVE, que «Routes API» esté permitida en la clave (y la IP de tu servidor, si la restringiste) y que el proyecto tenga facturación.')
  if (estado === 400) throw new Error(`Google Maps: el pedido de ruta está mal (¿direcciones que existen?): ${msg.slice(0, 200) || 'sin detalle'}`)
  if (!r.ok || !j || j.error) throw new Error(`Google Maps respondió con un problema (${estado}): ${msg.slice(0, 200) || 'respuesta inesperada'}`)
  const ruta = j.routes?.[0]
  if (!ruta) throw new Error('Google Maps: no hay camino entre esos dos puntos con ese modo de viaje.')
  const segundos = Number(/^(\d+(?:\.\d+)?)s$/.exec(ruta.duration ?? '')?.[1] ?? Number.NaN)
  if (!Number.isFinite(segundos)) throw new Error('Google Maps: la respuesta vino sin tiempo de viaje.')
  return { metros: ruta.distanceMeters ?? 0, segundos: Math.round(segundos) }
}
