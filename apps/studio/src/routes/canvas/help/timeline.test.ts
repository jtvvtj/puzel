import { describe, expect, it } from 'vitest'
import { CHAPTERS, HERO_EDITED, TYPE_MS, buildTimeline, captionAt, chapterAt, stateAt, typed } from './timeline'

const tl = buildTimeline()

describe('guion del video de ayuda', () => {
  it('la duración total es la suma de los capítulos y cada uno empieza donde termina el anterior', () => {
    expect(tl.total).toBe(CHAPTERS.reduce((n, c) => n + c.duration, 0))
    expect(tl.starts[1]).toBe(CHAPTERS[0]!.duration)
    expect(chapterAt(tl, tl.starts[3]!)).toBe(3)
    expect(chapterAt(tl, tl.starts[3]! - 1)).toBe(2)
  })
  it('el estado depende solo del tiempo (se puede saltar a cualquier punto)', () => {
    const t = tl.starts[3]! + 4000
    expect(stateAt(tl, t)).toEqual(stateAt(tl, t))
    const { state } = stateAt(tl, tl.starts[2]! + 9000)
    expect(state.blocks.map((b) => b.id)).toEqual(['s1', 't1', 'h1'])
  })
  it('lo escrito en un capítulo queda completo en los siguientes', () => {
    const { state, local } = stateAt(tl, tl.starts[4]! + 10)
    expect(typed(state.heroTitle, local, TYPE_MS.title)).toBe(HERO_EDITED)
  })
  it('Estructura reordena: el hero queda primero', () => {
    const { state } = stateAt(tl, tl.starts[5]!)
    expect(state.blocks[0]!.id).toBe('h1')
  })
  it('subtítulos: el último cuyo instante ya pasó', () => {
    const ch = CHAPTERS[1]!
    expect(captionAt(ch, 10)?.at).toBe(0)
    expect(captionAt(ch, 3600)?.at).toBe(3500)
  })
  it('ningún clic queda arrastrado de un capítulo a otro', () => {
    for (let k = 1; k < CHAPTERS.length; k++) expect(stateAt(tl, tl.starts[k]!).state.press).toBeNull()
  })
})
