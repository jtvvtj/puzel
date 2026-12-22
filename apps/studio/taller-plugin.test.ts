import { expect, it } from 'vitest'
import { desdeElStudio } from './taller-plugin'

it('solo atiende a las páginas del propio Studio', () => {
  const bueno = { host: 'localhost:5173', 'x-puzel-action': 'taller', origin: 'http://localhost:5173', 'sec-fetch-site': 'same-origin' }
  expect(desdeElStudio(bueno)).toBe(true)
  // la app que se está probando corre en otro puerto de la misma máquina
  expect(desdeElStudio({ ...bueno, origin: 'http://127.0.0.1:22113' })).toBe(false)
  expect(desdeElStudio({ ...bueno, origin: undefined, 'sec-fetch-site': 'same-site' })).toBe(false)
  expect(desdeElStudio({ ...bueno, host: 'malo.com' })).toBe(false)
  expect(desdeElStudio({ ...bueno, 'x-puzel-action': undefined })).toBe(false)
})
