/**
 * TPV Virtual de Redsys de mentira sobre el arnés (conexión por redirección). Recibe el formulario en
 * POST /sis/realizarPago, revisa la firma con su propia implementación (HMAC_SHA256_V1 con 3DES y HMAC_SHA512_V2 con
 * AES, como las librerías oficiales de Redsys) y guarda la operación. `pagar(pedido, codigo)` hace lo que haría la
 * persona en la página de Redsys y devuelve la notificación firmada que Redsys mandaría a tu servidor.
 */
import { createCipheriv, createHmac } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Los datos públicos del entorno de pruebas de Redsys (los mismos que usa el módulo sin claves). */
export const CLAVE_PRUEBAS = 'sq7HjrUOBfKmC576ILgskD5srU870gJ7'

/** Firma como Redsys (independiente del módulo, para comprobarlo). */
export function firmaRedsys(parametros: string, pedido: string, clave: string, version: string): Buffer {
  if (version === 'HMAC_SHA256_V1') {
    const l = Math.ceil(pedido.length / 8) * 8
    const c = createCipheriv('des-ede3-cbc', Buffer.from(clave, 'base64'), Buffer.alloc(8))
    c.setAutoPadding(false)
    const k = Buffer.concat([c.update(Buffer.from(pedido.padEnd(l, '\0'), 'binary')), c.final()])
    return createHmac('sha256', k).update(parametros).digest()
  }
  const c = createCipheriv('aes-128-cbc', Buffer.from(clave.slice(0, 16).padEnd(16, '0')), Buffer.alloc(16))
  const k = Buffer.concat([c.update(pedido), c.final()]).toString('base64')
  return createHmac('sha512', k).update(parametros).digest()
}

interface Operacion { pedido: string; monto: string; moneda: string; comercio: string; terminal: string; datos?: string; version: string }

export function montarFalso(s: Servicios) {
  const operaciones = new Map<string, Operacion>()
  s.extra['POST /sis/realizarPago'] = (cuerpo: unknown) => {
    const f = new URLSearchParams(String(cuerpo))
    const b64 = f.get('Ds_MerchantParameters') ?? ''
    const version = f.get('Ds_SignatureVersion') ?? ''
    let p: Record<string, string>
    try {
      p = JSON.parse(Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))
    } catch {
      return { error: 'SIS0261', mensaje: 'Ds_MerchantParameters ilegible' }
    }
    const esperada = firmaRedsys(b64, p.DS_MERCHANT_ORDER ?? '', CLAVE_PRUEBAS, version)
    const recibida = Buffer.from((f.get('Ds_Signature') ?? '').replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    if (!esperada.equals(recibida)) return { error: 'SIS0042', mensaje: 'Error en el cálculo de la firma' }
    if (!/^\d{1,12}$/.test(p.DS_MERCHANT_AMOUNT ?? '')) return { error: 'SIS0018', mensaje: 'Importe inválido' }
    if (operaciones.has(p.DS_MERCHANT_ORDER!)) return { error: 'SIS0051', mensaje: 'Número de pedido repetido' }
    operaciones.set(p.DS_MERCHANT_ORDER!, { pedido: p.DS_MERCHANT_ORDER!, monto: p.DS_MERCHANT_AMOUNT!, moneda: p.DS_MERCHANT_CURRENCY!, comercio: p.DS_MERCHANT_MERCHANTCODE!, terminal: p.DS_MERCHANT_TERMINAL!, datos: p.DS_MERCHANT_MERCHANTDATA, version })
    return { ok: true, pagina: 'pago con tarjeta' }
  }

  /** Arma una notificación firmada como la de Redsys (campos del POST a Ds_Merchant_MerchantURL). */
  const notificacion = (o: Operacion, codigo: string, cambiar: Record<string, string> = {}, clave = CLAVE_PRUEBAS) => {
    const ahora = new Date()
    const parametros = {
      Ds_Date: encodeURIComponent(`${String(ahora.getDate()).padStart(2, '0')}/${String(ahora.getMonth() + 1).padStart(2, '0')}/${ahora.getFullYear()}`),
      Ds_Hour: encodeURIComponent(`${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`),
      Ds_SecurePayment: '1',
      Ds_Amount: o.monto,
      Ds_Currency: o.moneda,
      Ds_Order: o.pedido,
      Ds_MerchantCode: o.comercio,
      Ds_Terminal: o.terminal.padStart(3, '0'),
      Ds_Response: codigo,
      Ds_TransactionType: '0',
      Ds_MerchantData: o.datos ?? '',
      Ds_AuthorisationCode: Number(codigo) <= 99 ? '123456' : '',
      Ds_ConsumerLanguage: '1',
      Ds_Card_Country: '724',
      ...cambiar,
    }
    const b64 = Buffer.from(JSON.stringify(parametros)).toString('base64url')
    // Redsys manda la firma de la notificación en Base64 «seguro para URL»
    const firma = firmaRedsys(b64, parametros.Ds_Order, clave, o.version).toString('base64url')
    return new URLSearchParams({ Ds_SignatureVersion: o.version, Ds_MerchantParameters: b64, Ds_Signature: firma })
  }

  return {
    env: { REDSYS_AMBIENTE: 'pruebas', REDSYS_URL: s.url },
    operaciones,
    notificacion,
    /** La persona paga (0000 = autorizada; 0190 = denegada; 0101 = tarjeta caducada). Devuelve la notificación. */
    pagar(pedido: string, codigo = '0000') {
      const o = operaciones.get(pedido)
      if (!o) throw new Error('no hay pago con ese número de pedido')
      return notificacion(o, codigo)
    },
  }
}
