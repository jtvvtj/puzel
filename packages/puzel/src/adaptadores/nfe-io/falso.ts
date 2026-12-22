/**
 * NFE.io de mentira sobre el arnés, con la forma de la API de NFS-e v1 (https://api.nfe.io/v1/companies/{id}/serviceinvoices)
 * y de los avisos { action, payload } firmados con HMAC-SHA1 en x-hub-signature
 * (https://nfe.io/docs/webhooks/catalogo-saida-nfse/). Revisa la clave de la cabecera Authorization (sin «Bearer»).
 * `procesar(id)` hace lo que haría la municipalidad y devuelve el aviso que mandaría NFE.io.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const CLAVES_FALSAS = {
  NFEIO_AMBIENTE: 'pruebas',
  NFEIO_API_KEY: 'clave-falsa-para-pruebas',
  NFEIO_EMPRESA_ID: '55df4dc6b6cd9007e4f13ee8',
  NFEIO_WEBHOOK_SECRETO: 'SuperSecretWebhookKey12345678901',
}

interface Nota { id: string; externalId: string; environment: 'Development' | 'Production'; flowStatus: string; flowMessage: string | null; status: string; number: number; rpsNumber: number; cityServiceCode: string; description: string; servicesAmount: number; borrower: Record<string, unknown> }

export function montarFalso(s: Servicios, ambiente: 'Development' | 'Production' = 'Development') {
  const notas = new Map<string, Nota>()
  const base = `/v1/companies/${CLAVES_FALSAS.NFEIO_EMPRESA_ID}/serviceinvoices`
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === CLAVES_FALSAS.NFEIO_API_KEY
  // el arnés responde siempre 200: los errores van con su texto y el módulo los ve como nota inválida
  const noAutorizado = { message: 'API Key da conta não é valida' }

  s.extra['POST /v1/companies'] = (c: Record<string, any>, ruta: string) => {
    if (!autorizado()) return noAutorizado
    if (ruta !== base) return { message: 'empresa não encontrada' }
    if ([...notas.values()].some((n) => n.externalId === c.externalId)) return { message: 'externalId já existe' }
    const n: Nota = { id: randomBytes(8).toString('hex'), externalId: c.externalId, environment: ambiente, flowStatus: 'WaitingSend', flowMessage: null, status: 'Created', number: 0, rpsNumber: notas.size + 1, cityServiceCode: c.cityServiceCode, description: c.description, servicesAmount: c.servicesAmount, borrower: c.borrower }
    notas.set(n.id, n)
    return n
  }
  s.extra['GET /v1/companies'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return noAutorizado
    const resto = ruta.split('?')[0]!.slice(base.length).split('/').filter(Boolean).map(decodeURIComponent)
    const n = resto[0] === 'external' ? [...notas.values()].find((x) => x.externalId === resto[1]) : notas.get(resto[0] ?? '')
    return n ?? { message: 'nota não encontrada' }
  }

  const firmar = (crudo: string, secreto = CLAVES_FALSAS.NFEIO_WEBHOOK_SECRETO) => `sha1=${createHmac('sha1', secreto).update(crudo).digest('hex').toUpperCase()}`
  return {
    env: { ...CLAVES_FALSAS, NFEIO_URL: s.url },
    notas,
    firmar,
    /** La municipalidad aprueba (o rechaza) la nota. Devuelve el aviso firmado que mandaría NFE.io. */
    procesar(id: string, ok = true) {
      const n = notas.get(id)!
      Object.assign(n, ok ? { flowStatus: 'Issued', status: 'Issued', number: 2905 } : { flowStatus: 'IssueFailed', status: 'Error', flowMessage: 'max retry reached on send batch stage' })
      const crudo = JSON.stringify({ action: ok ? 'issued_successfully' : 'issued_failed', payload: n })
      return { crudo, firma: firmar(crudo), idAviso: `hook-${randomBytes(6).toString('hex')}` }
    },
  }
}
