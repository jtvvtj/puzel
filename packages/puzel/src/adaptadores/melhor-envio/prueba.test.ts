import { createHmac } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { CLAVES_FALSAS, montarFalso } from './falso'
import { agregarAlCarrito, comprarEtiqueta, configMelhorEnvio, cotizarEnvio, imprimirEtiquetas, type NuevaEtiqueta, pagarEtiquetas, primeraVez, seguirEnvios, verificarAviso } from './modulo'

const remitente = { nombre: 'Mi Tienda', documento: '11.222.333/0001-81', calle: 'Praça da Sé', numero: '100', barrio: 'Sé', ciudad: 'São Paulo', uf: 'SP', cep: '01001-000' }
const destinatario = { nombre: 'Maria Souza', documento: '529.982.247-25', calle: 'Av. Rio Branco', numero: '1', barrio: 'Centro', ciudad: 'Rio de Janeiro', uf: 'rj', cep: '20090-003' }
const etiqueta: NuevaEtiqueta = { servicio: 1, remitente, destinatario, productos: [{ nombre: 'Camiseta', cantidad: 2, valor: 4990 }], volumenes: [{ alto: 5, ancho: 20, largo: 30, peso: 0.6 }] }

describe('adaptador Melhor Envio', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('seguridad: ambiente explícito, correo técnico, token vencido y dirección de prueba solo local', () => {
    expect(() => configMelhorEnvio({ MELHOR_ENVIO_TOKEN: 'x', MELHOR_ENVIO_CONTACTO: 'a@b.cl' })).toThrow(/falta MELHOR_ENVIO_AMBIENTE/)
    expect(() => configMelhorEnvio({ MELHOR_ENVIO_AMBIENTE: 'producción', MELHOR_ENVIO_TOKEN: 'x', MELHOR_ENVIO_CONTACTO: 'a@b.cl' })).toThrow(/sin tildes/)
    expect(() => configMelhorEnvio({ MELHOR_ENVIO_AMBIENTE: 'sandbox', MELHOR_ENVIO_TOKEN: 'x' })).toThrow(/MELHOR_ENVIO_CONTACTO/)
    const jwt = (exp: number) => `e30.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.firma`
    const vencido = jwt(Math.floor(Date.now() / 1000) - 60)
    const e = (() => { try { configMelhorEnvio({ MELHOR_ENVIO_AMBIENTE: 'sandbox', MELHOR_ENVIO_TOKEN: vencido, MELHOR_ENVIO_CONTACTO: 'a@b.cl' }) } catch (x) { return String(x) } })()
    expect(e).toMatch(/ya venció/)
    expect(e).not.toContain(vencido)
    expect(configMelhorEnvio({ MELHOR_ENVIO_AMBIENTE: 'sandbox', MELHOR_ENVIO_TOKEN: jwt(Math.floor(Date.now() / 1000) + 3600), MELHOR_ENVIO_CONTACTO: 'a@b.cl' }).url).toBe('https://sandbox.melhorenvio.com.br')
    expect(configMelhorEnvio({ ...CLAVES_FALSAS, MELHOR_ENVIO_AMBIENTE: 'produccion', MELHOR_ENVIO_URL: 'http://127.0.0.1:9' }).url).toBe('https://melhorenvio.com.br')
    expect(configMelhorEnvio({ ...CLAVES_FALSAS, MELHOR_ENVIO_URL: 'https://otro.example' }).url).toBe('https://sandbox.melhorenvio.com.br')
  })

  it('cotiza con token y User-Agent «app (correo)»; precio de la cuenta en centavos; omite los no disponibles', async () => {
    const r = await cotizarEnvio({ desde: '01001-000', hasta: '20090003', productos: [{ id: 'camiseta', ancho: 20, alto: 5, largo: 30, peso: 0.3, valor: 4990, cantidad: 2 }] }, f.env)
    expect(r).toEqual([
      { servicio: 1, nombre: 'PAC', empresa: 'Correios', precio: 3779, dias: 9, pruebas: true },
      { servicio: 2, nombre: 'SEDEX', empresa: 'Correios', precio: 5810, dias: 4, pruebas: true },
    ])
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/api/v2/me/shipment/calculate')
    expect(ll.h.authorization).toBe(`Bearer ${CLAVES_FALSAS.MELHOR_ENVIO_TOKEN}`)
    expect(ll.h['user-agent']).toBe('app-hecha-con-puzel (tecnico@mi-tienda.com.br)')
    expect(ll.cuerpo).toEqual({ from: { postal_code: '01001000' }, to: { postal_code: '20090003' }, products: [{ id: 'camiseta', width: 20, height: 5, length: 30, weight: 0.3, insurance_value: 49.9, quantity: 2 }] })
  })

  it('compra la etiqueta (carrito → pago → generar), la imprime y la sigue', async () => {
    const e = await comprarEtiqueta(etiqueta, f.env)
    expect(e).toMatchObject({ estado: 'released', generada: true, pruebas: true, protocolo: expect.stringMatching(/^ORD-/) })
    const carrito = s.llamadas.find((l) => l.ruta === '/api/v2/me/cart')!.cuerpo as Record<string, any>
    expect(carrito.from).toMatchObject({ document: '', company_document: '11222333000181', postal_code: '01001000', state_abbr: 'SP', country_id: 'BR' })
    expect(carrito.to).toMatchObject({ document: '52998224725', company_document: '', state_abbr: 'RJ' })
    expect(carrito.options).toEqual({ insurance_value: 99.8, receipt: false, own_hand: false, reverse: false, non_commercial: true })
    expect(carrito.products).toEqual([{ name: 'Camiseta', quantity: 2, unitary_value: 49.9 }])
    expect(await imprimirEtiquetas([e.id], {}, f.env)).toEqual({ url: 'https://sandbox.melhorenvio.com.br/imprimir/ixQLaqqjmb2E' })
    expect(s.llamadas.at(-1)!.cuerpo).toEqual({ mode: 'private', orders: [e.id] })
    expect((await seguirEnvios([e.id], f.env))[e.id]).toEqual({ estado: 'released', codigo: null, protocolo: e.protocolo, entregado: null })
    f.avanzar(e.id, 'posted')
    expect((await seguirEnvios([e.id], f.env))[e.id]).toMatchObject({ estado: 'posted', codigo: 'AA123456789BR' })
    // pagar otra vez la misma etiqueta no cobra dos veces: Melhor Envio responde que ya está pagada
    await expect(pagarEtiquetas([e.id], f.env)).rejects.toThrow(/já foram pagos/)
  })

  it('seguridad: imprimir solo acepta https de melhorenvio.com.br', async () => {
    const e = await comprarEtiqueta(etiqueta, f.env)
    const antes = f.estado.urlImprimir
    try {
      f.estado.urlImprimir = 'https://melhorenvio.com.br/imprimir/sGdh1uKt4hbS'
      expect((await imprimirEtiquetas([e.id], { publica: true }, f.env)).url).toBe('https://melhorenvio.com.br/imprimir/sGdh1uKt4hbS')
      for (const mala of ['http://melhorenvio.com.br/imprimir/x', 'https://melhorenvio.com.br.otro.com/imprimir/x', 'https://otro.com/melhorenvio.com.br', 'https://x@melhorenvio.com.br/imprimir', 'https://melhorenvio.com.br:8443/imprimir', 'javascript:alert(1)', 'https://evilmelhorenvio.com.br/x']) {
        f.estado.urlImprimir = mala
        await expect(imprimirEtiquetas([e.id], {}, f.env), mala).rejects.toThrow(/dirección/)
      }
    } finally {
      f.estado.urlImprimir = antes
    }
  })

  it('con nota fiscal no va como «no comercial»', async () => {
    await agregarAlCarrito({ ...etiqueta, notaFiscal: '3'.repeat(44), valorDeclarado: 5000 }, f.env)
    expect((s.llamadas.at(-1)!.cuerpo as { options: unknown }).options).toEqual({ insurance_value: 50, receipt: false, own_hand: false, reverse: false, non_commercial: false, invoice: { key: '3'.repeat(44) } })
  })

  it('avisos: firma HMAC-SHA256 en base64 comparada en tiempo constante, y una sola vez', async () => {
    const e = await comprarEtiqueta(etiqueta, f.env)
    const ev = f.avanzar(e.id, 'delivered')
    const a = verificarAviso(ev.crudo, ev.firma, f.env)
    expect(a).toMatchObject({ tipo: 'order.delivered', etiqueta: e.id, estado: 'delivered', codigo: 'AA123456789BR' })
    expect(primeraVez(a.clave)).toBe(true)
    expect(primeraVez(a.clave)).toBe(false)
    expect(() => verificarAviso(ev.crudo.replace('delivered', 'canceled'), ev.firma, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(ev.crudo, createHmac('sha256', 'otro').update(ev.crudo).digest('base64'), f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(ev.crudo, undefined, f.env)).toThrow(/no calza/)
    expect(() => verificarAviso(ev.crudo, ev.firma, { ...f.env, MELHOR_ENVIO_SECRETO: '' })).toThrow(/falta MELHOR_ENVIO_SECRETO/)
    expect(verificarAviso(Buffer.from(ev.crudo), [ev.firma], f.env).etiqueta).toBe(e.id)
  })

  it('validaciones y errores sin mostrar el token', async () => {
    const n = s.llamadas.length
    await expect(cotizarEnvio({ desde: '0100100', hasta: '20090003', productos: [] }, f.env)).rejects.toThrow(/productos/)
    await expect(cotizarEnvio({ desde: '0100100', hasta: '20090003', productos: [{ id: 'x', ancho: 1, alto: 1, largo: 1, peso: 1, valor: 1, cantidad: 1 }] }, f.env)).rejects.toThrow(/8 números/)
    await expect(cotizarEnvio({ desde: '01001000', hasta: '20090003', productos: [{ id: 'x', ancho: 1.5, alto: 1, largo: 1, peso: 1, valor: 1, cantidad: 1 }] }, f.env)).rejects.toThrow(/ancho/)
    await expect(agregarAlCarrito({ ...etiqueta, destinatario: { ...destinatario, documento: '123' } }, f.env)).rejects.toThrow(/CPF/)
    await expect(seguirEnvios(['../../otra'], f.env)).rejects.toThrow(/formato/)
    expect(s.llamadas.length).toBe(n)
    const e = await cotizarEnvio({ desde: '01001000', hasta: '20090003', productos: [{ id: 'x', ancho: 1, alto: 1, largo: 1, peso: 1, valor: 1, cantidad: 1 }] }, { ...f.env, MELHOR_ENVIO_TOKEN: 'token-equivocado' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó MELHOR_ENVIO_TOKEN/)
    expect(String(e)).not.toContain('token-equivocado')
    await expect(agregarAlCarrito({ ...etiqueta, volumenes: [] }, f.env)).rejects.toThrow(/caja/)
    s.modo.api = 'falla'
    await expect(seguirEnvios(['164ad792-66db-4ea2-b234-75e632465b53'], f.env)).rejects.toThrow(/503/)
    s.modo.api = 'normal'
  })
})
