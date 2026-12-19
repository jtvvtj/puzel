import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { App, Servicios, tokenDe } from '../src/comprobar/arnes'
import { codigoDe } from '../src/comprobar/codigo'
import { comprobar } from '../src/reglas'
import { armar } from './apps/probar'

// revisión de seguridad del 2026-12-19: cada falla encontrada, con su prueba
let app: App, serv: Servicios, dir: string
beforeAll(async () => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  dir = armar('tienda')
  serv = await new Servicios().abrir()
  app = new App(dir, serv, {})
  await app.iniciar()
}, 60_000)
afterAll(async () => {
  await app.cerrar()
  await serv.cerrar()
  delete process.env.PUZEL_SIN_ENCIERRO
})
const registrar = (clave: string, nombre = 'x', c = app.cliente()) => c.post('/api/cuentas/registro', { email: 'dueña@x.cl'.replace('ñ', 'n'), clave, nombre })
const entra = async (email: string, clave: string) => (await app.cliente().post('/api/cuentas/entrar', { email, clave })).s

it('quien registra primero un correo ajeno no se queda con la cuenta', async () => {
  await registrar('La-del-intruso-99', 'Entra a http://malo.example')
  const uno = (await serv.correoPara('duena@x.cl', /token=/, 3000))!
  expect(uno.texto).not.toContain('malo.example')
  serv.correos.length = 0
  await registrar('La-de-la-duena-77')
  const dos = (await serv.correoPara('duena@x.cl', /token=/, 3000))!
  expect((await app.cliente().post('/api/cuentas/confirmar', { token: tokenDe(uno.texto) })).s).toBe(400)
  // abre el enlace en otro navegador (o es de otra persona): pide la clave
  const sin = await app.cliente().post('/api/cuentas/confirmar', { token: tokenDe(dos.texto) })
  expect([sin.s, sin.j.error.codigo]).toEqual([403, 'pide_clave'])
  expect((await app.cliente().post('/api/cuentas/confirmar', { token: tokenDe(dos.texto), clave: 'La-del-intruso-99' })).s).toBe(403)
  expect((await app.cliente().post('/api/cuentas/confirmar', { token: tokenDe(dos.texto), clave: 'La-de-la-duena-77' })).s).toBe(200)
  expect(await entra('duena@x.cl', 'La-del-intruso-99')).toBe(401)
  expect(await entra('duena@x.cl', 'La-de-la-duena-77')).toBe(200)
  // ya confirmada, registrarse de nuevo no cambia nada
  await registrar('Otra-clave-mas-11')
  expect(await entra('duena@x.cl', 'La-de-la-duena-77')).toBe(200)
}, 30_000)

it('borrar una cuenta no reinicia el freno de otra parecida', async () => {
  const mala = async () => entra('axb@freno.cl', 'mala-mala-mala')
  for (let i = 0; i < 5; i++) await mala()
  expect(await mala()).toBe(429)
  serv.correos.length = 0
  const c = app.cliente()
  await c.post('/api/cuentas/registro', { email: 'a_b@freno.cl', clave: 'Clave-larga-y-rara-5', nombre: 'x' })
  await c.post('/api/cuentas/confirmar', { token: tokenDe((await serv.correoPara('a_b@freno.cl', /token=/, 3000))!.texto) })
  await c.post('/api/cuentas/entrar', { email: 'a_b@freno.cl', clave: 'Clave-larga-y-rara-5' })
  expect((await c.pedir('DELETE', '/api/cuentas/yo', { clave: 'Clave-larga-y-rara-5' })).s).toBe(200)
  expect(await mala()).toBe(429)
}, 30_000)

it('no se siguen enlaces dejados en la carpeta de la app', async () => {
  symlinkSync('/etc/hostname', join(dir, 'espia.json'))
  expect(codigoDe(dir).map((f) => f.archivo)).not.toContain('espia.json')
  const otra = armar('tienda')
  mkdirSync(join(otra, '.puzel'), { recursive: true })
  symlinkSync('/etc/hostname', join(otra, '.puzel', 'contrato.json'))
  await expect(comprobar(otra, 'tienda', [1])).rejects.toThrow('enlace')
  writeFileSync(join(otra, 'x'), '')
})

it('si el intruso se registra después, la clave de la dueña no activa la cuenta de él', async () => {
  const email = 'otra@x.cl'
  const [duena, intruso] = [app.cliente(), app.cliente()]
  await duena.post('/api/cuentas/registro', { email, clave: 'La-de-la-duena-77', nombre: 'x' })
  await serv.correoPara(email, /token=/, 3000)
  serv.correos.length = 0
  await intruso.post('/api/cuentas/registro', { email, clave: 'La-del-intruso-99', nombre: 'x' })
  const token = tokenDe((await serv.correoPara(email, /token=/, 3000))!.texto)
  expect((await duena.post('/api/cuentas/confirmar', { token })).s).toBe(403)
  expect((await duena.post('/api/cuentas/confirmar', { token, clave: 'La-de-la-duena-77' })).j.error.mensaje).toContain('Olvidé mi clave')
  expect(await entra(email, 'La-del-intruso-99')).toBe(403)
}, 30_000)
