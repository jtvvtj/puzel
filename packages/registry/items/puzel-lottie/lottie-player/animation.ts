import { animation, ellipse, fill, group, kf, layer, stroke, type LottieJSON } from './lottie-kit'

/**
 * Animación de ejemplo del player (creada para Puzel): un orbe que respira, ondas que se
 * expanden en bucle continuo y un satélite en órbita. 2 s a 60 fps.
 */
export function createOrbAnimation({ color = '#6366f1', accent = '#22d3ee' } = {}): LottieJSON {
  const P = 120

  // Onda en bucle perfecto: cada una arranca desfasada `d` frames y salta al inicio con hold.
  const ring = (d: number) => {
    const at = (phase: number) => ({ size: 50 + 140 * phase, op: 70 * (1 - phase) })
    const start = at(d / P)
    const end = at(1)
    const zero = at(0)
    const loop = <T extends number | number[]>(a: T, b: T, z: T) =>
      d === 0 ? kf([0, a, 'linear'], [P, b]) : kf([0, a, 'linear'], [P - d, b, 'hold'], [P - d + 1, z, 'linear'], [P, a])
    return layer({
      name: `onda-${d}`,
      p: [100, 100],
      shapes: [
        group([
          ellipse(loop([start.size, start.size], [end.size, end.size], [zero.size, zero.size])),
          stroke(accent, 3, loop(start.op, end.op, zero.op)),
        ]),
      ],
    })
  }

  return animation({
    name: 'puzel-orbe',
    w: 200,
    h: 200,
    op: P,
    layers: [
      layer({
        name: 'satélite',
        p: [100, 100],
        r: kf([0, 0, 'linear'], [P, 360]),
        shapes: [group([ellipse([12, 12], [0, -62]), fill(accent)])],
      }),
      layer({
        name: 'orbe',
        p: [100, 100],
        s: kf([0, [100, 100]], [P / 2, [114, 114]], [P, [100, 100]]),
        shapes: [
          group([ellipse([36, 36], [-8, -8]), fill('#ffffff', 35)]),
          group([ellipse([72, 72]), fill(color)]),
          group([ellipse([92, 92]), fill(color, 25)]),
        ],
      }),
      ring(0),
      ring(40),
      ring(80),
    ],
  })
}
