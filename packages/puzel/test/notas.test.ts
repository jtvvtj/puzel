import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { borrarNota, cambiarNota, crearNota, notasConDonde, notasDe, TOPES, ubicar } from '../src/notas'
import { servirTaller, Taller } from '../src/taller'

const app = () => {
  const raiz = mkdtempSync(join(tmpdir(), 'puzel-notas-'))
  const d = join(raiz, 'tienda')
  const pon = (f: string, t: string) => (mkdirSync(dirname(join(d, f)), { recursive: true }), writeFileSync(join(d, f), t))
  return { raiz, d, pon }
}

it('guarda notas ligadas a cada cosa, fuera de la carpeta de la app', () => {
  const { raiz, d, pon } = app()
  pon('src/carrito.tsx', 'uno\ndos\ntres\ncuatro\n')
  const a = crearNota(raiz, 'tienda', d, { texto: '  falta revisar este bug ', ligada: { tipo: 'archivo', ruta: 'src/carrito.tsx', desde: 2, hasta: 3, texto: 'mentira' } })
  expect(a).toMatchObject({ texto: 'falta revisar este bug', estado: 'pendiente', ligada: { tipo: 'archivo', ruta: 'src/carrito.tsx', desde: 2, hasta: 3, texto: 'dos\ntres' } })
  crearNota(raiz, 'tienda', d, { texto: 'el pago', ligada: { tipo: 'pieza', nombre: 'Pagos' } })
  crearNota(raiz, 'tienda', d, { texto: 'servidor lento', ligada: { tipo: 'infra', id: 'entrada', nombre: 'La entrada' } })
  crearNota(raiz, 'tienda', d, { texto: 'se ve mal en celular', ligada: { tipo: 'pagina', ruta: '/carrito' } })
  crearNota(raiz, 'tienda', d, { texto: 'idea general' })
  crearNota(raiz, 'tienda', d, { texto: 'todo el archivo', ligada: { tipo: 'archivo', ruta: 'src/carrito.tsx' } })
  expect(notasDe(raiz, 'tienda').map((n) => n.ligada.tipo)).toEqual(['archivo', 'app', 'pagina', 'infra', 'pieza', 'archivo'])
  expect(existsSync(join(raiz, '.puzel', 'notas', 'tienda.json'))).toBe(true)
  expect(existsSync(join(d, '.puzel'))).toBe(false)
  // hecha, de nuevo pendiente, cambiar el texto y borrar
  expect(cambiarNota(raiz, 'tienda', a.id, { estado: 'hecha' }).estado).toBe('hecha')
  expect(cambiarNota(raiz, 'tienda', a.id, { texto: 'ya no' })).toMatchObject({ texto: 'ya no', estado: 'hecha' })
  borrarNota(raiz, 'tienda', a.id)
  expect(notasDe(raiz, 'tienda')).toHaveLength(5)
  expect(() => borrarNota(raiz, 'tienda', a.id)).toThrow(/no existe/)
})

