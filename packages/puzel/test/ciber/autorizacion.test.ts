import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { mirarPublicado, verificarDominio } from '../../src/ciber/permiso-dominio'
import { rutasCiber } from '../../src/ciber/rutas'
import type { Taller } from '../../src/taller'

vi.mock('../../src/ciber/permiso-dominio', () => ({ verificarDominio: vi.fn(), mirarPublicado: vi.fn(async () => ({ hallazgos: [], visitas: 3 })) }))
const dir = mkdtempSync(join(tmpdir(), 'puzel-autoriza-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))
beforeEach(() => vi.mocked(mirarPublicado).mockClear())
const taller = { ver: () => ({ carpeta: dir }), vivo: null } as unknown as Taller
const mirar = (mia: boolean) => rutasCiber(taller, 'x', 'atacar', { mia, destino: 'publicado', dominio: 'MiTienda.com' })
const anotadas = () => {
  try {
    return readFileSync(join(dir, '.puzel/ataques/autorizaciones.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  } catch {
    return []
  }
}

it('sin permiso, o sin demostrar que el dominio es suyo, no se mira ni se anota', async () => {
  await expect(mirar(false)).rejects.toThrow()
  vi.mocked(verificarDominio).mockResolvedValue({ ok: false, detalle: 'no', token: 't' })
  await expect(mirar(true)).rejects.toThrow()
  expect(mirarPublicado).not.toHaveBeenCalled()
  expect(anotadas()).toEqual([])
})

it('la autorización queda con fecha, dominio y cómo se comprobó, una línea por vez', async () => {
  for (const como of ['dns', 'archivo'] as const) {
    vi.mocked(verificarDominio).mockResolvedValue({ ok: true, como, detalle: 'es tuyo', token: 't' })
    expect(await mirar(true)).toMatchObject({ visitas: 3 })
  }
  expect(anotadas()).toEqual(['dns', 'archivo'].map((como) => ({ cuando: expect.stringMatching(/^\d{4}-\d\d-\d\dT/), dominio: 'mitienda.com', como, version: expect.any(String) })))
})
