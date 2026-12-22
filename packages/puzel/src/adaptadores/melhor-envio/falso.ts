/**
 * Melhor Envio de mentira sobre el arnés, con la forma de las respuestas de la API v2 (cotizar, carrito, checkout,
 * generar, imprimir, seguimiento; https://docs.melhorenvio.com.br/reference) y de los avisos firmados con X-ME-Signature
 * (https://docs.melhorenvio.com.br/docs/webhooks). Revisa el token y el User-Agent de cada llamada.
 */
import { createHmac, randomUUID } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const CLAVES_FALSAS = {
  MELHOR_ENVIO_AMBIENTE: 'sandbox',
  MELHOR_ENVIO_TOKEN: 'token-falso-para-pruebas',
  MELHOR_ENVIO_CONTACTO: 'tecnico@mi-tienda.com.br',
  MELHOR_ENVIO_SECRETO: 'secret-falso-del-aplicativo',
}

interface Etiqueta { id: string; protocol: string; status: string; tracking: string | null; created_at: string; paid_at: string | null; generated_at: string | null; posted_at: string | null; delivered_at: string | null; canceled_at: string | null; expired_at: string | null }

export function montarFalso(s: Servicios) {
  const etiquetas = new Map<string, Etiqueta>()
  const autorizado = () => {
    const h = s.llamadas.at(-1)?.h
    return h?.authorization === `Bearer ${CLAVES_FALSAS.MELHOR_ENVIO_TOKEN}` && /\(.+@.+\)/.test(String(h?.['user-agent'] ?? ''))
  }
  const noAutorizado = { message: 'Unauthenticated.' }
  /** La dirección que devuelve «imprimir» (para probar respuestas raras). */
  const estado = { urlImprimir: 'https://sandbox.melhorenvio.com.br/imprimir/ixQLaqqjmb2E' }
  const conIds = (c: { orders?: string[] }, hacer: (e: Etiqueta) => unknown) => Object.fromEntries((c.orders ?? []).filter((id) => etiquetas.has(id)).map((id) => [id, hacer(etiquetas.get(id)!)]))

  s.extra['POST /api/v2/me/shipment/calculate'] = (c: { from?: { postal_code?: string }; to?: { postal_code?: string }; products?: unknown[] }) => {
    if (!autorizado()) return noAutorizado
    if (!c.from?.postal_code || !c.to?.postal_code) return { message: 'The given data was invalid.', errors: { 'from.postal_code': ['O campo from.postal code é obrigatório.'] } }
    return [
      { id: 1, name: 'PAC', price: '37.79', custom_price: '37.79', discount: '2.09', currency: 'R$', delivery_time: 9, custom_delivery_time: 9, company: { id: 1, name: 'Correios', picture: '' } },
      { id: 2, name: 'SEDEX', price: '61.30', custom_price: '58.10', discount: '0.00', currency: 'R$', delivery_time: 3, custom_delivery_time: 4, company: { id: 1, name: 'Correios', picture: '' } },
      { id: 3, name: '.Package', error: 'Serviço indisponível para o trecho.', company: { id: 2, name: 'Jadlog', picture: '' } },
    ]
  }
  s.extra['POST /api/v2/me/cart'] = (c: { volumes?: unknown[] }) => {
    if (!autorizado()) return noAutorizado
    if (!c.volumes?.length) return { message: 'The given data was invalid.', error: { volumes: ['Os volumes são obrigatórios.'] } }
    const e: Etiqueta = { id: randomUUID(), protocol: `ORD-2027${Math.floor(Math.random() * 1e8)}`, status: 'pending', tracking: null, created_at: new Date().toISOString(), paid_at: null, generated_at: null, posted_at: null, delivered_at: null, canceled_at: null, expired_at: null }
    etiquetas.set(e.id, e)
    return e
  }
  s.extra['POST /api/v2/me/shipment/checkout'] = (c: { orders?: string[] }) => {
    if (!autorizado()) return noAutorizado
    const lista = (c.orders ?? []).map((id) => etiquetas.get(id)).filter((e): e is Etiqueta => !!e)
    if (lista.some((e) => e.status !== 'pending')) return { message: 'Um ou mais pedidos já foram pagos.', errors: { orders: ['Um ou mais pedidos já foram pagos.'] } }
    for (const e of lista) Object.assign(e, { status: 'released', paid_at: new Date().toISOString() })
    return { purchase: { id: randomUUID(), status: 'paid', orders: lista.map((e) => ({ id: e.id, status: e.status })) } }
  }
  s.extra['POST /api/v2/me/shipment/generate'] = (c: { orders?: string[] }) => (autorizado() ? conIds(c, (e) => (Object.assign(e, { generated_at: new Date().toISOString() }), { status: true, message: 'Envio gerado com sucesso' })) : noAutorizado)
  s.extra['POST /api/v2/me/shipment/print'] = () => (autorizado() ? { url: estado.urlImprimir } : noAutorizado)
  s.extra['POST /api/v2/me/shipment/tracking'] = (c: { orders?: string[] }) => (autorizado() ? conIds(c, (e) => ({ ...e, melhorenvio_tracking: null })) : noAutorizado)

  return {
    env: { ...CLAVES_FALSAS, MELHOR_ENVIO_URL: s.url },
    etiquetas,
    estado,
    /** La transportadora avanza el envío. Devuelve el aviso firmado que mandaría Melhor Envio. */
    avanzar(id: string, estado: 'posted' | 'delivered', tracking = 'AA123456789BR') {
      const e = etiquetas.get(id)!
      Object.assign(e, { status: estado, tracking, [`${estado}_at`]: new Date().toISOString() })
      const crudo = JSON.stringify({ event: `order.${estado}`, data: { ...e, self_tracking: null, user_id: '0000111', tags: [], tracking_url: `https://www.melhorrastreio.com.br/rastreio/${tracking}` } })
      return { crudo, firma: createHmac('sha256', CLAVES_FALSAS.MELHOR_ENVIO_SECRETO).update(crudo).digest('base64') }
    },
  }
}
