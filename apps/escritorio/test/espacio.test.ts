import { homedir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cuanto, decide, discoDe, libreEn, vigilarEspacio } from '../src/espacio'

const GB = 1024 ** 3
/** Pasa una serie de mediciones (en GB; null: falló) y dice en cuáles se avisó. */
const avisos = (...gb: (number | null)[]) => {
  let avisado = false
  return gb.map((x) => {
    const r = decide(avisado, x === null ? null : x * GB)
    avisado = r.avisado
    return r.avisar
  })
}

describe('cuándo avisar que queda poco espacio', () => {
  it('con espacio de sobra no avisa; justo en 2 GB tampoco', () => {
    expect(avisos(50, 10, 2.5, 2)).toEqual([false, false, false, false])
  })
  it('avisa al bajar de 2 GB y no repite mientras siga baja', () => {
    expect(avisos(5, 1.9, 1.5, 0.3, 0)).toEqual([false, true, false, false, false])
  })
  it('si parte baja, avisa en la primera medición', () => {
    expect(avisos(1, 1)).toEqual([true, false])
  })
  it('si se recupera y vuelve a bajar, avisa otra vez', () => {
    expect(avisos(1, 3, 1, 1)).toEqual([true, false, true, false])
  })
  it('oscilar alrededor de 2 GB no cuenta como recuperarse', () => {
    expect(avisos(1.9, 2.1, 1.9, 2.9, 1.9)).toEqual([true, false, false, false, false])
  })
  it('si falla la medición no avisa ni olvida lo que ya avisó', () => {
    expect(avisos(null, 1, null, 1, 4, null, 1)).toEqual([false, true, false, false, false, false, true])
    expect(decide(false, NaN)).toEqual({ avisado: false, avisar: false })
    expect(decide(true, -1)).toEqual({ avisado: true, avisar: false })
  })
})

describe('qué se mide y cómo se escribe', () => {
  it('en Windows el disco del sistema; en Mac y Linux el de tu carpeta', () => {
    expect(discoDe('win32', { SystemDrive: 'D:' }, 'C:\\Users\\ana')).toBe('D:\\')
    expect(discoDe('win32', {}, 'E:\\Users\\ana')).toBe('E:\\')
    expect(discoDe('win32', {}, '')).toBe('C:\\')
    expect(discoDe('linux', { SystemDrive: 'C:' }, '/home/ana')).toBe('/home/ana')
    expect(discoDe('darwin', {}, '/Users/ana')).toBe('/Users/ana')
  })
  it('mide un disco de verdad, y si la carpeta no existe no lanza', async () => {
    expect(await libreEn(homedir())).toBeGreaterThanOrEqual(0)
    expect(await libreEn('/no/existe/esta/carpeta')).toBeNull()
  })
  it('escribe lo que queda, siempre hacia abajo', () => {
    expect(cuanto(1.99 * GB, 'es')).toBe('1,9 GB')
    expect(cuanto(1.99 * GB, 'en')).toBe('1.9 GB')
    expect(cuanto(1.99 * GB, 'zh')).toBe('1.9 GB')
    expect(cuanto(GB / 2, 'es')).toBe('512 MB')
    expect(cuanto(0, 'es')).toBe('0 MB')
  })
})

describe('el reloj', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const MIN = 60_000

  it('mide al partir y cada minuto, y avisa una vez por bajada', async () => {
    const serie = [5, 1.5, 1.4, 4, 0.5].map((x) => x * GB)
    const mide = vi.fn(async () => serie.shift() ?? null)
    const dichos: string[] = []
    const detiene = vigilarEspacio((q) => dichos.push(q), 'es', mide)
    expect(mide).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(4 * MIN)
    expect(mide).toHaveBeenCalledTimes(5)
    expect(dichos).toEqual(['1,5 GB', '512 MB'])
    detiene()
  })
  it('si medir o avisar lanza, sigue mirando', async () => {
    const mide = vi.fn(async () => GB)
    mide.mockRejectedValueOnce(new Error('sin permiso'))
    const avisa = vi.fn(() => {
      throw new Error('sin avisos')
    })
    const detiene = vigilarEspacio(avisa, 'es', mide)
    await vi.advanceTimersByTimeAsync(2 * MIN)
    expect(mide).toHaveBeenCalledTimes(3)
    expect(avisa).toHaveBeenCalledTimes(1)
    detiene()
  })
  it('no junta mediciones si una tarda', async () => {
    const mide = vi.fn(() => new Promise<number>(() => {}))
    const detiene = vigilarEspacio(() => {}, 'es', mide)
    await vi.advanceTimersByTimeAsync(3 * MIN)
    expect(mide).toHaveBeenCalledTimes(1)
    detiene()
  })
  it('al detenerlo no mide más, ni avisa con una medición que venía en camino', async () => {
    let llega = (_: number) => {}
    const mide = vi.fn(() => new Promise<number>((ok) => (llega = ok)))
    const avisa = vi.fn()
    const detiene = vigilarEspacio(avisa, 'es', mide)
    detiene()
    llega(GB)
    await vi.advanceTimersByTimeAsync(3 * MIN)
    expect(mide).toHaveBeenCalledTimes(1)
    expect(avisa).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('no mantiene vivo el programa', () => {
    vi.useRealTimers()
    const pone = vi.spyOn(globalThis, 'setInterval')
    const detiene = vigilarEspacio(() => {}, 'es', async () => null)
    expect((pone.mock.results[0]!.value as NodeJS.Timeout).hasRef()).toBe(false)
    detiene()
    pone.mockRestore()
  })
})
