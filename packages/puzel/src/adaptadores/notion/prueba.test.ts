import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { BASE_ID, FUENTE_ID, montarFalso, TOKEN_FALSO } from './falso'
import { casilla, consultar, crearPagina, fecha, fuenteDeDatos, idDe, numero, opcion, texto, titulo } from './modulo'

describe('adaptador Notion', () => {
  const s = new Servicios()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s)
  })
  afterAll(() => s.cerrar())

  it('saca el id del enlace de la base y encuentra su fuente de datos', async () => {
    expect(idDe(f.env.NOTION_BASE_ID)).toBe(BASE_ID)
    expect(idDe(BASE_ID.replace(/-/g, '').toUpperCase())).toBe(BASE_ID)
    expect(idDe('https://www.notion.so/sin-id')).toBeNull()
    expect(await fuenteDeDatos(f.env)).toBe(FUENTE_ID)
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe(`/v1/databases/${BASE_ID}`)
    expect(ll.h.authorization).toBe(`Bearer ${TOKEN_FALSO}`)
    expect(ll.h['notion-version']).toBe('2026-03-11')
  })
  it('crea una fila con el formato de Notion y la vuelve a leer con filtro', async () => {
    const p = await crearPagina({ Nombre: titulo('Pedido #12'), Nota: texto('Sin cebolla'), Monto: numero(15990), Estado: opcion('Nuevo'), Pagado: casilla(true), Fecha: fecha('2026-12-21') }, f.env)
    expect(p.url).toMatch(/^https:\/\/www\.notion\.so\//)
    expect(s.llamadas.at(-1)!.cuerpo).toMatchObject({ parent: { type: 'data_source_id', data_source_id: FUENTE_ID }, properties: { Nombre: { title: [{ type: 'text', text: { content: 'Pedido #12' } }] }, Monto: { number: 15990 }, Estado: { select: { name: 'Nuevo' } } } })
    await crearPagina({ Nombre: titulo('Pedido #13'), Estado: opcion('Entregado') }, f.env)
    const r = await consultar({ filtro: { property: 'Estado', select: { equals: 'Nuevo' } } }, f.env)
    expect(r.siguiente).toBeNull()
    expect(r.paginas).toHaveLength(1)
    expect(r.paginas[0]!.propiedades).toEqual({ Nombre: 'Pedido #12', Nota: 'Sin cebolla', Monto: 15990, Estado: 'Nuevo', Pagado: true, Fecha: '2026-12-21' })
  })
  it('lee por páginas con el cursor', async () => {
    const a = await consultar({ cantidad: 1 }, f.env)
    expect(a.paginas).toHaveLength(1)
    expect(a.siguiente).toBeTruthy()
    expect((s.llamadas.at(-1)!.cuerpo as { page_size: number }).page_size).toBe(1)
    const b = await consultar({ cantidad: 1, cursor: a.siguiente! }, f.env)
    expect(b.paginas[0]!.id).not.toBe(a.paginas[0]!.id)
    expect(b.siguiente).toBeNull()
  })
  it('valida antes de llamar', async () => {
    await expect(crearPagina({ Nombre: titulo('x') }, {})).rejects.toThrow(/NOTION_TOKEN/)
    await expect(fuenteDeDatos({ NOTION_TOKEN: TOKEN_FALSO })).rejects.toThrow(/NOTION_BASE_ID/)
    await expect(fuenteDeDatos({ NOTION_TOKEN: TOKEN_FALSO, NOTION_BASE_ID: '../../users' })).rejects.toThrow(/32 letras/)
    await expect(crearPagina({}, f.env)).rejects.toThrow(/al menos una columna/)
    await expect(consultar({ cantidad: 101 }, f.env)).rejects.toThrow(/1 a 100/)
    await expect(consultar({ cursor: '../x' }, f.env)).rejects.toThrow(/cursor/)
    expect(() => titulo('x'.repeat(2001))).toThrow(/2000/)
    expect(() => numero(Number.NaN)).toThrow(/número/)
    expect(() => opcion('x'.repeat(101))).toThrow(/100/)
    expect(() => fecha('21/12/2026')).toThrow(/2026-12-21/)
  })
  it('explica los errores de Notion sin mostrar el token', async () => {
    const e = (await consultar({}, { ...f.env, NOTION_TOKEN: 'ntn_otro_que_no_calza', NOTION_FUENTE_ID: FUENTE_ID }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/401/)
    expect(e.message).not.toContain('ntn_otro')
    await expect(fuenteDeDatos({ ...f.env, NOTION_BASE_ID: 'ffffffffffffffffffffffffffffffff' })).rejects.toThrow(/comparte la base/)
    await expect(crearPagina({ Monto: numero(1) }, f.env)).rejects.toThrow(/validation_error/)
    f.estado.limite = true
    await expect(consultar({}, f.env)).rejects.toThrow(/3 por segundo/)
    f.estado.limite = false
    s.modo.v1 = 'falla'
    await expect(consultar({}, f.env)).rejects.toThrow(/503/)
    s.modo.v1 = 'normal'
  })
  it('si la base tiene varias fuentes, pide NOTION_FUENTE_ID', async () => {
    const otra = new Servicios()
    await otra.abrir()
    try {
      const g = montarFalso(otra)
      g.estado.varias = true
      await expect(fuenteDeDatos(g.env)).rejects.toThrow(/NOTION_FUENTE_ID/)
      expect(await fuenteDeDatos({ ...g.env, NOTION_FUENTE_ID: FUENTE_ID })).toBe(FUENTE_ID)
    } finally {
      otra.cerrar()
    }
  })
})
