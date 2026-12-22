import { describe, expect, it } from 'vitest'
import { combinar, compara, confirmar, demasiadas, informe, leerMarcas, revisar, revisarLote, SinRespuestaClara, vacias, type Fila, type Pedir } from '../src/revision-semanal'

const f = (r: string, l: string | null = 'MIT'): Fila => ({ id: r.toLowerCase().replace('/', '__'), r, l })
const nodo = (nameWithOwner: string, o: { archivado?: boolean; lic?: string | null; bloqueado?: boolean } = {}) => ({ nameWithOwner, isArchived: !!o.archivado, isDisabled: !!o.bloqueado, licenseInfo: o.lic === null ? null : { spdxId: o.lic ?? 'MIT' } })
const rapido = { pausa: 0, dormir: async () => {} }

/** Un GitHub de mentira: `repos` dice qué contesta cada repo (null = no existe); `rest` lo que dice la API REST. */
function github(repos: Record<string, ReturnType<typeof nodo> | null>, rest: Record<string, { status: number; json?: unknown }> = {}, extra: { errores?: unknown[]; status?: number; quedan?: number } = {}) {
  const pedidos: string[] = []
  const pedir: Pedir = async (metodo, url, cuerpo) => {
    pedidos.push(`${metodo} ${url}`)
    if (metodo === 'GET') return { status: 404, json: {}, ...rest[url.replace('https://api.github.com/repos/', '')] }
    if (extra.status) return { status: extra.status, json: {} }
    const q = (cuerpo as { query: string }).query
    const data: Record<string, unknown> = { rateLimit: { remaining: extra.quedan ?? 4000, resetAt: new Date(Date.now() + 1000).toISOString() } }
    const errors: unknown[] = [...(extra.errores ?? [])]
    for (const m of q.matchAll(/(r\d+): repository\(owner: "([^"]+)", name: "([^"]+)"\)/g)) {
      const x = repos[`${m[2]}/${m[3]}`]
      data[m[1]!] = x ?? null
      if (!x) errors.push({ type: 'NOT_FOUND', path: [m[1]] })
    }
    return { status: 200, json: { data, ...(errors.length ? { errors } : {}) } }
  }
  return { pedir, pedidos }
}

describe('compara', () => {
  it('nada cambió → null', () => expect(compara(f('a/b'), nodo('a/b'))).toBeNull())
  it('mayúsculas distintas no es un cambio de nombre', () => expect(compara(f('A/B'), nodo('a/b'))).toBeNull())
  it('detecta archivado, licencia y movido a la vez', () => {
    const h = compara(f('a/b', 'MIT'), nodo('c/d', { archivado: true, lic: 'AGPL-3.0' }))!
    expect(h.estados).toEqual(['archivado', 'licencia', 'movido'])
    expect(h.nuevoNombre).toBe('c/d')
    expect(h.licenciaAntes).toBe('MIT')
    expect(h.licenciaAhora).toBe('AGPL-3.0')
  })
  it('licencia quitada cuenta como cambio', () => expect(compara(f('a/b'), nodo('a/b', { lic: null }))!.detalle).toContain('MIT → ninguna'))
  it('sin licencia antes y después no es cambio', () => expect(compara(f('a/b', null), nodo('a/b', { lic: null }))).toBeNull())
  it('bloqueado por GitHub = no responde', () => expect(compara(f('a/b'), nodo('a/b', { bloqueado: true }))!.estados).toEqual(['no-responde']))
})

