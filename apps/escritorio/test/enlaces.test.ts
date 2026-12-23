import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { direccion, OFICIALES } from '../src/enlaces'

it('una dirección se muestra entera, con su servidor aparte, y se abre esa misma', () => {
  expect(direccion('HTTPS://Banco.CL/a b?x=ñ')).toEqual({ href: 'https://banco.cl/a%20b?x=%C3%B1', servidor: 'banco.cl' })
  // letras que se parecen a otras se ven como son
  expect(direccion('https://bаnco.cl/')).toMatchObject({ servidor: 'xn--bnco-53d.cl' })
  // el servidor de verdad es el que va después de la arroba
  for (const x of ['https://banco.cl@malo.example/', 'https://banco.cl:clave@malo.example/', 'https://:x@malo.example', 'javascript:alert(1)', 'file:///etc/passwd', 'ms-settings:', 'x', '', null]) expect(direccion(x), String(x)).toEqual({ mal: 'rara' })
  expect(direccion(`https://malo.example/?d=${'a'.repeat(700)}`)).toEqual({ mal: 'larga' })
  // corta al escribirla y larga al abrirla: cuenta lo que se abre
  expect(direccion(`https://malo.example/?d=${'ñ'.repeat(200)}`)).toEqual({ mal: 'larga' })
})
it('las páginas oficiales de «Tus cuentas» están en la lista fija', () => {
  const s = readFileSync(new URL('../../studio/src/routes/conexiones/TusCuentas.tsx', import.meta.url), 'utf8')
  const usa = [...s.matchAll(/(?:crear|ayuda): '(https:[^']+)'/g)].map((m) => m[1]!)
  expect(usa.length).toBeGreaterThan(4)
  for (const u of usa) expect(OFICIALES.has(u), u).toBe(true)
})
