import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { TOKEN_FALSO, montarFalso } from './falso'
import { configEnvia, cotizar, crearEtiqueta, rastrear } from './modulo'

describe('adaptador Envia.com', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())
  const origen = { nombre: 'Bodega MX', telefono: '+52 8180000000', calle: 'Av. Benito Juárez', numero: '1500', ciudad: 'Monterrey', estado: 'NL', pais: 'MX', cp: '64060' }
  const destino = { nombre: 'Luis Pérez', telefono: '+52 5511111111', calle: 'Insurgentes Sur', numero: '1602', ciudad: 'Ciudad de México', estado: 'CX', pais: 'MX', cp: '03100' }
  const paquetes = [{ contenido: 'Poleras', peso: 2.5, largo: 30, ancho: 20, alto: 10, valor: 1200 }]

  it('seguridad: el ambiente es obligatorio y explícito; la dirección local nunca en producción', () => {
    expect(() => configEnvia({ ENVIA_TOKEN: TOKEN_FALSO })).toThrow(/ENVIA_AMBIENTE/)
    expect(() => configEnvia({ ENVIA_AMBIENTE: 'sandbox', ENVIA_TOKEN: TOKEN_FALSO })).toThrow(/sin tildes/)
    expect(() => configEnvia({ ENVIA_AMBIENTE: 'pruebas' })).toThrow(/ENVIA_TOKEN/)
    expect(() => configEnvia({ ENVIA_AMBIENTE: 'pruebas', ENVIA_TOKEN: 'corto' })).toThrow(/no parece/)
    expect(configEnvia({ ENVIA_AMBIENTE: 'pruebas', ENVIA_TOKEN: TOKEN_FALSO }).url).toBe('https://api-test.envia.com')
    expect(configEnvia({ ENVIA_AMBIENTE: 'produccion', ENVIA_TOKEN: TOKEN_FALSO, ENVIA_URL: 'http://127.0.0.1:9' }).url).toBe('https://api.envia.com')
    expect(configEnvia({ ENVIA_AMBIENTE: 'pruebas', ENVIA_TOKEN: TOKEN_FALSO, ENVIA_URL: 'https://otro.example' }).url).toBe('https://api-test.envia.com')
  })

  it('cotiza con varias paqueterías, ordena por precio y dice cuáles no cotizaron', async () => {
    const c = await cotizar({ origen: { ...origen, numero: undefined }, destino, paquetes, paqueterias: ['dhl', 'estafeta', 'noexiste'] }, f.env)
    expect(c.pruebas).toBe(true)
    expect(c.opciones.map((o) => [o.paqueteria, o.servicio, o.precio])).toEqual([['estafeta', 'express', 299], ['dhl', 'ground_od', 314.41], ['dhl', 'ground', 375.44]])
    expect(c.opciones[1]).toMatchObject({ dejarEnSucursal: true, descripcion: 'DHL Economy Ocurre - Domicilio', moneda: 'MXN', demora: '2-4 días' })
    expect(c.sinCotizar).toEqual([{ paqueteria: 'noexiste', motivo: expect.stringMatching(/1101.*not supported/) }])
    const ll = s.llamadas.filter((x) => x.ruta === '/ship/rate/').at(-1)!
    expect(ll.h.authorization).toBe(`Bearer ${TOKEN_FALSO}`)
    expect(ll.cuerpo).toMatchObject({ origin: { name: 'Bodega MX', postalCode: '64060', country: 'MX' }, packages: [{ type: 'box', content: 'Poleras', amount: 1, declaredValue: 1200, weightUnit: 'KG', lengthUnit: 'CM', weight: 2.5, dimensions: { length: 30, width: 20, height: 10 } }], shipment: { type: 1 } })
    expect((ll.cuerpo as { origin: Record<string, unknown> }).origin.number).toBeUndefined()
  })

  it('compra la guía (una sola vez por llave) y la rastrea', async () => {
    const g = await crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: 'ground', llave: 'pedido-12' }, f.env)
    expect(g).toMatchObject({ paqueteria: 'dhl', servicio: 'ground', precio: 375.44, moneda: 'MXN', pruebas: true })
    expect(g.etiqueta).toMatch(/\.pdf$/)
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ shipment: { type: 1, carrier: 'dhl', service: 'ground' }, settings: { printFormat: 'PDF', printSize: 'STOCK_4X6' }, origin: { number: '1500' } })
    const antes = s.llamadas.length
    expect((await crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: 'ground', llave: 'pedido-12' }, f.env)).guia).toBe(g.guia)
    expect(s.llamadas.length).toBe(antes)
    expect(f.guias.size).toBe(1)
    const [r] = await rastrear([g.guia], f.env)
    expect(r).toMatchObject({ guia: g.guia, paqueteria: 'dhl', estado: 'Created', entregaEstimada: '2026-12-23 23:59:00', eventos: [{ descripcion: 'Shipment information received', lugar: 'Monterrey' }] })
  })

  it('los errores que llegan con HTTP 200 y meta: error se reconocen', async () => {
    await expect(crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: 'no_existe' }, f.env)).rejects.toThrow(/1101/)
    const c = await cotizar({ origen, destino: { ...destino, cp: '00000' }, paquetes, paqueterias: ['estafeta'] }, f.env)
    expect(c.opciones).toEqual([])
    expect(c.sinCotizar[0]!.motivo).toMatch(/1125.*cobertura/)
    // respuesta sin meta (excepción de Envia) al crear la guía: avisa que puede haberse creado
    s.modo.ship = 'basura'
    await expect(crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: 'ground' }, f.env)).rejects.toThrow(/revisa en tu panel/)
    s.modo.ship = 'falla'
    await expect(rastrear(['7000000001'], f.env)).rejects.toThrow(/503/)
    s.modo.ship = 'normal'
  })

  it('valida antes de llamar y no muestra el token', async () => {
    const antes = s.llamadas.length
    await expect(crearEtiqueta({ origen: { ...origen, numero: undefined }, destino, paquetes, paqueteria: 'dhl', servicio: 'ground' }, f.env)).rejects.toThrow(/número de la calle/)
    await expect(crearEtiqueta({ origen, destino, paquetes, paqueteria: 'DHL Express', servicio: 'ground' }, f.env)).rejects.toThrow(/minúsculas/)
    await expect(crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: 'ground', formato: 'pdf' as 'PDF' }, f.env)).rejects.toThrow(/mayúsculas/)
    await expect(cotizar({ origen, destino, paquetes: [{ ...paquetes[0]!, peso: 0 }], paqueterias: ['dhl'] }, f.env)).rejects.toThrow(/peso/)
    await expect(cotizar({ origen, destino: { ...destino, pais: 'México' }, paquetes, paqueterias: ['dhl'] }, f.env)).rejects.toThrow(/2 letras/)
    await expect(cotizar({ origen, destino, paquetes, paqueterias: [] }, f.env)).rejects.toThrow(/entre 1 y 10/)
    await expect(rastrear(['../x'], f.env)).rejects.toThrow(/números de guía/)
    expect(s.llamadas.length).toBe(antes)
    const e = await cotizar({ origen, destino, paquetes, paqueterias: ['dhl'] }, { ...f.env, ENVIA_TOKEN: 'otroTokenQueNoEs00000' }).catch((x: Error) => x)
    expect(String(e)).toMatch(/no aceptó ENVIA_TOKEN/)
    expect(String(e)).not.toContain('otroTokenQueNoEs00000')
  })
})
