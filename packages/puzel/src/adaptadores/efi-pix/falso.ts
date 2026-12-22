/**
 * Efí (API Pix) de mentira sobre el arnés, con la forma de las respuestas de /oauth/token, /v2/cob/:txid y
 * /v2/webhook/:chave (https://dev.efipay.com.br/docs/api-pix/) y del aviso { pix: [...] }. Revisa el Basic del token y
 * el Bearer de cada llamada. `pagar(txid)` hace lo que haría la persona al pagar y devuelve el aviso.
 * (El servidor de mentira es local y sin TLS: el certificado se lee y valida, pero no se usa.)
 */
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Servicios } from '../../comprobar/arnes'

export function montarFalso(s: Servicios) {
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-efi-'))
  const certificado = join(carpeta, 'homologacion.p12')
  writeFileSync(certificado, Buffer.from('certificado-de-mentira'))
  const env = {
    EFI_AMBIENTE: 'homologacion',
    EFI_CLIENT_ID: 'Client_Id_falso',
    EFI_CLIENT_SECRET: 'Client_Secret_falso',
    EFI_CERTIFICADO: certificado,
    EFI_CHAVE_PIX: 'a1f4102e-a446-4a57-bcce-6fa48899c1d1',
    EFI_AVISO_HMAC: 'hmac-falso-para-pruebas-1234567890',
    EFI_URL: s.url,
  }
  const TOKEN = 'token-falso-de-acceso'
  const cobros = new Map<string, Record<string, any>>()
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${TOKEN}`
  const sinPermiso = { nome: 'acesso_negado', mensagem: 'Requisição de autorização inválida' }

  s.extra['POST /oauth/token'] = (c: { grant_type?: string }) => {
    const basic = `Basic ${Buffer.from(`${env.EFI_CLIENT_ID}:${env.EFI_CLIENT_SECRET}`).toString('base64')}`
    if (s.llamadas.at(-1)?.h.authorization !== basic || c.grant_type !== 'client_credentials') return { error: 'invalid_client', error_description: 'Invalid or inactive credentials' }
    return { access_token: TOKEN, token_type: 'Bearer', expires_in: 3600, scope: 'cob.read cob.write pix.read pix.write webhook.write' }
  }
  s.extra['PUT /v2/cob'] = (c: Record<string, any>, ruta: string) => {
    if (!autorizado()) return sinPermiso
    const txid = ruta.split('/')[3]!
    if (c.chave !== env.EFI_CHAVE_PIX) return { nome: 'chave_invalida', mensagem: 'A chave informada não faz referência à conta Efí autenticada' }
    if (cobros.has(txid)) return { nome: 'txid_duplicado', mensagem: 'Campo txid informado já foi utilizado em outra cobrança' }
    const cobro = { calendario: { criacao: new Date().toISOString(), expiracao: c.calendario?.expiracao }, txid, revisao: 0, loc: { id: 789, location: 'pix.example.com/qr/v2/9d36b84f', tipoCob: 'cob' }, location: 'pix.example.com/qr/v2/9d36b84f', status: 'ATIVA', ...(c.devedor ? { devedor: c.devedor } : {}), valor: c.valor, chave: c.chave, solicitacaoPagador: c.solicitacaoPagador, pixCopiaECola: '00020101021226830014BR.GOV.BCB.PIX2561qrcodespix.sejaefi.com.br/v2/41e0badf811a4ce6ad8a80b306821fce5204000053000065802BR5905EFISA6008SAOPAULO62070503***6304FALS' }
    cobros.set(txid, cobro)
    return cobro
  }
  s.extra['GET /v2/cob'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return sinPermiso
    return cobros.get(ruta.split(/[/?]/)[3] ?? '') ?? { nome: 'cobranca_nao_encontrada', mensagem: 'Nenhuma cobrança encontrada para o txid informado' }
  }
  s.extra['PUT /v2/webhook'] = (c: { webhookUrl?: string }) => (autorizado() ? { webhookUrl: c.webhookUrl } : sinPermiso)

  return {
    env,
    cobros,
    /** La carpeta temporal del certificado de mentira (bórrala al terminar). */
    carpeta,
    /** La persona paga `valor` (por defecto, el monto del cobro). Devuelve el cuerpo del aviso que mandaría Efí. */
    pagar(txid: string, valor?: string) {
      const c = cobros.get(txid)!
      const pago = { endToEndId: `E09089356202701051200${txid.slice(0, 11)}`, txid, chave: c.chave, valor: valor ?? c.valor.original, horario: new Date().toISOString(), infoPagador: 'Pedido' }
      c.status = 'CONCLUIDA'
      c.pix = [...(c.pix ?? []), pago]
      return { crudo: JSON.stringify({ pix: [pago] }), hmac: env.EFI_AVISO_HMAC }
    },
  }
}
