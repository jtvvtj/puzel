import { expect, it } from 'vitest'
import { CorreoLeido } from '../src/correo-leido'

const PUZEL = { url: 'puzel://app/puzel' }
const marco = (url: string, parent: object = PUZEL) => ({ url, parent }) as { url: string }
it('la vista de una app donde se leyó el correo no sale a internet; las demás y Puzel, sí', () => {
  const c = new CorreoLeido()
  c.aprende('{"leidas":[]}')
  c.aprende('{"id":"mia","vista":{"url":"http://127.0.0.1:5001","admin":null}}')
  c.aprende('{"id":"otra","vista":{"url":"http://127.0.0.1:5002"}}')
  expect(c.frena(marco('http://127.0.0.1:5001/x'))).toBe(false)
  c.aprende('{"pendientes":[],"leidas":["mia"]}')
  expect(c.frena(marco('http://127.0.0.1:5001/x'))).toBe(true)
  // un marco adentro de su vista, vacío o de otro sitio, es de ella
  for (const u of ['about:blank', 'about:srcdoc', 'https://malo.example/', 'blob:http://127.0.0.1:5001/1']) expect(c.frena(marco(u, marco('http://127.0.0.1:5001/'))), u).toBe(true)
  expect(c.frena(marco('http://127.0.0.1:5002/'))).toBe(false)
  expect(c.frena(PUZEL)).toBe(false)
  // no se sabe de quién es
  expect(c.frena(null)).toBe(true)
  expect(c.frena(marco('http://127.0.0.1:5009/'))).toBe(true)
  // la persona quita la marca (la pantalla la recibe con la fecha), y un texto cualquiera no cambia nada
  c.aprende('{"leidas":[{"app":"otra","cuando":"x"}]}')
  expect([5001, 5002].map((p) => c.frena(marco(`http://127.0.0.1:${p}/`)))).toEqual([false, true])
  c.aprende('{"charla":"\\"leidas\\":[]"}')
  expect(c.hay).toBe(true)
  c.aprende('{"leidas":[]}')
  expect(c.frena(null)).toBe(false)
})
it('en el proxy, con una app marcada solo se llega a donde iba un pedido permitido', () => {
  const c = new CorreoLeido()
  // sin marcas todo sale como siempre
  expect(c.aprende('{"leidas":[]}')).toBe(false)
  expect(c.salida('foto.example')).toBe('libre')
  c.permite('https://antes.example/x')
  expect(c.aprende('{"leidas":["mia"]}')).toBe(true)
  expect(c.aprende('{"leidas":["mia"]}')).toBe(false)
  // conectarse por adelantado no es un pedido: el nombre no se busca. Lo de antes de la marca tampoco vale
  for (const x of ['clave-1234.malo.example', 'antes.example', '']) expect(c.salida(x), x).toBe('no')
  c.permite('https://Fotos.example/a.png')
  expect(c.salida('fotos.example')).toBe('si')
  // al marcar otra app se empieza de nuevo
  expect(c.aprende('{"leidas":["mia","otra"]}')).toBe(true)
  expect(c.salida('fotos.example')).toBe('no')
})
it('mientras no se sabe qué apps están marcadas, se cuida todo', () => {
  const c = new CorreoLeido()
  const aprieta = () => {
    expect(c.hay).toBe(true)
    expect(c.frena(marco('http://127.0.0.1:5001/'))).toBe(true)
    // Puzel sí puede pedir lo suyo, y solo a eso se llega
    expect(c.frena(PUZEL)).toBe(false)
    expect(c.salida('foto.example')).toBe('no')
    c.permite('https://foto.example/x')
    expect(c.salida('foto.example')).toBe('si')
  }
  c.aprende('{"id":"mia","vista":{"url":"http://127.0.0.1:5001"}}')
  aprieta()
  c.aprende('{"leidas":[]}')
  expect([c.hay, c.salida('x.example')]).toEqual([false, 'libre'])
  // el motor se apagó: otra vez no se sabe
  c.olvida()
  aprieta()
  // si al saberse hay una, es nueva
  expect(c.aprende('{"leidas":["mia"]}')).toBe(true)
  expect(c.salida('foto.example')).toBe('no')
})
