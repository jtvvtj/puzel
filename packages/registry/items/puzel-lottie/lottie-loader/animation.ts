import { animation, ellipse, fill, group, kf, layer, stroke, trim, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

export type LoaderVariant = 'spinner' | 'dots'

/**
 * Loaders (creados para Puzel), en bucle perfecto:
 * - spinner: arco que crece y se recoge mientras gira (estilo Material). 1,5 s.
 * - dots: tres puntos que saltan en ola. 1,2 s.
 */
export function createLoaderAnimation({ color = '#6366f1', trackColor = '#e5e7eb', variant = 'spinner' as LoaderVariant } = {}): LottieJSON {
  if (variant === 'dots') {
    const P = 72
    const dot = (i: number) => {
      const d = i * 12
      const x = (i - 1) * 46
      const pos: Array<[number, number[], 'out' | 'in' | 'inOut']> = [
        [d, [x, 0], 'out'],
        [d + 18, [x, -30], 'in'],
        [d + 36, [x, 0], 'inOut'],
        [P, [x, 0], 'inOut'],
      ]
      const op: Array<[number, number]> = [
        [d, 55],
        [d + 18, 100],
        [d + 36, 55],
        [P, 55],
      ]
      // sin keyframes duplicados en t = 0
      if (d > 0) {
        pos.unshift([0, [x, 0], 'inOut'])
        op.unshift([0, 55])
      }
      return group([ellipse([26, 26]), fill(color)], { p: kf(...pos), o: kf(...op) })
    }
    return animation({
      name: 'puzel-loader-puntos',
      w: 200,
      h: 200,
      op: P,
      layers: [layer({ name: 'puntos', p: [100, 112], shapes: [dot(0), dot(1), dot(2)] })],
    })
  }

  const P = 90
  return animation({
    name: 'puzel-loader-spinner',
    w: 200,
    h: 200,
    op: P,
    layers: [
      layer({
        name: 'arco',
        p: [100, 100],
        r: kf([0, 0, 'linear'], [P, 360]),
        shapes: [
          group([
            ellipse([120, 120]),
            stroke(color, 14),
            // el arco mide 5% al inicio y al final; el offset compensa los 270° que avanza
            trim(kf([0, 0], [P / 2, 0], [P, 75]), kf([0, 5], [P / 2, 80], [P, 80]), kf([0, 0, 'linear'], [P, 90])),
          ]),
        ],
      }),
      layer({ name: 'pista', p: [100, 100], shapes: [group([ellipse([120, 120]), stroke(trackColor, 14)])] }),
    ],
  })
}