it('revisa todo lo que llega', () => {
  const { raiz, d, pon } = app()
  pon('src/a.ts', 'x\n')
  pon('.env', 'CLAVE=1')
  writeFileSync(join(raiz, 'afuera.ts'), 'no')
  symlinkSync(join(raiz, 'afuera.ts'), join(d, 'src', 'enlace.ts'))
  const mal: unknown[] = [
    { texto: '' },
    { texto: 5 },
    { texto: 'x'.repeat(TOPES.texto + 1) },
    { texto: 'a', ligada: { tipo: 'otra' } },
    { texto: 'a', ligada: 'archivo' },
    { texto: 'a', ligada: { tipo: 'pieza', nombre: '' } },
    { texto: 'a', ligada: { tipo: 'pieza', nombre: 'x'.repeat(200) } },
    { texto: 'a', ligada: { tipo: 'infra', id: '../x', nombre: 'X' } },
    { texto: 'a', ligada: { tipo: 'pagina', ruta: 'carrito' } },
    { texto: 'a', ligada: { tipo: 'pagina', ruta: '//otro.sitio/x' } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: '../afuera.ts' } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: '/etc/passwd' } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: '.env' } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: 'src/enlace.ts', desde: 1 } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: 'src/no-esta.ts' } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 9 } },
    { texto: 'a', ligada: { tipo: 'archivo', ruta: 'src/a.ts', desde: 1, hasta: 1 + TOPES.renglones } },
  ]
  for (const x of mal) expect(() => crearNota(raiz, 'tienda', d, x as Record<string, unknown>), JSON.stringify(x).slice(0, 80)).toThrow()
  expect(() => crearNota(raiz, '../otra', d, { texto: 'a' })).toThrow()
  expect(() => cambiarNota(raiz, 'tienda', 'n000000000000', { estado: 'hecha' })).toThrow()
  expect(notasDe(raiz, 'tienda')).toEqual([])
  // un archivo de notas tocado a mano: lo raro se descarta
  mkdirSync(join(raiz, '.puzel', 'notas'), { recursive: true })
  writeFileSync(join(raiz, '.puzel', 'notas', 'tienda.json'), JSON.stringify({ notas: [{ id: 'malo' }, { id: 'n0123456789ab', texto: 'bien', estado: 'hecha', ligada: { tipo: 'pagina', ruta: '/' }, creada: 'x' }] }))
  expect(notasDe(raiz, 'tienda').map((n) => n.texto)).toEqual(['bien'])
})

it('si el archivo cambia, la nota sigue a sus renglones por el texto; si no están, lo dice', () => {
  const { raiz, d, pon } = app()
  pon('src/x.ts', 'a\nfunction pagar() {\n  cobrar()\n}\nz\n')
  crearNota(raiz, 'tienda', d, { texto: 'revisar', ligada: { tipo: 'archivo', ruta: 'src/x.ts', desde: 2, hasta: 4 } })
  const donde = () => (notasConDonde(raiz, 'tienda', d)[0] as { donde?: unknown }).donde
  expect(donde()).toEqual({ esta: true, desde: 2, hasta: 4, movida: false })
  pon('src/x.ts', 'nuevo\nnuevo\na\nfunction pagar() {\n  cobrar()\n}\nz\n')
  expect(donde()).toEqual({ esta: true, desde: 4, hasta: 6, movida: true })
  // otra sangría también sirve
  pon('src/x.ts', 'a\n    function pagar() {\n      cobrar()\n    }\n')
  expect(donde()).toEqual({ esta: true, desde: 2, hasta: 4, movida: false })
  pon('src/x.ts', 'a\nfunction cobrarOtro() {}\n')
  expect(donde()).toEqual({ esta: false, por: 'sin-renglones' })
  rmSync(join(d, 'src/x.ts'))
  expect(donde()).toEqual({ esta: false, por: 'sin-archivo' })
  // si se repite, el más cercano al lugar de antes
  expect(ubicar('k\nk\nx\nk\n', { tipo: 'archivo', ruta: 'a', desde: 4, hasta: 4, texto: 'x' })).toEqual({ esta: true, desde: 3, hasta: 3, movida: true })
  expect(ubicar('x\nb\nb\nx\n', { tipo: 'archivo', ruta: 'a', desde: 3, hasta: 3, texto: 'x' })).toMatchObject({ desde: 4 })
})

