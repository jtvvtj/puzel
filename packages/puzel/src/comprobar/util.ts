/** Ayudas comunes de las comprobaciones por tipo de app. */
import { CLAVE, esperar, previo, type App, type Cliente, type Respuesta } from './arnes'

export const bien = (r: Respuesta) => r.s >= 200 && r.s < 300
export const rechaza = (r: Respuesta) => r.s >= 400 && r.s < 500
export const ve = (r: Respuesta) => `${r.s} ${r.t.slice(0, 140)}`
/** Hace algo que tiene que funcionar antes de poder comprobar la regla. */
export async function ok(que: string, p: Promise<Respuesta>): Promise<any> {
  const r = await p
  previo(bien(r), `${que} responde ${ve(r)}`)
  return r.j
}
export async function hasta<T>(f: () => Promise<T> | T, ms = 5000): Promise<T> {
  const fin = Date.now() + ms
  for (;;) {
    const v = await f()
    if (v || Date.now() > fin) return v
    await esperar(90)
  }
}
/** La misma persona, después de reiniciar la app. */
export const otraVez = (a: App, c: Cliente): Cliente => Object.assign(a.cliente(), { cookies: new Map(c.cookies) })
/** Lo mismo, pero entra de nuevo si la sesión ya venció (saltos de semanas). */
export async function volver(a: App, c: Cliente & { email?: string }): Promise<Cliente> {
  const n = otraVez(a, c)
  if (!bien(await n.get('/api/cuentas/yo')) && c.email) await ok('volver a entrar', n.post('/api/cuentas/entrar', { email: c.email, clave: CLAVE }))
  return n
}
export const DIA = 86_400
