import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { calcularRuta, direcciones, geocodificar } from './modulo'

describe('adaptador Google Maps', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('geocodifica una dirección con la clave, el idioma y la región', async () => {
    const r = await geocodificar('Av. Providencia 1234, Santiago', { region: 'CL' }, f.env)
    expect(r).toEqual([{ direccion: 'Av. Providencia 1234, 7500000 Providencia, Región Metropolitana, Chile', lat: -33.4263, lng: -70.6175, lugarId: 'ChIJ-falso-providencia' }])
    const q = new URLSearchParams(s.llamadas.at(-1)!.ruta.split('?')[1])
    expect(Object.fromEntries(q)).toEqual({ address: 'Av. Providencia 1234, Santiago', language: 'es', key: f.env.GOOGLE_MAPS_CLAVE, region: 'cl' })
    expect(await geocodificar('Calle que no existe 999', {}, f.env)).toEqual([])
  })
  it('calcula distancia y tiempo con la clave y la lista de campos en las cabeceras', async () => {
    const r = await calcularRuta('Plaza de Armas, Santiago', { lat: -33.4263, lng: -70.6175 }, {}, f.env)
    expect(r).toEqual({ metros: 5230, segundos: 905 })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/directions/v2:computeRoutes')
    expect(ll.h['x-goog-api-key']).toBe(f.env.GOOGLE_MAPS_CLAVE)
    expect(ll.h['x-goog-fieldmask']).toBe('routes.distanceMeters,routes.duration')
    expect(ll.ruta).not.toContain('key=')
    expect(ll.cuerpo).toEqual({ origin: { address: 'Plaza de Armas, Santiago' }, destination: { location: { latLng: { latitude: -33.4263, longitude: -70.6175 } } }, travelMode: 'DRIVE', languageCode: 'es', units: 'METRIC' })
  })
  it('con tráfico pide TRAFFIC_AWARE (Pro, más caro); a pie usa WALK', async () => {
    expect(await calcularRuta('A', 'B', { conTrafico: true }, f.env)).toEqual({ metros: 5230, segundos: 1120 })
    expect((s.llamadas.at(-1)!.cuerpo as { routingPreference?: string }).routingPreference).toBe('TRAFFIC_AWARE')
    expect(await calcularRuta('A', 'B', { modo: 'a_pie' }, f.env)).toEqual({ metros: 4100, segundos: 3120 })
    expect((s.llamadas.at(-1)!.cuerpo as { routingPreference?: string }).routingPreference).toBeUndefined()
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    await expect(geocodificar('  ', {}, f.env)).rejects.toThrow(/escribe una dirección/)
    await expect(geocodificar('x', { region: 'chile' }, f.env)).rejects.toThrow(/dos letras/)
    await expect(calcularRuta('A', { lat: 200, lng: 0 }, {}, f.env)).rejects.toThrow(/destino/)
    await expect(calcularRuta('', 'B', {}, f.env)).rejects.toThrow(/origen/)
    await expect(calcularRuta('A', 'B', { modo: 'avion' as never }, f.env)).rejects.toThrow(/modo/)
    await expect(calcularRuta('A', 'B', { modo: 'a_pie', conTrafico: true }, f.env)).rejects.toThrow(/solo se calcula en auto/)
    await expect(calcularRuta('A', 'B', {}, {})).rejects.toThrow(/falta GOOGLE_MAPS_CLAVE/)
    await expect(geocodificar('x', {}, { GOOGLE_MAPS_CLAVE: 'con espacios no' })).rejects.toThrow(/no se ve bien/)
    expect(s.llamadas.length).toBe(n)
  })
  it('explica los errores de Google sin mostrar la clave', async () => {
    const mala = 'AIzaClaveQueNoSirve_000000000000000'
    const e1 = (await geocodificar('Plaza de Armas, Santiago', {}, { ...f.env, GOOGLE_MAPS_CLAVE: mala }).catch((x: Error) => x)) as Error
    expect(e1.message).toMatch(/no aceptó la clave para Geocoding/)
    expect(e1.message).not.toContain(mala)
    const e2 = (await calcularRuta('A', 'B', {}, { ...f.env, GOOGLE_MAPS_CLAVE: mala }).catch((x: Error) => x)) as Error
    expect(e2.message).toMatch(/no aceptó la clave para Routes/)
    expect(e2.message).not.toContain(mala)
    f.estado.apiApagada = true
    await expect(calcularRuta('A', 'B', {}, f.env)).rejects.toThrow(/no está activada/)
    f.estado.apiApagada = false
    f.estado.limite = true
    await expect(geocodificar('Plaza de Armas, Santiago', {}, f.env)).rejects.toThrow(/límite/)
    await expect(calcularRuta('A', 'B', {}, f.env)).rejects.toThrow(/límite/)
    f.estado.limite = false
    f.estado.sinCamino = true
    await expect(calcularRuta('A', 'B', {}, f.env)).rejects.toThrow(/no hay camino/)
    f.estado.sinCamino = false
  })
  it('no manda la clave a otra dirección: GOOGLE_MAPS_URL solo vale en este computador', () => {
    const real = { geocodificar: 'https://maps.googleapis.com', rutas: 'https://routes.googleapis.com' }
    expect(direcciones({})).toEqual(real)
    expect(direcciones({ GOOGLE_MAPS_URL: 'https://otro.example' })).toEqual(real)
    expect(direcciones({ GOOGLE_MAPS_URL: 'http://localhost.otro.example:80' })).toEqual(real)
    expect(direcciones({ GOOGLE_MAPS_URL: 'http://127.0.0.1:9999' })).toEqual({ geocodificar: 'http://127.0.0.1:9999', rutas: 'http://127.0.0.1:9999' })
  })
  it('si Google se cae o responde basura, avisa sin colgarse ni mostrar la clave', async () => {
    s.modo.maps = 'falla'
    const e = (await geocodificar('Plaza de Armas, Santiago', {}, f.env).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/problema \(503\)/)
    expect(e.message).not.toContain(f.env.GOOGLE_MAPS_CLAVE)
    s.modo.maps = 'basura'
    await expect(geocodificar('Plaza de Armas, Santiago', {}, f.env)).rejects.toThrow(/respuesta inesperada/)
    delete s.modo.maps
    s.modo['directions'] = 'falla'
    await expect(calcularRuta('A', 'B', {}, f.env)).rejects.toThrow(/problema \(503\)/)
    delete s.modo['directions']
  })
})
