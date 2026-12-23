import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ConEstado, Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { crearNegocio, direccion, type ErrorHubSpot, guardarContacto, listarEmbudos } from './modulo'

const falla = (p: Promise<unknown>) => p.then(() => { throw new Error('no falló') }, (e: ErrorHubSpot) => e)

describe('adaptador HubSpot', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterEach(() => {
    f.estado.responder = null
    delete s.modo.crm
  })
  afterAll(() => s.cerrar())

  it('crea el contacto con la llave en la cabecera y el correo en minúsculas', async () => {
    const r = await guardarContacto({ correo: ' Ana@Ejemplo.CL ', nombre: 'Ana', telefono: '+56 9 1111 1111', otros: { city: 'Valparaíso' } }, {}, f.env)
    expect(r).toEqual({ id: expect.any(String), nuevo: true })
    expect(f.contactos.get('ana@ejemplo.cl')!.properties).toEqual({ email: 'ana@ejemplo.cl', firstname: 'Ana', phone: '+56 9 1111 1111', city: 'Valparaíso' })
    expect(s.llamadas.at(-1)!.h.authorization).toBe(`Bearer ${f.env.HUBSPOT_LLAVE}`)
  })
  it('si ya existe no lo repite y no pisa sus datos: solo completa lo vacío', async () => {
    const r = await guardarContacto({ correo: 'ana@ejemplo.cl', nombre: 'Otra persona', telefono: '000', apellido: 'Rojas' }, {}, f.env)
    expect(r.nuevo).toBe(false)
    expect(f.contactos.size).toBe(1)
    expect(f.contactos.get('ana@ejemplo.cl')!.properties).toMatchObject({ firstname: 'Ana', phone: '+56 9 1111 1111', lastname: 'Rojas' })
    const n = s.llamadas.length
    await guardarContacto({ correo: 'ana@ejemplo.cl', nombre: 'Otra' }, {}, f.env)
    expect(s.llamadas.slice(n).map((l) => l.metodo)).toEqual(['GET'])
  })
  it('con reemplazar cambia lo que se manda y nada más', async () => {
    await guardarContacto({ correo: 'ana@ejemplo.cl', telefono: '222' }, { reemplazar: true }, f.env)
    expect(f.contactos.get('ana@ejemplo.cl')!.properties).toMatchObject({ firstname: 'Ana', phone: '222', lastname: 'Rojas' })
  })
  it('un correo con signos raros no se sale de su lugar en la dirección', async () => {
    await guardarContacto({ correo: 'a+b/../x?y=1@ejemplo.cl', nombre: 'Raro' }, {}, f.env)
    expect(f.contactos.get('a+b/../x?y=1@ejemplo.cl')!.properties.firstname).toBe('Raro')
  })
  it('dos envíos a la vez del mismo formulario crean un solo contacto', async () => {
    const rs = await Promise.all([1, 2, 3].map(() => guardarContacto({ correo: 'doble@ejemplo.cl', nombre: 'Doble' }, {}, f.env)))
    expect(rs.filter((r) => r.nuevo)).toHaveLength(1)
    expect(new Set(rs.map((r) => r.id)).size).toBe(1)
  })
  it('si otro lo crea justo en ese momento (409), usa ese', async () => {
    f.estado.colarse = () => void f.guardar({ email: 'luis@ejemplo.cl', firstname: 'Luis' })
    const r = await guardarContacto({ correo: 'luis@ejemplo.cl', nombre: 'Pedro', apellido: 'Soto' }, {}, f.env)
    expect(r.nuevo).toBe(false)
    expect(f.contactos.get('luis@ejemplo.cl')!.properties).toMatchObject({ firstname: 'Luis', lastname: 'Soto' })
  })
  it('lista los embudos en orden y crea el negocio en la primera etapa, unido al contacto', async () => {
    expect(await listarEmbudos(f.env)).toEqual([{ id: 'default', nombre: 'Ventas', etapas: [{ id: 'nuevo', nombre: 'Nuevo' }, { id: 'cerrado', nombre: 'Cerrado' }] }, { id: 'otro', nombre: 'Mayoristas', etapas: [{ id: 'm1', nombre: 'Contacto' }] }])
    const r = await crearNegocio({ nombre: 'Pedido 1', monto: 25000, contactoId: '101' }, f.env)
    expect(f.negocios.at(-1)).toMatchObject({ id: r.id, properties: { dealname: 'Pedido 1', amount: '25000', pipeline: 'default', dealstage: 'nuevo' }, associations: [{ to: { id: '101' }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 3 }] }] })
    await crearNegocio({ nombre: 'Pedido 2', embudo: 'otro' }, f.env)
    expect(f.negocios.at(-1)!.properties).toMatchObject({ pipeline: 'otro', dealstage: 'm1' })
    await expect(crearNegocio({ nombre: 'x', embudo: 'nada' }, f.env)).rejects.toThrow(/no encontré ese embudo/)
  })
  it('si se cae: el contacto se puede reintentar; el negocio avisa que puede haber quedado creado', async () => {
    s.modo.crm = 'falla'
    expect(await falla(guardarContacto({ correo: 'x@ejemplo.cl' }, {}, f.env))).toMatchObject({ reintentar: true })
    const e = await falla(crearNegocio({ nombre: 'x', embudo: 'default', etapa: 'nuevo' }, f.env))
    expect(e.reintentar).toBe(false)
    expect(e.message).toMatch(/búscalo en HubSpot antes de repetir/)
    s.modo.crm = 'basura'
    expect(await falla(guardarContacto({ correo: 'x@ejemplo.cl' }, {}, f.env))).toMatchObject({ reintentar: true })
    expect(await falla(guardarContacto({ correo: 'x@ejemplo.cl' }, {}, { ...f.env, HUBSPOT_URL: 'http://127.0.0.1:1' }))).toMatchObject({ reintentar: true, message: expect.stringMatching(/no contestó/) })
  })
  it('explica los errores sin mostrar la llave', async () => {
    const e = await falla(guardarContacto({ correo: 'x@ejemplo.cl' }, {}, { ...f.env, HUBSPOT_LLAVE: 'pat-mala-123' }))
    expect(e.message).toMatch(/no aceptó la llave/)
    expect(e.message).not.toContain('pat-mala-123')
    expect(e.reintentar).toBe(false)
    f.estado.responder = new ConEstado(403, { status: 'error', category: 'MISSING_SCOPES', message: 'x' })
    expect((await falla(guardarContacto({ correo: 'x@ejemplo.cl' }, {}, f.env))).message).toMatch(/falta un permiso/)
    f.estado.responder = new ConEstado(429, { status: 'error', errorType: 'RATE_LIMIT', message: 'x' })
    expect(await falla(crearNegocio({ nombre: 'x', etapa: 'nuevo' }, f.env))).toMatchObject({ reintentar: true, message: expect.stringMatching(/límite/) })
    f.estado.responder = null
    expect((await falla(guardarContacto({ correo: 'z@ejemplo.cl', otros: { no_existe: 'x' } }, {}, f.env))).message).toMatch(/no calza.*no_existe/)
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    for (const correo of ['', 'ana', 'a@b', 'a b@c.cl', 'a@b.cl,c@d.cl']) await expect(guardarContacto({ correo }, {}, f.env), correo).rejects.toThrow(/correo/)
    await expect(guardarContacto({ correo: 'a@b.cl', nombre: 'x'.repeat(251) }, {}, f.env)).rejects.toThrow(/hasta 250/)
    await expect(guardarContacto({ correo: 'a@b.cl', otros: { email: 'otro@b.cl' } }, {}, f.env)).rejects.toThrow(/nombre interno/)
    await expect(guardarContacto({ correo: 'a@b.cl', otros: { 'city,email': 'x' } }, {}, f.env)).rejects.toThrow(/nombre interno/)
    await expect(crearNegocio({ nombre: '' }, f.env)).rejects.toThrow(/necesita un nombre/)
    await expect(crearNegocio({ nombre: 'x', monto: NaN }, f.env)).rejects.toThrow(/monto/)
    await expect(crearNegocio({ nombre: 'x', contactoId: '1/2' }, f.env)).rejects.toThrow(/contactoId/)
    await expect(guardarContacto({ correo: 'a@b.cl' }, {}, { ...f.env, HUBSPOT_LLAVE: '' })).rejects.toThrow(/falta HUBSPOT_LLAVE/)
    expect(s.llamadas.length).toBe(n)
  })
  it('no manda la llave a otra dirección', () => {
    expect(direccion({})).toBe('https://api.hubapi.com')
    for (const u of ['https://otro.example', 'http://127.0.0.1.otro.example:80', 'http://localhost@otro.example']) expect(direccion({ HUBSPOT_URL: u })).toBe('https://api.hubapi.com')
  })
})
