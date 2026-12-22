/**
 * OpenFactura de mentira sobre el arnés, con las respuestas de su documentación (docsapi-openfactura.haulmer.com):
 * GET /v2/dte/organization, POST /v2/dte/document ({ TOKEN, FOLIO } o { error: { message, code, details } }) y
 * GET /v2/dte/document/{token}/status|pdf. Revisa la cabecera apikey y la Idempotency-Key (OF-06 devuelve el token del
 * documento ya emitido) y los totales como el SII (OF-10). El arnés siempre responde 200.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'clave-falsa-de-openfactura'

interface Dte { Encabezado: { IdDoc: { TipoDTE: number }; Emisor: Record<string, unknown>; Receptor: Record<string, unknown>; Totales: { MntNeto?: number; IVA?: number; MntExe?: number; MntTotal: number } }; Detalle: { MontoItem: number; QtyItem: number; PrcItem: number; IndExe?: number }[] }

export function montarFalso(s: Servicios) {
  const emitidos = new Map<string, { folio: number; dte: Dte; estado: string }>()
  const llaves = new Map<string, string>()
  let folio = 3130
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const NO = { statusCode: 401, message: 'Access denied due to invalid subscription key. Make sure to provide a valid key for an active subscription.' }
  s.extra['GET /v2/dte/organization'] = () => {
    if (h().apikey !== CLAVE_FALSA) return NO
    return { rut: '76795561-8', razonSocial: 'EMPRESA DE PRUEBA SPA', email: 'prueba@ejemplo.cl', direccion: 'ARTURO PRAT 527', cdgSIISucur: '81303347', glosaDescriptiva: 'VENTA POR INTERNET', comuna: 'Curicó', actividades: [{ giro: 'VENTA POR INTERNET', codigoActividadEconomica: '479100', actividadPrincipal: true }] }
  }
  s.extra['POST /v2/dte/document'] = (c: { dte?: Dte }) => {
    if (h().apikey !== CLAVE_FALSA) return NO
    const llave = String(h()['idempotency-key'] ?? '')
    if (llave && llaves.has(llave)) return { error: { message: 'Este DTE ya fue emitido (Idempotency-Key)', code: 'OF-06', token: llaves.get(llave) } }
    const d = c.dte
    if (!d?.Encabezado?.Emisor?.RUTEmisor || !d.Detalle?.length) return { error: { message: 'Faltan campos obligatorios en el dte', code: 'OF-02' } }
    const t = d.Encabezado.Totales
    const tipo = d.Encabezado.IdDoc.TipoDTE
    const afecto = d.Detalle.filter((x) => !x.IndExe).reduce((a, x) => a + x.MontoItem, 0)
    const exento = d.Detalle.filter((x) => x.IndExe).reduce((a, x) => a + x.MontoItem, 0)
    const malos: { field: string; issue: string }[] = []
    if (d.Detalle.some((x) => x.MontoItem !== x.QtyItem * x.PrcItem)) malos.push({ field: 'MontoItem', issue: 'Monto erróneo' })
    if (tipo === 33) {
      const iva = Math.round(afecto * 0.19)
      if ((t.MntNeto ?? 0) !== afecto) malos.push({ field: 'MntNeto', issue: `Monto erróneo : ${t.MntNeto}` })
      if ((t.IVA ?? 0) !== iva) malos.push({ field: 'IVA', issue: `Monto erróneo : ${t.IVA}` })
      if (t.MntTotal !== afecto + iva + exento) malos.push({ field: 'MntTotal', issue: `Monto erróneo : ${t.MntTotal}` })
      if (!d.Encabezado.Emisor.Acteco) malos.push({ field: 'Acteco', issue: 'Requerido' })
    } else {
      if (t.MntTotal !== afecto + exento) malos.push({ field: 'MntTotal', issue: `Monto erróneo : ${t.MntTotal}` })
      if (afecto && (t.MntNeto ?? 0) + (t.IVA ?? 0) !== afecto) malos.push({ field: 'IVA', issue: `Monto erróneo : ${t.IVA}` })
    }
    if (malos.length) return { error: { message: 'Validación de Campos', code: 'OF-10', details: malos } }
    const token = randomBytes(32).toString('hex')
    emitidos.set(token, { folio: folio++, dte: d, estado: 'Aceptado' })
    if (llave) llaves.set(llave, token)
    return { TOKEN: token, FOLIO: emitidos.get(token)!.folio }
  }
  s.extra['GET /v2/dte/document'] = (_c, ruta: string) => {
    if (h().apikey !== CLAVE_FALSA) return NO
    const [, , , , token, valor] = ruta.split(/[/?]/)
    const e = emitidos.get(token ?? '')
    if (!e) return { error: { message: 'Documento no encontrado', code: 'OF-20' } }
    if (valor === 'status') return { estado: e.estado, token }
    if (valor === 'pdf') return { pdf: Buffer.from('%PDF-1.7 de mentira').toString('base64') }
    return { error: { message: 'Valor no soportado', code: 'OF-20' } }
  }
  return { env: { OPENFACTURA_API_KEY: CLAVE_FALSA, OPENFACTURA_URL: s.url }, emitidos }
}
