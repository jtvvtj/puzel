import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { llavesDePrueba, montarFalso } from './falso'
import { agregarFilas, direcciones, leerFilas, leerTabla } from './modulo'

describe('adaptador Google Sheets', () => {
  const s = new Servicios()
  // llave RSA generada aquí, solo para esta prueba
  const llaves = llavesDePrueba()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s, llaves)
  })
  afterAll(() => s.cerrar())

  it('entra con un JWT firmado RS256 y agrega filas con el permiso en la cabecera', async () => {
    const r = await agregarFilas('Pedidos!A:D', [['2026-12-21', 'Ana', 'Pan amasado', 3]], {}, f.env)
    expect(r).toEqual({ rangoActualizado: 'Pedidos!A2:D2', filasAgregadas: 1 })
    const token = s.llamadas.find((l) => l.ruta === '/token')!
    const p = new URLSearchParams(String(token.cuerpo))
    expect(p.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
    const [cab, dat] = p.get('assertion')!.split('.').slice(0, 2).map((x) => JSON.parse(Buffer.from(x, 'base64url').toString()))
    expect(cab).toEqual({ alg: 'RS256', typ: 'JWT' })
    expect(dat).toMatchObject({ iss: f.env.GOOGLE_CUENTA_SERVICIO_CORREO, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token' })
    expect(dat.exp - dat.iat).toBe(3600)
    const ll = s.llamadas.at(-1)!
    expect(ll.metodo).toBe('POST')
    expect(ll.ruta).toBe(`/v4/spreadsheets/${f.env.GOOGLE_SHEETS_ID}/values/Pedidos!A%3AD:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`)
    expect(String(ll.h.authorization)).toMatch(/^Bearer ya29\.falso-/)
    expect(ll.cuerpo).toEqual({ majorDimension: 'ROWS', values: [['2026-12-21', 'Ana', 'Pan amasado', 3]] })
  })

  it('reusa el permiso mientras dura (no pide uno nuevo en cada llamada)', async () => {
    const antes = s.llamadas.filter((l) => l.ruta === '/token').length
    await leerFilas('Pedidos!A1:D', f.env)
    await leerFilas('Pedidos', f.env)
    expect(s.llamadas.filter((l) => l.ruta === '/token').length).toBe(antes)
  })

  it('lee filas y la tabla como objetos con la primera fila de nombres', async () => {
    await agregarFilas('Pedidos', [['2026-12-22', 'Luis', 'Empanadas', 12]], {}, f.env)
    const { filas } = await leerFilas('Pedidos!A1:D', f.env)
    expect(filas).toEqual([['Fecha', 'Cliente', 'Producto', 'Cantidad'], ['2026-12-21', 'Ana', 'Pan amasado', '3'], ['2026-12-22', 'Luis', 'Empanadas', '12']])
    const t = await leerTabla('Pedidos', f.env)
    expect(t[1]).toEqual({ Fecha: '2026-12-22', Cliente: 'Luis', Producto: 'Empanadas', Cantidad: '12' })
    expect(decodeURIComponent(s.llamadas.at(-1)!.ruta)).toContain("/values/'Pedidos'?")
  })

  it('acepta la dirección completa de la hoja como GOOGLE_SHEETS_ID', async () => {
    const env = { ...f.env, GOOGLE_SHEETS_ID: `https://docs.google.com/spreadsheets/d/${f.env.GOOGLE_SHEETS_ID}/edit?gid=0` }
    expect((await leerFilas('Pedidos!A1:A1', env)).filas[0]![0]).toBe('Fecha')
  })

  it('por defecto guarda el texto tal cual (una fórmula de un cliente no se ejecuta); interpretar es a propósito', async () => {
    await agregarFilas('Pedidos', [['=IMPORTXML("http://x")', 'x']], {}, f.env)
    expect(s.llamadas.at(-1)!.ruta).toContain('valueInputOption=RAW')
    await agregarFilas('Pedidos', [['2026-12-23', 'Eva', 'Kuchen', 1]], { interpretar: true }, f.env)
    expect(s.llamadas.at(-1)!.ruta).toContain('valueInputOption=USER_ENTERED')
  })

  it('explica qué falta y nunca muestra la llave', async () => {
    const { GOOGLE_CUENTA_SERVICIO_LLAVE: _l, ...sinLlave } = f.env
    await expect(leerFilas('Pedidos', sinLlave)).rejects.toThrow(/falta GOOGLE_CUENTA_SERVICIO_LLAVE/)
    await expect(leerFilas('Pedidos', { ...f.env, GOOGLE_CUENTA_SERVICIO_CORREO: '' })).rejects.toThrow(/GOOGLE_CUENTA_SERVICIO_CORREO/)
    await expect(leerFilas('Pedidos', { ...f.env, GOOGLE_SHEETS_ID: '' })).rejects.toThrow(/GOOGLE_SHEETS_ID/)
    const mala = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC-esto-no-es-una-llave'
    const e = await leerFilas('Pedidos', { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: mala }).catch((x: Error) => x)
    expect((e as Error).message).toMatch(/no es una llave válida/)
    expect((e as Error).message).not.toContain(mala)
  })

  it('una llave que no es la de la cuenta: Google la rechaza y se explica', async () => {
    const otra = llavesDePrueba()
    const env = { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: otra.privada.replace(/\n/g, '\\n') }
    const e = (await leerFilas('Pedidos', env).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no aceptó la llave/)
    expect(e.message).not.toContain('PRIVATE KEY')
    // también con saltos de línea de verdad (si el .env los deja así)
    expect((await leerFilas('Pedidos!A1:A1', { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: llaves.privada })).filas[0]).toEqual(['Fecha', 'Cliente', 'Producto', 'Cantidad'])
  })

  it('valida lo que entra antes de llamar a Google', async () => {
    const n = s.llamadas.length
    await expect(agregarFilas('Pedidos', [], {}, f.env)).rejects.toThrow(/entre 1 y 1.000 filas/)
    await expect(agregarFilas('Pedidos', [[{ a: 1 } as never]], {}, f.env)).rejects.toThrow(/cada celda/)
    await expect(agregarFilas('', [['x']], {}, f.env)).rejects.toThrow(/rango/)
    await expect(leerTabla("Pe'didos", f.env)).rejects.toThrow(/pestaña/)
    await expect(leerFilas('Pedidos', { ...f.env, GOOGLE_SHEETS_ID: 'no/vale' })).rejects.toThrow(/GOOGLE_SHEETS_ID/)
    expect(s.llamadas.length).toBe(n)
  })

  it('errores de Google en simple: sin compartir, API apagada, pestaña que no existe, límite 429', async () => {
    f.estado.sinPermiso = true
    await expect(leerFilas('Pedidos', f.env)).rejects.toThrow(/comparte la hoja con el correo de la cuenta de servicio/)
    f.estado.sinPermiso = false
    f.estado.apiApagada = true
    await expect(leerFilas('Pedidos', f.env)).rejects.toThrow(/no está activada/)
    f.estado.apiApagada = false
    await expect(leerFilas('NoExiste!A:B', f.env)).rejects.toThrow(/existe esa pestaña/)
    f.estado.limite = true
    await expect(agregarFilas('Pedidos', [['x']], {}, f.env)).rejects.toThrow(/límite.*no cobra/)
    f.estado.limite = false
  })

  it('no manda la llave a otra dirección: GOOGLE_API_URL solo vale en este computador', () => {
    expect(direcciones({})).toEqual({ token: 'https://oauth2.googleapis.com/token', api: 'https://sheets.googleapis.com' })
    expect(direcciones({ GOOGLE_API_URL: 'https://otro.example' })).toEqual(direcciones({}))
    expect(direcciones({ GOOGLE_API_URL: 'http://127.0.0.1.otro.example:80' })).toEqual(direcciones({}))
    expect(direcciones({ GOOGLE_API_URL: 'http://localhost:9999' })).toEqual({ token: 'http://localhost:9999/token', api: 'http://localhost:9999' })
  })

  it('si el servicio se cae o responde basura, avisa sin colgarse', async () => {
    s.modo.v4 = 'falla'
    await expect(leerFilas('Pedidos', f.env)).rejects.toThrow(/problema \(503\)/)
    s.modo.v4 = 'basura'
    await expect(leerFilas('Pedidos', f.env)).rejects.toThrow(/respuesta inesperada/)
    delete s.modo.v4
  })
})
