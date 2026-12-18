import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ADMIN, CLAVE, correrSonda, type Sonda } from '../src/comprobar/arnes'
import { armar } from './apps/probar'

beforeAll(() => void (process.env.PUZEL_SIN_ENCIERRO = '1'))
afterAll(() => void delete process.env.PUZEL_SIN_ENCIERRO)
/** Corre un guion contra la base con la tienda de referencia; los expect de adentro fallan el test. */
const probar = async (f: Sonda) => {
  let error: unknown
  const r = await correrSonda(0, async (c) => f(c).catch((e) => { error = e; throw e }), armar('tienda'))
  if (error) throw error
  expect(r.detalle).toBe('')
}

describe('base con servidor: cuentas', () => {
  it('con el segundo paso pendiente no se puede hacer nada más que escribir el código', () =>
    probar(async ({ app }) => {
      const c = (await app()).cliente()
      expect((await c.post('/api/cuentas/entrar', { email: ADMIN.email, clave: ADMIN.clave })).j.codigo).toBe('pendiente')
      expect((await c.post('/api/cuentas/cambiar-clave', { actual: ADMIN.clave, nueva: 'Otra-clave-larga-99' })).s).toBe(401)
      expect((await c.pedir('DELETE', '/api/cuentas/yo', { clave: ADMIN.clave })).s).toBe(401)
      expect((await c.get('/api/cuentas/yo')).s).toBe(401)
      expect((await c.get('/api/admin/bitacora')).s).toBe(401)
    }))
  it('el código no se adivina abriendo sesiones nuevas', () =>
    probar(async ({ app }) => {
      const a = await app()
      const estados: number[] = []
      for (let s = 0; s < 8; s++) {
        const c = a.cliente()
        await c.post('/api/cuentas/entrar', { email: ADMIN.email, clave: ADMIN.clave })
        for (let i = 0; i < 4; i++) estados.push((await c.post('/api/cuentas/codigo', { codigo: '000000' })).s)
      }
      expect(estados.filter((x) => x !== 429).length).toBeLessThanOrEqual(12)
    }))
  it('el freno de claves cuenta también los intentos a la vez', () =>
    probar(async ({ app }) => {
      const a = await app()
      const c = await a.cuenta('eva')
      const rs = await Promise.all(Array.from({ length: 30 }, (_, i) => a.cliente().post('/api/cuentas/entrar', { email: c.email, clave: `mala-${i}` })))
      expect(rs.filter((r) => r.s === 401).length).toBeLessThanOrEqual(6)
      expect(rs.some((r) => r.s === 429)).toBe(true)
    }))
  it('una cuenta nueva no hereda nada de una borrada', () =>
    probar(async ({ app }) => {
      const a = await app()
      const una = await a.cuenta('una')
      const id = (await una.get('/api/cuentas/yo')).j.id
      const llave = randomUUID()
      expect((await una.pedir('DELETE', '/api/cuentas/yo', { clave: CLAVE }, { h: { 'idempotency-key': llave } })).s).toBe(200)
      expect((await una.get('/api/cuentas/yo')).s).toBe(401)
      const dos = await a.cuenta('dos')
      expect((await dos.get('/api/cuentas/yo')).j.id).not.toBe(id)
    }))
})
