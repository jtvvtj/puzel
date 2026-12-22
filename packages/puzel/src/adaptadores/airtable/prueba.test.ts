import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { montarFalso } from './falso'
import { crearRegistros, direccion, listarRegistros } from './modulo'

describe('adaptador Airtable', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('crea registros con el token en la cabecera y la forma de Airtable', async () => {
    const r = await crearRegistros('Pedidos', [{ Cliente: 'Ana', Producto: 'Pan amasado', Cantidad: 3 }], {}, f.env)
    expect(r).toHaveLength(1)
    expect(r[0]!.id).toMatch(/^rec/)
    expect(r[0]!.campos).toEqual({ Cliente: 'Ana', Producto: 'Pan amasado', Cantidad: 3 })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v0/${f.env.AIRTABLE_BASE_ID}/Pedidos`)
    expect(ll.h.authorization).toBe(`Bearer ${f.env.AIRTABLE_TOKEN}`)
    expect(ll.cuerpo).toEqual({ records: [{ fields: { Cliente: 'Ana', Producto: 'Pan amasado', Cantidad: 3 } }] })
  })
  it('manda de a 10 y espera entre pedidos para no pasar de 5 por segundo', async () => {
    const antes = f.estado.horas.length
    const filas = Array.from({ length: 25 }, (_, i) => ({ Cliente: `Cliente ${i}`, Cantidad: i }))
    const r = await crearRegistros('Pedidos', filas, {}, f.env)
    expect(r).toHaveLength(25)
    const lotes = s.llamadas.slice(-3).map((l) => (l.cuerpo as { records: unknown[] }).records.length)
    expect(lotes).toEqual([10, 10, 5])
    const horas = f.estado.horas.slice(antes)
    for (let i = 1; i < horas.length; i++) expect(horas[i]! - horas[i - 1]!).toBeGreaterThanOrEqual(195)
  })
  it('lista página por página hasta el máximo, con vista, fórmula, campos y orden', async () => {
    const todos = await listarRegistros('Pedidos', {}, f.env)
    expect(todos).toHaveLength(26)
    const pocos = await listarRegistros('Pedidos', { max: 3, campos: ['Cliente'] }, f.env)
    expect(pocos.map((x) => x.campos)).toEqual([{ Cliente: 'Ana' }, { Cliente: 'Cliente 0' }, { Cliente: 'Cliente 1' }])
    const filtro = await listarRegistros('Pedidos', { formula: "{Cliente} = 'Ana'", vista: 'Pendientes', orden: [{ campo: 'Cliente', direccion: 'desc' }] }, f.env)
    expect(filtro.map((x) => x.campos.Cliente)).toEqual(['Ana'])
    const q = new URLSearchParams(s.llamadas.at(-1)!.ruta.split('?')[1])
    expect(q.get('view')).toBe('Pendientes')
    expect(q.get('sort[0][field]')).toBe('Cliente')
    expect(q.get('sort[0][direction]')).toBe('desc')
  })
  it('con más de 100 registros sigue pidiendo con offset', async () => {
    const t = f.tablas.get('Pedidos')!
    const antes = t.length
    for (let i = 0; i < 230; i++) t.push({ id: `recMucho${i}`, createdTime: '2026-12-21T00:00:00.000Z', fields: { Cliente: `M${i}` } })
    const n = s.llamadas.length
    expect(await listarRegistros('Pedidos', {}, f.env)).toHaveLength(antes + 230)
    const gets = s.llamadas.slice(n)
    expect(gets).toHaveLength(3)
    expect(gets[1]!.ruta).toContain('offset=itr100')
    expect(await listarRegistros('Pedidos', { max: 150 }, f.env)).toHaveLength(150)
    t.splice(antes)
  })
  it('convertir = typecast; por defecto un dato que no calza se nota', async () => {
    await expect(crearRegistros('Pedidos', [{ Cliente: 'Luis', Cantidad: '4' }], {}, f.env)).rejects.toThrow(/no calza con la tabla/)
    const [r] = await crearRegistros('Pedidos', [{ Cliente: 'Luis', Cantidad: '4' }], { convertir: true }, f.env)
    expect(f.estado.ultimoTypecast).toBe(true)
    expect(r!.campos.Cantidad).toBe(4)
  })
  it('valida antes de llamar', async () => {
    const n = s.llamadas.length
    await expect(crearRegistros('Pedidos', [], {}, f.env)).rejects.toThrow(/entre 1 y 1.000/)
    await expect(crearRegistros('Pedidos', [{}], {}, f.env)).rejects.toThrow(/al menos un campo/)
    await expect(crearRegistros('Pedidos', [['x'] as never], {}, f.env)).rejects.toThrow(/objeto/)
    await expect(crearRegistros('', [{ a: 1 }], {}, f.env)).rejects.toThrow(/nombre de la tabla/)
    // «.» y «..» como tabla subirían de carpeta en la dirección de la API (/v0/<base>/..): se rechazan antes de llamar
    for (const t of ['.', '..', ' .. ', ' . ']) {
      await expect(listarRegistros(t, {}, f.env), t).rejects.toThrow(/nombre de la tabla/)
      await expect(crearRegistros(t, [{ a: 1 }], {}, f.env), t).rejects.toThrow(/nombre de la tabla/)
    }
    await expect(listarRegistros('Pedidos', { max: 0 }, f.env)).rejects.toThrow(/max/)
    await expect(listarRegistros('Pedidos', { orden: [{ campo: 'x', direccion: 'arriba' as never }] }, f.env)).rejects.toThrow(/orden/)
    await expect(listarRegistros('Pedidos', {}, { ...f.env, AIRTABLE_TOKEN: '' })).rejects.toThrow(/falta AIRTABLE_TOKEN/)
    await expect(listarRegistros('Pedidos', {}, { ...f.env, AIRTABLE_BASE_ID: 'mibase' })).rejects.toThrow(/AIRTABLE_BASE_ID no se ve bien/)
    expect(s.llamadas.length).toBe(n)
  })
  it('explica los errores de Airtable sin mostrar el token', async () => {
    const e = (await listarRegistros('Pedidos', {}, { ...f.env, AIRTABLE_TOKEN: 'patTokenQueNoSirve.123' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no aceptó el token/)
    expect(e.message).not.toContain('patTokenQueNoSirve')
    await expect(listarRegistros('NoExiste', {}, f.env)).rejects.toThrow(/no tiene permiso[^]*nombre de la tabla/)
    await expect(listarRegistros('Pedidos', {}, { ...f.env, AIRTABLE_BASE_ID: 'appOtraBase000000' })).rejects.toThrow(/no se encontró la base/)
    f.estado.limite = true
    await expect(crearRegistros('Pedidos', [{ Cliente: 'x' }], {}, f.env)).rejects.toThrow(/30 segundos/)
    f.estado.limite = false
  })
  it('no manda el token a otra dirección: AIRTABLE_URL solo vale en este computador', () => {
    expect(direccion({})).toBe('https://api.airtable.com')
    expect(direccion({ AIRTABLE_URL: 'https://otro.example' })).toBe('https://api.airtable.com')
    expect(direccion({ AIRTABLE_URL: 'http://127.0.0.1.otro.example:80' })).toBe('https://api.airtable.com')
    expect(direccion({ AIRTABLE_URL: 'http://localhost:9999' })).toBe('http://localhost:9999')
  })
  it('si Airtable se cae o responde basura, avisa sin colgarse', async () => {
    s.modo.v0 = 'falla'
    await expect(listarRegistros('Pedidos', {}, f.env)).rejects.toThrow(/problema \(503\)/)
    s.modo.v0 = 'basura'
    await expect(listarRegistros('Pedidos', {}, f.env)).rejects.toThrow(/respuesta inesperada/)
    delete s.modo.v0
  })
})
