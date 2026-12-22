import { animation, ellipse, fill, group, kf, layer, path, stroke, trim, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

/**
 * Check de éxito (creado para Puzel): el círculo se dibuja, aparece el disco, se traza el
 * check con un pequeño rebote y salen destellos. 1,5 s a 60 fps.
 */
export function createSuccessAnimation({ color = '#16a34a' } = {}): LottieJSON {
  const sparks = Array.from({ length: 8 }, (_, i) =>
    group([path([[0, -66], [0, -80]]), stroke(color, 5), trim(kf([62, 0], [82, 100, 'out']), kf([54, 0], [70, 100, 'out']))], { r: i * 45 }),
  )

  return animation({
    name: 'puzel-exito',
    w: 200,
    h: 200,
    op: 90,
    layers: [
      layer({ name: 'destellos', p: [100, 100], ip: 50, shapes: sparks }),
      layer({
        name: 'check',
        p: [100, 100],
        s: kf([0, [100, 100]], [52, [100, 100]], [62, [112, 112], 'out'], [76, [100, 100]]),
        shapes: [
          group([path([[-26, 2], [-8, 20], [28, -18]]), stroke(color, 11), trim(0, kf([28, 0, 'out'], [52, 100]))]),
          group([ellipse([110, 110]), stroke(color, 7), trim(0, kf([0, 0, 'out'], [32, 100]))], { r: -90 }),
          group([ellipse([110, 110]), fill(color, 14)], { s: kf([14, [0, 0], 'back'], [40, [100, 100]]) }),
        ],
      }),
    ],
  })
}
