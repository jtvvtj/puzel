import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Servicios } from '../../comprobar/arnes'
import { llavesDePrueba } from '../google-sheets/falso'
import { montarFalso } from './falso'
import { crearEvento, direcciones, listarEventos } from './modulo'

describe('adaptador Google Calendar', () => {
  const s = new Servicios()
  // llave RSA generada aquí, solo para esta prueba
  const llaves = llavesDePrueba()
  let f: ReturnType<typeof montarFalso>
  beforeAll(async () => {
    await s.abrir()
    f = montarFalso(s, llaves)
  })
  afterAll(() => s.cerrar())

  it('crea una cita con el permiso de la cuenta de servicio y sin mandar avisos', async () => {
    const e = await crearEvento({ titulo: 'Corte de pelo: Ana', inicio: '2026-12-22T10:00:00-03:00', fin: '2026-12-22T10:30:00-03:00', descripcion: 'Tel. +56 9 1234 5678', lugar: 'Local 3' }, f.env)
    expect(e).toMatchObject({ titulo: 'Corte de pelo: Ana', inicio: '2026-12-22T10:00:00-03:00', todoElDia: false, lugar: 'Local 3', estado: 'confirmed' })
    expect(e.enlace).toMatch(/^https:\/\/www\.google\.com\/calendar\/event\?eid=/)
    const token = s.llamadas.find((l) => l.ruta === '/token')!
    const dat = JSON.parse(Buffer.from(new URLSearchParams(String(token.cuerpo)).get('assertion')!.split('.')[1]!, 'base64url').toString())
    expect(dat).toMatchObject({ scope: 'https://www.googleapis.com/auth/calendar.events', aud: 'https://oauth2.googleapis.com/token' })
    const ll = s.llamadas.at(-1)!
    expect(ll.ruta).toBe('/calendar/v3/calendars/peluqueria.ana%40gmail.com/events?sendUpdates=none')
    expect(String(ll.h.authorization)).toMatch(/^Bearer ya29\.falso-/)
    expect(ll.cuerpo).toEqual({ summary: 'Corte de pelo: Ana', start: { dateTime: '2026-12-22T10:00:00-03:00' }, end: { dateTime: '2026-12-22T10:30:00-03:00' }, description: 'Tel. +56 9 1234 5678', location: 'Local 3' })
  })

  it('todo el día, con zona horaria con nombre, y con Date', async () => {
    const d = await crearEvento({ titulo: 'Cerrado por feriado', inicio: '2026-12-25', fin: '2026-12-26' }, f.env)
    expect(d.todoElDia).toBe(true)
    expect((s.llamadas.at(-1)!.cuerpo as { start: unknown }).start).toEqual({ date: '2026-12-25' })
    await crearEvento({ titulo: 'Manicure: Eva', inicio: '2026-12-23T15:00:00', fin: '2026-12-23T16:00:00', zonaHoraria: 'America/Santiago' }, f.env)
    expect((s.llamadas.at(-1)!.cuerpo as { start: unknown }).start).toEqual({ dateTime: '2026-12-23T15:00:00', timeZone: 'America/Santiago' })
    await crearEvento({ titulo: 'Tinte: Luis', inicio: new Date('2026-12-24T13:00:00Z'), fin: new Date('2026-12-24T14:00:00Z') }, f.env)
  })

  it('lista las citas en orden, una por una, y reusa el permiso', async () => {
    const antes = s.llamadas.filter((l) => l.ruta === '/token').length
    const l = await listarEventos({ desde: '2026-12-22T00:00:00-03:00', hasta: '2026-12-24T00:00:00-03:00' }, f.env)
    expect(l.map((x) => x.titulo)).toEqual(['Corte de pelo: Ana', 'Manicure: Eva'])
    const q = new URLSearchParams(s.llamadas.at(-1)!.ruta.split('?')[1])
    expect(Object.fromEntries(q)).toMatchObject({ singleEvents: 'true', orderBy: 'startTime', timeMin: '2026-12-22T03:00:00.000Z', timeMax: '2026-12-24T03:00:00.000Z', maxResults: '50' })
    expect((await listarEventos({ desde: new Date('2026-12-01T00:00:00Z'), buscar: 'luis' }, f.env)).map((x) => x.titulo)).toEqual(['Tinte: Luis'])
    expect(s.llamadas.filter((x) => x.ruta === '/token').length).toBe(antes)
  })

  it('valida lo que entra antes de llamar a Google', async () => {
    const n = s.llamadas.length
    await expect(crearEvento({ titulo: '', inicio: '2026-12-22', fin: '2026-12-23' }, f.env)).rejects.toThrow(/título/)
    await expect(crearEvento({ titulo: 'x', inicio: '2026-12-22T10:00:00', fin: '2026-12-22T11:00:00' }, f.env)).rejects.toThrow(/zona/)
    await expect(crearEvento({ titulo: 'x', inicio: '2026-12-22T11:00:00Z', fin: '2026-12-22T10:00:00Z' }, f.env)).rejects.toThrow(/después del inicio/)
    await expect(crearEvento({ titulo: 'x', inicio: '2026-12-22', fin: '2026-12-22T10:00:00Z' }, f.env)).rejects.toThrow(/los dos/)
    await expect(crearEvento({ titulo: 'x', inicio: 'mañana', fin: 'pasado' }, f.env)).rejects.toThrow(/no se entiende/)
    await expect(listarEventos({ max: 0 }, f.env)).rejects.toThrow(/max/)
    await expect(listarEventos({ desde: '2026-12-22' }, f.env)).rejects.toThrow(/desde/)
    await expect(listarEventos({}, { ...f.env, GOOGLE_CALENDARIO_ID: 'primary' })).rejects.toThrow(/primary/)
    await expect(listarEventos({}, { ...f.env, GOOGLE_CALENDARIO_ID: '' })).rejects.toThrow(/GOOGLE_CALENDARIO_ID/)
    expect(s.llamadas.length).toBe(n)
  })

  it('la llave: falta, mal copiada (sin mostrarla) o de otra cuenta', async () => {
    await expect(listarEventos({}, { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: '' })).rejects.toThrow(/falta GOOGLE_CUENTA_SERVICIO_LLAVE/)
    const e = (await listarEventos({}, { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: '-----BEGIN ' + 'PRIVATE KEY-----\\nabc' }).catch((x: Error) => x)) as Error
    expect(e.message).toMatch(/no es una llave válida/)
    expect(e.message).not.toContain('abc')
    const otra = llavesDePrueba()
    await expect(listarEventos({}, { ...f.env, GOOGLE_CUENTA_SERVICIO_LLAVE: otra.privada.replace(/\n/g, '\\n') })).rejects.toThrow(/no aceptó la llave/)
  })

  it('errores de Google en simple: calendario no compartido, solo lectura, límite', async () => {
    await expect(listarEventos({}, { ...f.env, GOOGLE_CALENDARIO_ID: 'otra.persona@gmail.com' })).rejects.toThrow(/no se encontró el calendario.*comparte el calendario/)
    f.estado.soloLectura = true
    await expect(crearEvento({ titulo: 'x', inicio: '2026-12-22', fin: '2026-12-23' }, f.env)).rejects.toThrow(/no tiene permiso.*hacer cambios/)
    f.estado.soloLectura = false
    f.estado.limite = true
    await expect(listarEventos({}, f.env)).rejects.toThrow(/límite/)
    f.estado.limite = false
    s.modo.calendar = 'basura'
    await expect(listarEventos({}, f.env)).rejects.toThrow(/respuesta inesperada/)
    delete s.modo.calendar
  })

  it('GOOGLE_API_URL solo vale en este computador', () => {
    expect(direcciones({})).toEqual({ token: 'https://oauth2.googleapis.com/token', api: 'https://www.googleapis.com' })
    expect(direcciones({ GOOGLE_API_URL: 'https://otro.example' })).toEqual(direcciones({}))
  })
})
