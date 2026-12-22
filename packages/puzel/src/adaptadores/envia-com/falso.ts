/**
 * Envia.com de mentira sobre el arnés, con la forma de las respuestas de la Shipping API
 * (https://docs.envia.com/docs/quickstart, https://docs.envia.com/docs/errors-shipping-api): éxito con
 * { meta: 'rate' | 'generate' | 'generaltrack', data: [...] } y errores con HTTP 200 y { meta: 'error', error: { code, message } }.
 * Revisa el token Bearer. Cotiza con dhl y estafeta; cualquier otra paquetería responde 1101.
 */
import { randomInt } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Token de mentira (no es de ninguna cuenta). */
export const TOKEN_FALSO = 'tokenFalsoDeEnviaParaPruebas0000'

const TARIFAS: Record<string, { service: string; serviceDescription: string; deliveryEstimate: string; totalPrice: number; dropOff: number }[]> = {
  dhl: [
    { service: 'ground', serviceDescription: 'DHL Economy ', deliveryEstimate: '2-4 días', totalPrice: 375.44, dropOff: 0 },
    { service: 'ground_od', serviceDescription: 'DHL Economy Ocurre - Domicilio', deliveryEstimate: '2-4 días', totalPrice: 314.41, dropOff: 1 },
  ],
  estafeta: [{ service: 'express', serviceDescription: 'Estafeta Día Siguiente', deliveryEstimate: '1 día', totalPrice: 299.0, dropOff: 0 }],
}

export function montarFalso(s: Servicios) {
  const guias = new Map<string, { carrier: string; service: string }>()
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (code: number, message: string, description?: string) => ({ meta: 'error', error: { code, message, ...(description ? { description } : {}) } })
  // un token equivocado: Envia responde 401 (el arnés solo sabe 200, así que se imita con su forma de excepción)
  const revisar = () => (h().authorization === `Bearer ${TOKEN_FALSO}` ? null : { code: 401, message: 'Unauthorized', description: 'Invalid token', reference: 'ep-falso' })
  type Cuerpo = { origin?: Record<string, string>; destination?: Record<string, string>; packages?: unknown[]; shipment?: { type?: number; carrier?: string; service?: string }; settings?: { printFormat?: string; printSize?: string } }

  s.extra['POST /ship/rate/'] = (c: Cuerpo) => {
    const malo = revisar()
    if (malo) return malo
    const t = TARIFAS[c.shipment?.carrier ?? '']
    if (!t) return error(1101, 'Carrier provided is not supported or incorrect')
    if (c.destination?.postalCode === '00000') return error(1125, 'No hay cobertura para el destino seleccionado.', 'Invalid Option')
    return { meta: 'rate', data: t.map((x) => ({ carrier: c.shipment!.carrier, ...x, currency: 'MXN' })) }
  }
  s.extra['POST /ship/generate/'] = (c: Cuerpo) => {
    const malo = revisar()
    if (malo) return malo
    if (!c.settings?.printFormat || !c.settings.printSize) return error(1129, 'settings.printFormat and settings.printSize are required')
    if (!c.origin?.number || !c.destination?.number) return error(1129, 'number is required')
    const t = (TARIFAS[c.shipment?.carrier ?? ''] ?? []).find((x) => x.service === c.shipment?.service)
    if (!t) return error(1101, 'Carrier provided is not supported or incorrect')
    const guia = String(7_000_000_000 + randomInt(999_999_999))
    guias.set(guia, { carrier: c.shipment!.carrier!, service: t.service })
    return { meta: 'generate', data: [{ carrier: c.shipment!.carrier, service: t.service, trackingNumber: guia, trackUrl: `https://test.envia.com/rastreo?label=${guia}&cntry_code=mx`, label: `https://s3.us-east-2.amazonaws.com/envia-staging/uploads/${c.shipment!.carrier}/${guia}.pdf`, packages: [{ trackingNumber: guia, content: 'x', weight: 2.5, weightUnit: 'KG' }], additionalFiles: [], totalPrice: t.totalPrice, currency: 'MXN' }] }
  }
  s.extra['POST /ship/generaltrack/'] = (c: { trackingNumbers?: string[] }) => {
    const malo = revisar()
    if (malo) return malo
    return { meta: 'generaltrack', data: (c.trackingNumbers ?? []).filter((g) => guias.has(g)).map((g) => ({ trackingNumber: g, carrier: guias.get(g)!.carrier, service: guias.get(g)!.service, status: 'Created', statusColor: '#1ea5e0', estimatedDelivery: '2026-12-23 23:59:00', shippedAt: null, deliveredAt: null, trackUrl: `https://envia.com/rastreo?label=${g}`, eventHistory: [{ event: 'Shipment information received', description: '', location: 'Monterrey', date: '2026-12-21 10:00:00' }] })) }
  }
  return { env: { ENVIA_AMBIENTE: 'pruebas', ENVIA_TOKEN: TOKEN_FALSO, ENVIA_URL: s.url }, guias }
}
