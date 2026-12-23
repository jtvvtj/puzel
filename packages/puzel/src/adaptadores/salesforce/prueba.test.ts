import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { direccion, type ErrorSalesforce, guardarProspecto } from './modulo'

const falla = (p: Promise<unknown>) => p.then(() => { throw new Error('no falló') }, (e: ErrorSalesforce) => e)

describe('adaptador Salesforce', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterEach(() => {
    f.estado.responder = null
    delete s.modo.services
  })
  afterAll(() => s.cerrar())

  it('crea el prospecto con un pase, que después reutiliza', async () => {
    const r = await guardarProspecto({ correo: 'Ana@Ejemplo.cl', apellido: 'Rojas', nombre: 'Ana', otros: { LeadSource: 'Web' } }, {}, f.env)
    expect(r).toEqual({ id: f.leads[0]!.Id, nuevo: true })
    expect(f.leads[0]).toMatchObject({ Email: 'ana@ejemplo.cl', LastName: 'Rojas', FirstName: 'Ana', Company: 'Sin empresa', LeadSource: 'Web' })
    await guardarProspecto({ correo: 'b@ejemplo.cl', apellido: 'B', empresa: 'Café B' }, {}, f.env)
    expect(f.leads[1]!.Company).toBe('Café B')
    expect(f.estado.pases).toBe(1)
  })
  it('si ya hay uno abierto no lo repite ni pisa sus datos; con reemplazar, sí los cambia', async () => {
    const r = await guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'Otra', telefono: '111' }, {}, f.env)
    expect(r).toEqual({ id: f.leads[0]!.Id, nuevo: false })
    expect(f.leads[0]).toMatchObject({ LastName: 'Rojas', Phone: '111' })
    await guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'Rojas Díaz' }, { reemplazar: true }, f.env)
    expect(f.leads[0]).toMatchObject({ LastName: 'Rojas Díaz', Phone: '111', Company: 'Sin empresa' })
    expect(f.leads).toHaveLength(2)
  })
  it('escribir un campo con otras mayúsculas no sirve para pisarlo', async () => {
    const antes = { ...f.leads[0]! }
    await guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'x', otros: { leadsource: 'Otro', city: 'Arica' } }, {}, f.env)
    expect(f.leads[0]).toMatchObject({ LeadSource: antes.LeadSource, LastName: antes.LastName, city: 'Arica' })
    expect(f.leads[0]).not.toHaveProperty('leadsource')
    await expect(guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'x', otros: { City: 'a', city: 'b' } }, {}, f.env)).rejects.toThrow(/no se puede mandar/)
  })
  it('dos envíos a la vez crean un solo prospecto', async () => {
    const rs = await Promise.all([1, 2, 3].map(() => guardarProspecto({ correo: 'doble@ejemplo.cl', apellido: 'D' }, {}, f.env)))
    expect(rs.filter((r) => r.nuevo)).toHaveLength(1)
  })
  it('una comilla en el correo no cambia la consulta', async () => {
    const n = f.leads.length
    const r = await guardarProspecto({ correo: "o'brien@ejemplo.cl", apellido: 'O' }, {}, f.env)
    expect(r.nuevo).toBe(true)
    expect((await guardarProspecto({ correo: "o'brien@ejemplo.cl", apellido: 'O' }, {}, f.env)).nuevo).toBe(false)
    const malo = await guardarProspecto({ correo: "x'or'1'='1@ejemplo.cl", apellido: 'X' }, {}, f.env)
    expect(malo.nuevo).toBe(true)
    expect(f.leads).toHaveLength(n + 2)
    await expect(guardarProspecto({ correo: "x\\'@ejemplo.cl", apellido: 'X' }, {}, f.env)).rejects.toThrow(/correo/)
  })
  it('si el pase venció, pide otro una sola vez', async () => {
    f.estado.pase = 'pase-2'
    const antes = f.estado.pases
    expect((await guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'R' }, {}, f.env)).nuevo).toBe(false)
    expect(f.estado.pases).toBe(antes + 1)
    f.estado.responder = f.err(401, 'INVALID_SESSION_ID')
    expect((await falla(guardarProspecto({ correo: 'ana@ejemplo.cl', apellido: 'R' }, {}, f.env))).message).toMatch(/no aceptó la sesión/)
    expect(f.estado.pases).toBe(antes + 2)
  })
  it('explica los errores sin mostrar el secreto', async () => {
    const e = await falla(guardarProspecto({ correo: 'a@b.cl', apellido: 'A' }, {}, { ...f.env, SALESFORCE_CLIENTE_SECRETO: 'malo-123' }))
    expect(e.message).toMatch(/no aceptó las claves \(invalid_client\)/)
    expect(e.message).not.toContain('malo-123')
    for (const [c, estado, dice, reintentar] of [['REQUEST_LIMIT_EXCEEDED', 403, /límite/, true], ['API_DISABLED_FOR_ORG', 403, /plan/, false], ['DUPLICATES_DETECTED', 400, /duplicados/, false], ['INSUFFICIENT_ACCESS_OR_READONLY', 403, /permiso/, false]] as const) {
      f.estado.responder = f.err(estado, c)
      expect(await falla(guardarProspecto({ correo: 'a@b.cl', apellido: 'A' }, {}, f.env)), c).toMatchObject({ message: expect.stringMatching(dice), reintentar, codigo: c })
    }
  })
  it('si se cae o responde basura, se puede reintentar', async () => {
    for (const modo of ['falla', 'basura'] as const) {
      s.modo.services = modo
      expect(await falla(guardarProspecto({ correo: 'a@b.cl', apellido: 'A' }, {}, f.env)), modo).toMatchObject({ reintentar: true })
    }
  })
  it('valida antes de llamar, y solo habla con Salesforce', async () => {
    const n = s.llamadas.length
    await expect(guardarProspecto({ correo: 'a', apellido: 'A' }, {}, f.env)).rejects.toThrow(/correo/)
    await expect(guardarProspecto({ correo: 'a@b.cl', apellido: ' ' }, {}, f.env)).rejects.toThrow(/apellido/)
    for (const k of ['Id', 'email', 'OwnerId', 'Name FROM Lead', 'a-b', 'lastname', 'PHONE', 'Company']) await expect(guardarProspecto({ correo: 'a@b.cl', apellido: 'A', otros: { [k]: 'x' } }, {}, f.env), k).rejects.toThrow(/no se puede mandar/)
    await expect(guardarProspecto({ correo: 'a@b.cl', apellido: 'A' }, {}, { ...f.env, SALESFORCE_CLIENTE_ID: '' })).rejects.toThrow(/faltan SALESFORCE_CLIENTE_ID/)
    expect(s.llamadas.length).toBe(n)
    expect(direccion({ SALESFORCE_URL: 'https://mi-empresa.my.salesforce.com/' })).toBe('https://mi-empresa.my.salesforce.com')
    expect(direccion({ SALESFORCE_URL: 'https://x--prueba.sandbox.my.salesforce.com' })).toMatch(/sandbox/)
    for (const u of ['https://otro.example', 'https://my.salesforce.com.otro.example', 'http://x.my.salesforce.com', 'https://a@x.my.salesforce.com']) expect(() => direccion({ SALESFORCE_URL: u }), u).toThrow(/my\.salesforce\.com/)
  })
})
