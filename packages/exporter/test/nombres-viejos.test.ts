import { describe, expect, it } from 'vitest'
import { HEIGHT_PROP, VIEW_PROP, idNuevo, migrarPuckData, propsNuevas } from '../src/registry-node'

describe('proyectos de antes de llamarse Puzel', () => {
  it('pasa los ids de librería viejos a los nuevos', () => {
    expect(idNuevo('tgh-mobile/kit')).toBe('puzel-mobile/kit')
    expect(idNuevo('tgh-lottie')).toBe('puzel-lottie')
    expect(idNuevo('shadcn/button')).toBe('shadcn/button')
    expect(idNuevo('tgh-otra/x')).toBe('tgh-otra/x')
  })
  it('renombra las props internas sin pisar las nuevas', () => {
    expect(propsNuevas({ id: 'a', _tghView: 'demo', _tghHeight: 'sm' })).toEqual({ id: 'a', [VIEW_PROP]: 'demo', [HEIGHT_PROP]: 'sm' })
    expect(propsNuevas({ _tghView: 'demo', [VIEW_PROP]: 'component' })).toEqual({ [VIEW_PROP]: 'component' })
  })
  it('recorre contenido, slots y zonas', () => {
    const d = migrarPuckData({
      root: { props: {} },
      content: [{ type: 'tgh-mobile/feed', props: { id: 'f', _tghView: 'demo', children: [{ type: 'tgh-lottie/lottie-loader', props: { id: 'l' } }] } }],
      zones: { 'f:z': [{ type: 'tgh-mobile/kit', props: { id: 'k' } }] },
    })
    expect(d.content[0]).toEqual({ type: 'puzel-mobile/feed', props: { id: 'f', [VIEW_PROP]: 'demo', children: [{ type: 'puzel-lottie/lottie-loader', props: { id: 'l' } }] } })
    expect(d.zones['f:z']![0]!.type).toBe('puzel-mobile/kit')
  })
})