describe('revisar', () => {
  it('por lotes y confirma por REST lo que GraphQL no encuentra', async () => {
    const { pedir, pedidos } = github(
      { 'a/uno': nodo('a/uno'), 'a/dos': nodo('a/dos', { archivado: true }), 'a/tres': null, 'a/cuatro': null, 'a/cinco': nodo('a/cinco') },
      { 'a/cuatro': { status: 200, json: { full_name: 'b/cuatro', archived: false, license: { spdx_id: 'MIT' } } } },
    )
    const hs = await revisar(['a/uno', 'a/dos', 'a/tres', 'a/cuatro', 'a/cinco'].map((r) => f(r)), pedir, { lote: 2, ...rapido })
    expect(pedidos.filter((p) => p.startsWith('POST'))).toHaveLength(3)
    expect(pedidos.filter((p) => p.startsWith('GET'))).toEqual(['GET https://api.github.com/repos/a/tres', 'GET https://api.github.com/repos/a/cuatro'])
    expect(Object.fromEntries(hs.map((h) => [h.repo, h.estados]))).toEqual({ 'a/dos': ['archivado'], 'a/tres': ['no-responde'], 'a/cuatro': ['movido'] })
  })
  it('un error de GraphQL que no es NOT_FOUND detiene todo', async () => {
    const { pedir } = github({ 'a/b': nodo('a/b') }, {}, { errores: [{ type: 'RATE_LIMITED', message: 'API rate limit exceeded' }] })
    await expect(revisar([f('a/b')], pedir, rapido)).rejects.toBeInstanceOf(SinRespuestaClara)
  })
  it('5xx repetidos detienen todo tras los reintentos', async () => {
    const { pedir, pedidos } = github({}, {}, { status: 502 })
    await expect(revisarLote([f('a/b')], pedir, rapido)).rejects.toThrow(/HTTP 502/)
    expect(pedidos).toHaveLength(3)
  })
  it('un corte de red no cuenta como borrado', async () => {
    const pedir: Pedir = async () => {
      throw new Error('ECONNRESET')
    }
    await expect(confirmar(f('a/b'), pedir, rapido)).rejects.toBeInstanceOf(SinRespuestaClara)
  })
  it('demasiados que no aparecen: se rinde antes de gastar pedidos en REST', async () => {
    const { pedir, pedidos } = github({ 'a/1': null, 'a/2': null, 'a/3': null })
    await expect(revisar([f('a/1'), f('a/2'), f('a/3')], pedir, { ...rapido, tope: 2 })).rejects.toThrow(/no aparecen/)
    expect(pedidos.some((p) => p.startsWith('GET'))).toBe(false)
  })
  it('límite casi agotado: espera a que se renueve', async () => {
    const { pedir } = github({ 'a/1': nodo('a/1'), 'a/2': nodo('a/2') }, {}, { quedan: 5 })
    const esperas: number[] = []
    await revisar([f('a/1'), f('a/2')], pedir, { lote: 1, pausa: 0, dormir: async (ms) => void esperas.push(ms) })
    expect(esperas).toHaveLength(1)
  })
  it('nombre raro en el catálogo: no se arma la consulta', async () => {
    const { pedir } = github({})
    await expect(revisarLote([{ id: 'x', r: 'a"/b){', l: null }], pedir, rapido)).rejects.toThrow(/nombre de repo raro/)
  })
})

describe('combinar', () => {
  const h = (r: string, estados: ('archivado' | 'licencia')[] = ['archivado'], detalle = 'archivado') => ({ id: f(r).id, repo: r, estados, detalle })
  it('conserva la fecha de lo que ya estaba igual, marca lo nuevo y quita lo resuelto', () => {
    const previas = { v: 1 as const, revisado: '2026-12-14', marcas: { a__viejo: { repo: 'a/viejo', estados: ['archivado' as const], detalle: 'archivado', desde: '2026-12-01' }, a__sano: { repo: 'a/sano', estados: ['archivado' as const], detalle: 'archivado', desde: '2026-12-01' }, a__otro: { repo: 'a/otro', estados: ['archivado' as const], detalle: 'archivado', desde: '2026-12-01' } } }
    const r = combinar(previas, [h('a/viejo'), h('a/nuevo', ['licencia'], 'licencia: MIT → GPL-3.0')], [f('a/viejo'), f('a/nuevo'), f('a/sano')], '2026-12-21')
    expect(r.marcas.marcas.a__viejo!.desde).toBe('2026-12-01')
    expect(r.marcas.marcas.a__nuevo!.desde).toBe('2026-12-21')
    expect(r.marcas.marcas.a__sano).toBeUndefined()
    // a/otro no se revisó esta vez: se deja como estaba
    expect(r.marcas.marcas.a__otro!.desde).toBe('2026-12-01')
    expect(r.nuevas.map((x) => x.repo)).toEqual(['a/nuevo'])
    expect(r.resueltas).toEqual(['a__sano'])
  })
  it('si cambia lo que pasó, cuenta como nuevo', () => {
    const previas = { v: 1 as const, revisado: null, marcas: { a__b: { repo: 'a/b', estados: ['archivado' as const], detalle: 'archivado', desde: '2026-12-01' } } }
    expect(combinar(previas, [h('a/b', ['archivado', 'licencia'], 'otra cosa')], [f('a/b')], '2026-12-21').nuevas).toHaveLength(1)
  })
})

