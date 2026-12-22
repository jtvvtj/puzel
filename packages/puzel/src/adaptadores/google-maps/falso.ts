/**
 * Google Maps de mentira sobre el arnés: la Geocoding API (GET /maps/api/geocode/json, respuesta con status y results
 * como en la documentación) y la Routes API (POST /directions/v2:computeRoutes, exige X-Goog-Api-Key y
 * X-Goog-FieldMask, responde { routes: [{ distanceMeters, duration: '165s' }] } y errores con el formato de Google).
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'AIzaFalsaParaPruebas_0123456789abcdef'

const LUGARES: Record<string, { formatted_address: string; place_id: string; lat: number; lng: number }> = {
  'av. providencia 1234, santiago': { formatted_address: 'Av. Providencia 1234, 7500000 Providencia, Región Metropolitana, Chile', place_id: 'ChIJ-falso-providencia', lat: -33.4263, lng: -70.6175 },
  'plaza de armas, santiago': { formatted_address: 'Plaza de Armas, Santiago, Región Metropolitana, Chile', place_id: 'ChIJ-falso-plaza', lat: -33.4378, lng: -70.6504 },
}

export function montarFalso(s: Servicios) {
  const estado = { limite: false, apiApagada: false, sinCamino: false }
  s.extra['GET /maps/api/geocode/json'] = (_c: unknown, ruta: string) => {
    const q = new URLSearchParams(ruta.split('?')[1] ?? '')
    if (q.get('key') !== CLAVE_FALSA) return { error_message: 'The provided API key is invalid.', results: [], status: 'REQUEST_DENIED' }
    if (estado.limite) return { error_message: 'You have exceeded your rate-limit for this API.', results: [], status: 'OVER_QUERY_LIMIT' }
    const a = (q.get('address') ?? '').toLowerCase()
    if (!a) return { results: [], status: 'INVALID_REQUEST' }
    const l = LUGARES[a]
    if (!l) return { results: [], status: 'ZERO_RESULTS' }
    return { results: [{ address_components: [], formatted_address: l.formatted_address, geometry: { location: { lat: l.lat, lng: l.lng }, location_type: 'ROOFTOP' }, place_id: l.place_id, types: ['street_address'] }], status: 'OK' }
  }
  s.extra['POST /directions/v2:computeRoutes'] = (c: { origin?: unknown; destination?: unknown; travelMode?: string; routingPreference?: string }) => {
    const h = s.llamadas.at(-1)?.h ?? {}
    const err = (code: number, message: string, status: string) => ({ error: { code, message, status } })
    if (h['x-goog-api-key'] !== CLAVE_FALSA) return err(403, 'The request is missing a valid API key.', 'PERMISSION_DENIED')
    if (estado.apiApagada) return err(403, 'Routes API has not been used in project 123 before or it is disabled.', 'PERMISSION_DENIED')
    if (!h['x-goog-fieldmask']) return err(400, 'FieldMask is a required parameter.', 'INVALID_ARGUMENT')
    if (estado.limite) return err(429, 'Quota exceeded for quota metric.', 'RESOURCE_EXHAUSTED')
    if (c.routingPreference && !['DRIVE', 'TWO_WHEELER'].includes(String(c.travelMode))) return err(400, 'Routing preference cannot be set for this travel mode.', 'INVALID_ARGUMENT')
    if (!c.origin || !c.destination) return err(400, 'Origin and destination must be set.', 'INVALID_ARGUMENT')
    if (estado.sinCamino) return {}
    const metros = c.travelMode === 'WALK' ? 4100 : 5230
    const seg = c.travelMode === 'WALK' ? 3120 : c.routingPreference === 'TRAFFIC_AWARE' ? 1120 : 905
    return { routes: [{ distanceMeters: metros, duration: `${seg}s` }] }
  }
  return { estado, env: { GOOGLE_MAPS_CLAVE: CLAVE_FALSA, GOOGLE_MAPS_URL: s.url } as Record<string, string> }
}
