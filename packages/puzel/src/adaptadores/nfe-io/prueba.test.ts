import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { CLAVES_FALSAS, montarFalso } from './falso'
import { configNfeIo, consultarNota, consultarPorReferencia, descargarPdf, documentoValido, emitirNotaServicio, primeraVez, revisarFirma, verificarAviso } from './modulo'

const nota = { codigoServicio: '2690', descripcion: 'Soporte técnico de enero', monto: 100000, tomador: { documento: '529.982.247-25', nombre: 'Maria Souza', correo: 'maria@correo.com.br' }, referencia: 'pedido-12' }

describe('adaptador NFE.io', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('seguridad: ambiente explícito obligatorio (la clave no dice de qué ambiente es) y dirección de prueba solo local', () => {
    expect(() => configNfeIo({ NFEIO_API_KEY: 'x', NFEIO_EMPRESA_ID: CLAVES_FALSAS.NFEIO_EMPRESA_ID })).toThrow(/falta NFEIO_AMBIENTE/)
    expect(() => configNfeIo({ NFEIO_AMBIENTE: 'Development', NFEIO_API_KEY: 'x', NFEIO_EMPRESA_ID: CLAVES_FALSAS.NFEIO_EMPRESA_ID })).toThrow(/falta NFEIO_AMBIENTE/)
    expect(() => configNfeIo({ NFEIO_AMBIENTE: 'pruebas', NFEIO_EMPRESA_ID: CLAVES_FALSAS.NFEIO_EMPRESA_ID })).toThrow(/NFEIO_API_KEY/)
    expect(() => configNfeIo({ NFEIO_AMBIENTE: 'pruebas', NFEIO_API_KEY: 'x', NFEIO_EMPRESA_ID: '../otra' })).toThrow(/NFEIO_EMPRESA_ID/)
    expect(configNfeIo({ ...CLAVES_FALSAS, NFEIO_AMBIENTE: 'produccion', NFEIO_URL: 'http://127.0.0.1:9' })).toMatchObject({ url: 'https://api.nfe.io', ambiente: 'Production' })
    expect(configNfeIo({ ...CLAVES_FALSAS, NFEIO_URL: 'https://otro.example' }).url).toBe('https://api.nfe.io')
  })

  it('emite con la clave en Authorization (sin Bearer), el documento como número y la referencia como externalId', async () => {
    const n = await emitirNotaServicio(nota, f.env)
    expect(n).toMatchObject({ estado: 'WaitingSend', pruebas: true })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v1/companies/${CLAVES_FALSAS.NFEIO_EMPRESA_ID}/serviceinvoices`)
    expect(ll.h.authorization).toBe(CLAVES_FALSAS.NFEIO_API_KEY)
    expect(ll.cuerpo).toEqual({ cityServiceCode: '2690', description: 'Soporte técnico de enero', servicesAmount: 1000, borrower: { federalTaxNumber: 52998224725, name: 'Maria Souza', email: 'maria@correo.com.br' }, externalId: 'pedido-12' })
    expect(await consultarNota(n.id, { referencia: 'pedido-12', monto: 100000 }, f.env)).toMatchObject({ emitida: false, terminada: false, estado: 'WaitingSend' })
    f.procesar(n.id)
    expect(await consultarNota(n.id, { referencia: 'pedido-12', monto: 100000 }, f.env)).toEqual({ emitida: true, terminada: true, estado: 'Issued', mensaje: null, id: n.id, numero: 2905, referencia: 'pedido-12', monto: 100000, pruebas: true })
    expect((await consultarPorReferencia('pedido-12', f.env)).id).toBe(n.id)
  })

  it('firma de avisos con el vector de prueba de la documentación de NFE.io', () => {
    const env = { NFEIO_WEBHOOK_SECRETO: 'SuperSecretWebhookKey12345678901' }
    const cuerpo = '{"event":"test","id":"abc123","amount":42.00}'
    expect(() => revisarFirma(cuerpo, 'sha1=502BC91DE70F6802FC16CD2E599A9AF752064FE5', env)).not.toThrow()
    expect(() => revisarFirma(cuerpo, 'sha1=502bc91de70f6802fc16cd2e599a9af752064fe5', env)).not.toThrow()
    expect(() => revisarFirma(cuerpo, 'sha1=502BC91DE70F6802FC16CD2E599A9AF752064FE6', env)).toThrow(/no calza/)
    expect(() => revisarFirma(cuerpo, '502BC91DE70F6802FC16CD2E599A9AF752064FE5', env)).toThrow(/no calza/)
    expect(() => revisarFirma(cuerpo, 'sha1=x', { NFEIO_WEBHOOK_SECRETO: 'corto' })).toThrow(/32 a 64/)
  })

  it('aviso de nota emitida: firma, una sola vez (acción + nota, no X-Hook-Id) y ambiente correcto', async () => {
    const n = await emitirNotaServicio({ ...nota, referencia: 'pedido-13' }, f.env)
    const ev = f.procesar(n.id)
    const a = verificarAviso(ev.crudo, ev.firma, ev.idAviso, f.env)
    expect(a).toMatchObject({ accion: 'issued_successfully', clave: `issued_successfully:${a.nota.id}`, nota: { emitida: true, referencia: 'pedido-13', pruebas: true } })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    // seguridad: el mismo aviso firmado reenviado con otro X-Hook-Id (cabecera sin firma) no parece nuevo
    expect(primeraVez(verificarAviso(ev.crudo, ev.firma, 'otro-hook-123', f.env).clave)).toBe(false)
    expect(() => verificarAviso(ev.crudo.replace('"Issued"', '"Cancelled"'), ev.firma, ev.idAviso, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(ev.crudo, f.firmar(ev.crudo, 'OtroSecretoDeAvisosDeTreintaYDos'), ev.idAviso, f.env)).toThrow(/no calza/)
    const fallida = await emitirNotaServicio({ ...nota, referencia: 'pedido-14' }, f.env)
    const mal = f.procesar(fallida.id, false)
    expect(verificarAviso(mal.crudo, mal.firma, null, f.env)).toMatchObject({ accion: 'issued_failed', clave: `issued_failed:${fallida.id}`, nota: { emitida: false, terminada: true, mensaje: 'max retry reached on send batch stage' } })
  })

  it('seguridad: una nota de otro ambiente no pasa por la tuya (ni por consulta ni por aviso)', async () => {
    const n = await emitirNotaServicio({ ...nota, referencia: 'pedido-15' }, f.env)
    const ev = f.procesar(n.id)
    const enProduccion = { ...f.env, NFEIO_AMBIENTE: 'produccion' }
    expect(() => verificarAviso(ev.crudo, ev.firma, ev.idAviso, enProduccion)).toThrow(/ambiente/)
    f.notas.get(n.id)!.environment = 'Production'
    await expect(consultarNota(n.id, {}, f.env)).rejects.toThrow(/ambiente «Production»/)
    await expect(consultarNota(n.id, {}, f.env)).rejects.toThrow(/No la uses/)
  })

  it('seguridad: con lo esperado, una nota de otra referencia o monto no se acepta', async () => {
    const n = await emitirNotaServicio({ ...nota, referencia: 'pedido-16' }, f.env)
    await expect(consultarNota(n.id, { referencia: 'pedido-99' }, f.env)).rejects.toThrow(/otra referencia/)
    await expect(consultarNota(n.id, { monto: 1 }, f.env)).rejects.toThrow(/monto de la nota/)
  })

  it('validaciones y errores sin mostrar la clave', async () => {
    expect(documentoValido('11.222.333/0001-81')).toBe('11222333000181')
    const n = s.llamadas.length
    await expect(emitirNotaServicio({ ...nota, monto: 999.5 }, f.env)).rejects.toThrow(/centavos/)
    await expect(emitirNotaServicio({ ...nota, tomador: { ...nota.tomador, documento: '000.000.000-00' } }, f.env)).rejects.toThrow(/no es válido/)
    await expect(emitirNotaServicio({ ...nota, referencia: 'con espacio' }, f.env)).rejects.toThrow(/sin espacios/)
    await expect(consultarNota('../../otra', {}, f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(n)
    const e = await consultarNota('abcdef0123456789', {}, { ...f.env, NFEIO_API_KEY: 'clave-equivocada' }).catch((x: Error) => x)
    expect(String(e)).not.toContain('clave-equivocada')
    s.modo.v1 = 'falla'
    await expect(consultarNota('abcdef0123456789', {}, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })

  it('el PDF: bytes que empiezan con %PDF; 401 y 404 con su explicación', async () => {
    const srv = createServer((req, res) => {
      if (req.headers.authorization !== CLAVES_FALSAS.NFEIO_API_KEY) return void res.writeHead(401).end()
      if (req.url?.includes('/0000000000000000/')) return void res.writeHead(404).end()
      res.writeHead(200, { 'content-type': 'application/pdf' }).end('%PDF-1.4 nota falsa')
    })
    await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok))
    const env = { ...f.env, NFEIO_URL: `http://127.0.0.1:${(srv.address() as AddressInfo).port}` }
    try {
      expect(Buffer.from(await descargarPdf('abcdef0123456789', env)).toString()).toBe('%PDF-1.4 nota falsa')
      await expect(descargarPdf('0000000000000000', env)).rejects.toThrow(/404/)
      const e = await descargarPdf('abcdef0123456789', { ...env, NFEIO_API_KEY: 'otra-clave' }).catch((x: Error) => x)
      expect(String(e)).toMatch(/no aceptó NFEIO_API_KEY \(401\)/)
      expect(String(e)).not.toContain('otra-clave')
      await expect(descargarPdf('abcdef0123456789', f.env)).rejects.toThrow(/no devolvió un PDF/)
    } finally {
      srv.close()
    }
  })
})
