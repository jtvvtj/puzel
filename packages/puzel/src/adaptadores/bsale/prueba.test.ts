import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { crearDocumento, listarProductos, verDocumento, verStock } from './modulo'

describe('adaptador Bsale', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('lista productos con el token en la cabecera access_token', async () => {
    const r = await listarProductos({ nombre: 'polera', limite: 10 }, f.env)
    expect(s.llamadas.at(-1)!.h.access_token).toBe(f.env.BSALE_ACCESS_TOKEN)
    expect(s.llamadas.at(-1)!.ruta).toBe('/v1/products.json?limit=10&offset=0&name=polera')
    expect(r.total).toBe(2)
    expect(r.productos[0]).toEqual({ id: 731, nombre: 'Polera roja', descripcion: 'Algodón', activo: true, controlaStock: true })
    expect((await listarProductos({}, f.env)).productos.find((p) => p.id === 733)?.activo).toBe(false)
  })
  it('stock de una variante por SKU: suma las sucursales, o una sola', async () => {
    expect(await verStock({ sku: 'POL-ROJA-M' }, f.env)).toMatchObject({ disponible: 13, real: 15, reservado: 2 })
    expect((await verStock({ sku: 'POL-ROJA-M' }, { ...f.env, BSALE_SUCURSAL: '2' })).disponible).toBe(5)
    expect(s.llamadas.at(-1)!.ruta).toContain('officeid=2')
  })
  it('crea un documento: producto por SKU y línea libre con IVA; el mismo idExterno no duplica', async () => {
    const d = await crearDocumento({ tipoDocumento: 1, declararSii: false, idExterno: 'pedido-12', detalles: [{ sku: 'POL-ROJA-M', cantidad: 1, precioNeto: 10916 }, { nombre: 'Despacho', cantidad: 1, precioNeto: 2513 }] }, f.env)
    expect(d).toMatchObject({ neto: 13429, iva: 2552, total: 15981, informadoSii: false })
    expect(d.pdf).toMatch(/\.pdf/)
    const c = s.llamadas.at(-1)!.cuerpo as { declareSii: number; salesId: string; emissionDate: number; details: unknown[] }
    expect(c).toMatchObject({ documentTypeId: 1, declareSii: 0, salesId: 'pedido-12' })
    expect(c.details).toEqual([{ code: 'POL-ROJA-M', netUnitValue: 10916, quantity: 1 }, { comment: 'Despacho', netUnitValue: 2513, quantity: 1, taxes: [{ code: 14, percentage: 19 }] }])
    // fecha de hoy a medianoche, en segundos (Bsale no quiere zona horaria)
    expect(c.emissionDate % 86_400).toBe(0)
    const otra = await crearDocumento({ tipoDocumento: 1, declararSii: false, idExterno: 'pedido-12', detalles: [{ sku: 'POL-ROJA-M', cantidad: 1, precioNeto: 10916 }] }, f.env)
    expect(otra.id).toBe(d.id)
    expect(f.docs).toHaveLength(1)
    expect((await verDocumento(d.id, f.env)).numero).toBe(d.numero)
  })
  it('valida antes de llamar', async () => {
    const antes = s.llamadas.length
    const linea = { sku: 'POL-ROJA-M', cantidad: 1, precioNeto: 10916 }
    await expect(crearDocumento({ tipoDocumento: 1, declararSii: false, detalles: [{ ...linea, precioNeto: 99.5 }] }, f.env)).rejects.toThrow(/sin decimales/)
    await expect(crearDocumento({ declararSii: false, detalles: [linea] }, f.env)).rejects.toThrow(/tipoDocumento o codigoSii/)
    await expect(crearDocumento({ tipoDocumento: 1, detalles: [linea] } as never, f.env)).rejects.toThrow(/declararSii/)
    await expect(crearDocumento({ tipoDocumento: 1, declararSii: false, detalles: [{ cantidad: 1, precioNeto: 100 }] }, f.env)).rejects.toThrow(/sku, variante o nombre/)
    await expect(crearDocumento({ tipoDocumento: 1, declararSii: false, detalles: [linea], cliente: { rut: '12.345.678-9' } }, f.env)).rejects.toThrow(/RUT/)
    await expect(verStock({ sku: 'a b' }, f.env)).rejects.toThrow(/SKU/)
    await expect(verStock({}, f.env)).rejects.toThrow(/uno solo/)
    await expect(listarProductos({ limite: 100 }, f.env)).rejects.toThrow(/1 a 50/)
    await expect(listarProductos({}, {})).rejects.toThrow(/BSALE_ACCESS_TOKEN/)
    expect(s.llamadas.length).toBe(antes)
  })
  it('reconoce los errores de Bsale: token malo y variante inválida', async () => {
    await expect(listarProductos({}, { ...f.env, BSALE_ACCESS_TOKEN: 'otro' })).rejects.toThrow(/no reconoce el token/)
    await expect(crearDocumento({ tipoDocumento: 1, declararSii: false, detalles: [{ sku: 'NO-EXISTE', cantidad: 1, precioNeto: 100 }] }, f.env)).rejects.toThrow(/invalid variant/)
  })
  it('si Bsale está caído lo dice', async () => {
    s.modo.v1 = 'falla'
    await expect(listarProductos({}, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })
})
