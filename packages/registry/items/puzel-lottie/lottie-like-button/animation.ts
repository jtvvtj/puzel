import { animation, ellipse, fill, group, kf, layer, path, stroke, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

/** Mismo corazón en SVG (viewBox centrado en el origen) para el estado sin marcar. */
export const HEART_SVG_PATH = 'M0 30C-50 5-40-36 0-12C40-36 50 5 0 30Z'

/** Corazón centrado en el origen (≈ 68×56), trazado con dos curvas bezier. */
export const heartPath = () =>
  path(
    [
      [0, 30],
      [0, -12],
    ],
    true,
    [
      [50, -25, -50, -25],
      [-40, -24, 40, -24],
    ],
  )

/**
 * "Me gusta" (creado para Puzel): el corazón entra con rebote mientras una onda y siete
 * partículas salen disparadas. 1 s a 60 fps, para reproducir una vez al marcar.
 */
export function createLikeAnimation({ color = '#f43f5e', accent = '#fb923c' } = {}): LottieJSON {
  const dots = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 - Math.PI / 2
    const out = (r: number) => [Math.cos(a) * r, Math.sin(a) * r]
    return group([ellipse([10, 10]), fill(i % 2 ? accent : color)], {
      p: kf([0, out(30)], [8, out(30), 'out'], [34, out(84)]),
      s: kf([0, [0, 0]], [8, [100, 100]], [20, [100, 100]], [36, [0, 0]]),
    })
  })

  return animation({
    name: 'puzel-me-gusta',
    w: 200,
    h: 200,
    op: 60,
    layers: [
      layer({ name: 'partículas', p: [100, 104], shapes: dots }),
      layer({
        name: 'corazón',
        p: [100, 102],
        s: kf([0, [0, 0], 'back'], [18, [125, 125]], [28, [92, 92]], [38, [100, 100]]),
        shapes: [group([heartPath(), fill(color)])],
      }),
      layer({
        name: 'onda',
        p: [100, 100],
        shapes: [
          group([
            ellipse(kf([0, [20, 20], 'out'], [22, [130, 130]])),
            stroke(accent, kf([0, 22, 'out'], [22, 0]), kf([0, 100], [16, 100], [22, 0])),
          ]),
        ],
      }),
    ],
  })
}
