/**
 * Bsale de mentira sobre el arnés (API v1): productos, stocks y documentos, con los nombres de campos de
 * docs.bsale.dev. Revisa la cabecera access_token y responde { error } como Bsale (el arnés siempre responde 200).
 * Los documentos repiten el salesId como Bsale: el mismo id externo devuelve el documento ya hecho.
 */
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'token-falso-de-bsale-para-pruebas'

interface Doc { id: number; number: number; totalAmount: number; netAmount: number; taxAmount: number; salesId?: string; informedSii: number; cuerpo: unknown }

export function montarFalso(s: Servicios) {
  const productos = [
    { id: 731, name: 'Polera roja', description: 'Algodón', classification: 0, stockControl: 1, state: 0 },
    { id: 732, name: 'Polera azul', description: null, classification: 0, stockControl: 1, state: 0 },
    { id: 733, name: 'Gorro viejo', description: null, classification: 0, stockControl: 0, state: 1 },
  ]
  const variantes: Record<string, { variante: number; stock: { office: number; quantity: number; reserved: number }[] }> = {
    'POL-ROJA-M': { variante: 351, stock: [{ office: 1, quantity: 10, reserved: 2 }, { office: 2, quantity: 5, reserved: 0 }] },
  }
  const docs: Doc[] = []
  const autorizado = () => s.llamadas.at(-1)?.h.access_token === TOKEN_FALSO
  const NO = { error: 'Sorry, this request can not be authenticated' }
  const query = (ruta: string) => new URLSearchParams(ruta.split('?')[1] ?? '')
  const docJson = (d: Doc) => ({
    href: `https://api.bsale.io/v1/documents/${d.id}.json`, id: d.id, emissionDate: 1766275200, number: d.number, totalAmount: d.totalAmount, netAmount: d.netAmount, taxAmount: d.taxAmount,
    urlPublicView: `http://app2.bsale.cl/view/2/tok${d.id}?sfd=99`, urlPdf: `http://app2.bsale.cl/view/2/tok${d.id}.pdf?sfd=99`, token: `tok${d.id}`, state: 0, informedSii: d.informedSii,
  })

  s.extra['GET /v1/products.json'] = (_c, ruta: string) => {
    if (!autorizado()) return NO
    const q = query(ruta)
    const limit = Number(q.get('limit') ?? 25)
    const offset = Number(q.get('offset') ?? 0)
    const lista = productos.filter((p) => !q.get('name') || p.name.toLowerCase().includes(q.get('name')!.toLowerCase()))
    return { href: 'https://api.bsale.io/v1/products.json', count: lista.length, limit, offset, items: lista.slice(offset, offset + limit).map((p) => ({ href: `https://api.bsale.io/v1/products/${p.id}.json`, ...p, ledgerAccount: '', costCenter: '', allowDecimal: 0, printDetailPack: 0, product_type: { href: '', id: '1' } })) }
  }
  s.extra['GET /v1/stocks.json'] = (_c, ruta: string) => {
    if (!autorizado()) return NO
    const q = query(ruta)
    const v = variantes[q.get('code') ?? ''] ?? Object.values(variantes).find((x) => String(x.variante) === q.get('variantid'))
    const items = (v?.stock ?? []).filter((x) => !q.get('officeid') || String(x.office) === q.get('officeid')).map((x) => ({
      quantity: x.quantity, quantityReserved: x.reserved, quantityAvailable: x.quantity - x.reserved,
      variant: { href: `https://api.bsale.io/v1/variants/${v!.variante}.json`, id: String(v!.variante) }, office: { href: `https://api.bsale.io/v1/offices/${x.office}.json`, id: String(x.office) },
    }))
    return { href: 'https://api.bsale.io/v1/stocks.json', count: items.length, limit: 50, offset: 0, items }
  }
  s.extra['POST /v1/documents.json'] = (c: { documentTypeId?: number; codeSii?: number; details?: { netUnitValue: number; quantity: number; code?: string; taxes?: unknown[]; discount?: number }[]; salesId?: string; declareSii?: number }) => {
    if (!autorizado()) return NO
    if (!c.documentTypeId && !c.codeSii) return { error: 'invalid documentType' }
    if (c.salesId) {
      const antes = docs.find((d) => d.salesId === c.salesId)
      if (antes) return docJson(antes)
    }
    for (const d of c.details ?? []) if (d.code && !variantes[d.code]) return { error: 'invalid variant' }
    // todas las líneas de prueba llevan IVA 19 % (las de producto por su configuración, las libres por `taxes`)
    const neto = (c.details ?? []).reduce((a, d) => a + Math.round(d.netUnitValue * d.quantity * (1 - (d.discount ?? 0) / 100)), 0)
    const iva = Math.round(neto * 0.19)
    const d: Doc = { id: 427529 + docs.length, number: 1450 + docs.length, totalAmount: neto + iva, netAmount: neto, taxAmount: iva, salesId: c.salesId, informedSii: c.declareSii ? 1 : 0, cuerpo: c }
    docs.push(d)
    return docJson(d)
  }
  s.extra['GET /v1/documents'] = (_c, ruta: string) => {
    if (!autorizado()) return NO
    const d = docs.find((x) => ruta.startsWith(`/v1/documents/${x.id}.json`))
    return d ? docJson(d) : { error: 'Not Found' }
  }
  return { env: { BSALE_ACCESS_TOKEN: TOKEN_FALSO, BSALE_URL: s.url }, docs }
}