describe('demasiadas e informe', () => {
  it('más del 3 % (y al menos 4) es demasiado', () => {
    expect(demasiadas(3, 10)).toBe(false)
    expect(demasiadas(372, 12433)).toBe(false)
    expect(demasiadas(373, 12433)).toBe(true)
  })
  it('el informe dice que no borra y marca la licencia copyleft', () => {
    const nuevas = [{ id: 'a__b', repo: 'a/b', estados: ['licencia' as const], detalle: 'licencia: MIT → GPL-3.0', licenciaAntes: 'MIT', licenciaAhora: 'GPL-3.0' }]
    const t = informe({ nuevas, resueltas: ['c__d'], total: combinar(vacias(), nuevas, [f('a/b')], '2026-12-21').marcas, revisadas: 10 })
    expect(t).toContain('no borra ninguna app')
    expect(t).toContain('queda marcada, no se borra')
    expect(t).toContain('[a/b](https://github.com/a/b)')
    expect(t).toContain('- c__d')
  })
})

describe('leerMarcas (lo que muestran las pantallas)', () => {
  const m = (x: Record<string, unknown>) => ({ v: 1, revisado: '2026-12-21', marcas: x })
  it('dice si se oculta, si está archivada o si cambió su licencia; busca por id o por repo', () => {
    const de = leerMarcas(m({
      a__b: { repo: 'a/b', estados: ['no-responde'], detalle: '', desde: 'x' },
      c__d: { repo: 'c/d', estados: ['archivado', 'licencia'], detalle: '', licenciaAntes: 'MIT', licenciaAhora: 'GPL-3.0', desde: 'x' },
      e__f: { repo: 'E/F', estados: ['licencia'], detalle: '', licenciaAhora: null, desde: 'x' },
      g__h: { repo: 'g/h', estados: ['movido'], detalle: '', desde: 'x' },
    }))
    expect(de({ id: 'a__b', r: 'a/b' })).toMatchObject({ oculta: true, archivada: false })
    expect(de({ id: 'c__d', r: 'c/d' })).toEqual({ oculta: false, archivada: true, licenciaCambio: true, licencia: 'GPL-3.0' })
    expect(de({ id: 'otro-id', r: 'e/f' })).toEqual({ oculta: false, archivada: false, licenciaCambio: true, licencia: null })
    expect(de({ id: 'g__h', r: 'g/h' })).toBeNull()
    expect(de({ id: 'x', r: 'x/y' })).toBeNull()
  })
  it('ignora lo que no tiene forma de marca', () => {
    for (const x of [null, 'hola', [], { v: 2, marcas: { a__b: { repo: 'a/b', estados: ['archivado'] } } }, m({ a__b: { repo: 'a/b', estados: 'archivado' } }), m({ a__b: { repo: 'a/b', estados: ['nuevo'] } })]) {
      expect(leerMarcas(x)({ id: 'a__b', r: 'a/b' })).toBeNull()
    }
    expect(leerMarcas(m({ a__b: { repo: 'a/b', estados: ['licencia'], licenciaAhora: '<script>' } }))({ id: 'a__b', r: 'a/b' })?.licencia).toBeNull()
  })
})
