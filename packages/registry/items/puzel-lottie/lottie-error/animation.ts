import { animation, ellipse, fill, group, kf, layer, path, stroke, trim, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

/**
 * Error (creado para Puzel): se dibuja el círculo, se trazan las dos líneas de la X y el
 * conjunto tiembla como un "no". 1,6 s a 60 fps.
 */
export function createErrorAnimation({ color = '#dc2626' } = {}): LottieJSON {
  return animation({
    name: 'puzel-error',
    w: 200,
    h: 200,
    op: 96,
    layers: [
      layer({
        name: 'error',
        p: kf(
          [0, [100, 100]],
          [58, [100, 100]],
          [63, [90, 100]],
          [68, [110, 100]],
          [73, [93, 100]],
          [78, [107, 100]],
          [83, [97, 100]],
          [88, [100, 100]],
        ),
        shapes: [
          group([path([[-20, -20], [20, 20]]), stroke(color, 11), trim(0, kf([30, 0, 'out'], [46, 100]))]),
          group([path([[20, -20], [-20, 20]]), stroke(color, 11), trim(0, kf([40, 0, 'out'], [56, 100]))]),
          group([ellipse([110, 110]), stroke(color, 7), trim(0, kf([0, 0, 'out'], [32, 100]))], { r: -90 }),
          group([ellipse([110, 110]), fill(color, 12)], { s: kf([14, [0, 0], 'back'], [40, [100, 100]]) }),
        ],
      }),
    ],
  })
}