it('por el taller: crear, listar, marcar hecha y borrar; también en una carpeta tuya abierta', async () => {
  const { raiz, d, pon } = app()
  pon('.puzel/taller.json', JSON.stringify({ nombre: 'Tienda', tipo: 'pagina', fase: 'lista', hecha: true }))
  pon('src/page.tsx', 'hola\nmundo\n')
  const casa = mkdtempSync(join(tmpdir(), 'puzel-notas-casa-'))
  const mia = join(casa, 'proyectos', 'mi-pagina')
  mkdirSync(mia, { recursive: true })
  writeFileSync(join(mia, 'index.html'), '<h1>hola</h1>\n')
  const antes = process.env.HOME
  process.env.HOME = casa
  const t = new Taller(raiz, ['node', 'x', 'mcp'])
  const ab = t.abrirCarpeta({ ruta: mia })
  process.env.HOME = antes
  const { url, llave, server } = await servirTaller(t)
  const pedir = async (ruta: string, body?: object, crudo?: string) => {
    const r = await fetch(url + ruta, { method: body || crudo ? 'POST' : 'GET', headers: { 'x-puzel-llave': llave }, body: crudo ?? (body && JSON.stringify(body)) })
    return { s: r.status, j: (await r.json()) as any }
  }
  try {
    const n = await pedir('/apps/tienda/notas', { texto: 'falta revisar', ligada: { tipo: 'archivo', ruta: 'src/page.tsx', desde: 2 } })
    expect(n.s).toBe(201)
    expect(n.j.ligada).toMatchObject({ desde: 2, hasta: 2, texto: 'mundo' })
    expect((await pedir('/apps/tienda/notas')).j.notas[0]).toMatchObject({ texto: 'falta revisar', donde: { esta: true, desde: 2 } })
    expect((await pedir(`/apps/tienda/notas/${n.j.id}/cambiar`, { estado: 'hecha' })).j.estado).toBe('hecha')
    expect((await pedir(`/apps/tienda/notas/${n.j.id}/cambiar`, { estado: 'otra' })).s).toBe(400)
    expect((await pedir('/apps/tienda/notas', { texto: 'x', ligada: { tipo: 'archivo', ruta: '../../etc/passwd' } })).s).toBe(400)
    expect((await pedir('/apps/tienda/notas', undefined, '{malo')).s).toBe(400)
    expect((await pedir('/apps/tienda/notas', { texto: 'x'.repeat(30_000) })).s).toBe(400)
    expect((await pedir('/apps/no-existe/notas')).s).toBe(400)
    expect((await pedir(`/apps/tienda/notas/${n.j.id}/borrar`, {})).j).toEqual({ borrada: true })
    expect((await pedir('/apps/tienda/notas')).j.notas).toEqual([])
    // carpeta tuya: las notas quedan en Puzel, no dentro de tu carpeta
    expect((await pedir(`/apps/${ab.id}/notas`, { texto: 'el título', ligada: { tipo: 'archivo', ruta: 'index.html', desde: 1 } })).s).toBe(201)
    expect((await pedir(`/apps/${ab.id}/notas`)).j.notas).toHaveLength(1)
    expect(existsSync(join(mia, '.puzel'))).toBe(false)
    expect(readFileSync(join(raiz, '.puzel', 'notas', `${ab.id}.json`), 'utf8')).toContain('el título')
  } finally {
    server.close()
  }
})

it('guarda el color del papel, y las notas viejas sin color quedan amarillas', () => {
  const { raiz, d, pon } = app()
  pon('src/a.ts', 'x\n')
  const sinColor = crearNota(raiz, 'tienda', d, { texto: 'sin color' })
  expect(sinColor.color).toBe('amarillo')
  const rosada = crearNota(raiz, 'tienda', d, { texto: 'rosada', color: 'rosado', ligada: { tipo: 'archivo', ruta: 'src/a.ts' } })
  expect(rosada.color).toBe('rosado')
  expect(() => crearNota(raiz, 'tienda', d, { texto: 'mal', color: 'fucsia' })).toThrow(/color/)
  expect(() => crearNota(raiz, 'tienda', d, { texto: 'mal', color: 3 })).toThrow(/color/)
  expect(cambiarNota(raiz, 'tienda', rosada.id, { color: 'verde' }).color).toBe('verde')
  expect(() => cambiarNota(raiz, 'tienda', rosada.id, { color: '#ff0000' })).toThrow(/color/)
  // una nota guardada antes de que hubiera colores (o con un color que alguien escribió a mano)
  const f = join(raiz, '.puzel', 'notas', 'tienda.json')
  const guardado = JSON.parse(readFileSync(f, 'utf8')) as { notas: Record<string, unknown>[] }
  delete guardado.notas[0]!.color
  guardado.notas[1]!.color = 'morado'
  writeFileSync(f, JSON.stringify(guardado))
  expect(notasDe(raiz, 'tienda').map((n) => n.color)).toEqual(['amarillo', 'amarillo'])
})
