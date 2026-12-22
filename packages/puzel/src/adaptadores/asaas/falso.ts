/**
 * Asaas de mentira sobre el arnés, con la forma de las respuestas de la API v3 (https://docs.asaas.com/reference) y del
 * aviso de webhook (https://docs.asaas.com/docs/sobre-os-webhooks). Revisa la clave de la cabecera access_token.
 * `pagar(id)` hace lo que haría la persona al pagar y devuelve el aviso que mandaría Asaas.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Claves de mentira con el prefijo de sandbox (no son de ninguna cuenta). */
export const CLAVES_FALSAS = {
  ASAAS_AMBIENTE: 'sandbox',
  ASAAS_API_KEY: '$aact_hmlg_falsa-para-pruebas',
  ASAAS_WEBHOOK_TOKEN: 'token-de-avisos-falso-para-pruebas-123',
}

interface Cobro { object: 'payment'; id: string; customer: string; value: number; netValue: number; billingType: string; status: string; dueDate: string; externalReference: string | null; invoiceUrl: string; bankSlipUrl: string | null; deleted: boolean }

export function montarFalso(s: Servicios) {
  const clientes = new Map<string, Record<string, unknown>>()
  const cobros = new Map<string, Cobro>()
  const autorizado = () => s.llamadas.at(-1)?.h.access_token === CLAVES_FALSAS.ASAAS_API_KEY
  const noAutorizado = { errors: [{ code: 'invalid_access_token', description: 'A chave de API fornecida é inválida' }] }
  const noExiste = { errors: [{ code: 'invalid_object', description: 'Cobrança não encontrada.' }] }

  s.extra['POST /v3/customers'] = (c: Record<string, unknown>) => {
    if (!autorizado()) return noAutorizado
    if (!c.name || !c.cpfCnpj) return { errors: [{ code: 'invalid_object', description: 'O campo cpfCnpj deve ser informado.' }] }
    const id = `cus_${randomBytes(6).toString('hex')}`
    const cliente = { object: 'customer', id, ...c }
    clientes.set(id, cliente)
    return cliente
  }
  s.extra['POST /v3/payments'] = (c: Record<string, unknown>) => {
    if (!autorizado()) return noAutorizado
    if (!clientes.has(String(c.customer))) return { errors: [{ code: 'invalid_customer', description: 'Customer Inválido ou não informado' }] }
    const id = `pay_${randomBytes(6).toString('hex')}`
    const cobro: Cobro = { object: 'payment', id, customer: String(c.customer), value: Number(c.value), netValue: Number(c.value), billingType: String(c.billingType), status: 'PENDING', dueDate: String(c.dueDate), externalReference: (c.externalReference as string) ?? null, invoiceUrl: `https://sandbox.asaas.com/i/${id.slice(4)}`, bankSlipUrl: c.billingType === 'BOLETO' ? `https://sandbox.asaas.com/b/pdf/${id.slice(4)}` : null, deleted: false }
    cobros.set(id, cobro)
    return cobro
  }
  s.extra['GET /v3/payments'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return noAutorizado
    const [, , , id, extra] = ruta.split('?')[0]!.split('/')
    const cobro = cobros.get(id ?? '')
    if (!cobro) return noExiste
    if (extra === 'pixQrCode') return { encodedImage: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', payload: '00020101021226820014br.gov.bcb.pix2560qrpix-h.bradesco.com.br/9d36b84f-c70b-478f-b95c-12729b90ca255204000053039865802BR5905ASAAS6009JOINVILLE62070503***6304FALS', expirationDate: '2027-01-10 23:59:59' }
    return cobro
  }
  s.extra['POST /v3/sandbox/payment'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return noAutorizado
    const cobro = cobros.get(ruta.split('/')[4] ?? '')
    if (!cobro) return noExiste
    cobro.status = 'CONFIRMED'
    return cobro
  }

  return {
    env: { ...CLAVES_FALSAS, ASAAS_URL: s.url },
    cobros,
    /** La persona paga. Devuelve el aviso que Asaas mandaría (cuerpo crudo y la cabecera con el token). */
    pagar(id: string, estado: 'RECEIVED' | 'CONFIRMED' = 'RECEIVED') {
      const cobro = cobros.get(id)!
      cobro.status = estado
      const crudo = JSON.stringify({ id: `evt_${randomBytes(8).toString('hex')}`, event: `PAYMENT_${estado}`, dateCreated: '2027-01-05 10:00:00', payment: cobro })
      return { crudo, token: CLAVES_FALSAS.ASAAS_WEBHOOK_TOKEN }
    },
  }
}
