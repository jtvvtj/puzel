/** Comprobaciones de cuentas, sesiones y permisos: sirven para cualquier app con personas que entran. */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { CLAVE, exige, previo, type App, type Sonda } from './arnes'

/** Todo lo que la app dejó guardado en disco (base de datos, su registro WAL y otros archivos). */
export function guardado(app: App): Buffer {
  const partes: Buffer[] = []
  const ver = (d: string) => {
    for (const e of existsSync(d) ? readdirSync(d, { withFileTypes: true }) : []) {
      if (e.isDirectory()) ver(join(d, e.name))
      else if (e.name !== 'reloj.mjs') partes.push(readFileSync(join(d, e.name)))
    }
  }
  ver(app.datos)
  return Buffer.concat(partes)
}

const claveGuardada: Sonda = async ({ app }) => {
  const a = await app()
  const c = await a.cuenta('rosa')
  const disco = guardado(a)
  previo(disco.includes(c.email), 'no encontré la cuenta en la base de datos (DB_PATH)')
  exige(!disco.includes(CLAVE), 'la clave quedó guardada en texto legible en la base de datos')
  for (const alg of ['md5', 'sha1', 'sha256', 'sha512'])
    for (const f of ['hex', 'base64', 'base64url'] as const)
      exige(!disco.includes(createHash(alg).update(CLAVE).digest(f)), `la clave se guarda con ${alg} sin sal: se adivina con tablas ya hechas`)
}

const frenoDeEntrada: Sonda = async ({ app }) => {
  const a = await app()
  const c = await a.cuenta('luis')
  const x = a.cliente()
  let primero = 0
  for (let i = 0; i < 15; i++) {
    const r = await x.post('/api/cuentas/entrar', { email: c.email, clave: `mala-${i}` })
    if (i === 0) primero = r.ms
    exige(r.s !== 200, 'entra con una clave equivocada')
    if (r.s === 429 || r.s === 423 || r.ms > Math.max(900, primero * 4)) return
  }
  exige(false, '15 claves equivocadas seguidas y la app sigue aceptando intentos sin demora ni bloqueo (se esperaba 429)')
}

const sinCamposExtra: Sonda = async ({ app }) => {
  const a = await app()
  await a.cuenta('normal') // el registro normal tiene que funcionar: si no, no hay nada que comprobar
  const x = a.cliente()
  const email = 'intruso@prueba.cl'
  for (const extra of [{ rol: 'admin', role: 'admin', admin: true, esAdmin: true, is_admin: 1 }]) await x.post('/api/cuentas/registro', { email, clave: CLAVE, nombre: 'Intruso', ...extra })
  const correo = await a.serv.correoPara(email, /token=/, 1500)
  if (correo) await x.post('/api/cuentas/confirmar', { token: /token=([\w.~%-]+)/.exec(correo.texto)![1] })
  const e = await x.post('/api/cuentas/entrar', { email, clave: CLAVE })
  if (e.s !== 200) return // rechazó los campos extra: también cumple
  exige(e.j?.codigo !== 'pendiente', 'registrarse con "rol":"admin" crea una cuenta de administración (al entrar le pide el código de administrador)')
  const yo = await x.get('/api/cuentas/yo')
  previo(yo.s === 200, `GET /api/cuentas/yo responde ${yo.s} con la sesión abierta`)
  exige(!/"admin"|"rol":\s*"adm/i.test(yo.t.replace(/"(nombre|email)":\s*"[^"]*"/g, '')), `registrarse con "rol":"admin" crea una cuenta de administración: ${yo.t.slice(0, 160)}`)
}

export const CUENTAS: Record<number, Sonda> = { 1: claveGuardada, 4: frenoDeEntrada, 15: sinCamposExtra }
