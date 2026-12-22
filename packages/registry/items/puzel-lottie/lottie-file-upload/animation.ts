import { animation, ellipse, fill, group, kf, layer, path, rect, stroke, trim, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

/**
 * Carga de archivo (creada para Puzel): una nube con una flecha que sube en bucle y una
 * estela que se dibuja detrás. Bucle de 1,5 s a 60 fps.
 */
export function createUploadAnimation({ color = '#6366f1', cloud = '#e0e7ff', arrow = '#ffffff' } = {}): LottieJSON {
  const P = 90
  return animation({
    name: 'puzel-subir',
    w: 200,
    h: 200,
    op: P,
    layers: [
      layer({
        name: 'flecha',
        p: [100, 118],
        shapes: [
          group(
            [
              group([path([[-14, -2], [0, -16], [14, -2]]), stroke(arrow, 7)]),
              group([path([[0, -14], [0, 22]]), stroke(arrow, 7)]),
              group([ellipse([44, 44], [0, 2]), fill(color)]),
            ],
            {
              p: kf([0, [0, 6], 'out'], [36, [0, -8], 'inOut'], [60, [0, -4], 'inOut'], [P, [0, 6]]),
            },
          ),
        ],
      }),
      layer({
        name: 'estela',
        p: [100, 118],
        shapes: [
          group([path([[0, 60], [0, 34]]), stroke(color, 4, 50), trim(kf([0, 0], [30, 0, 'out'], [70, 100], [P, 100]), kf([0, 0, 'out'], [40, 100], [P, 100]))]),
        ],
      }),
      layer({
        name: 'nube',
        p: [100, 104],
        s: kf([0, [100, 100]], [36, [103, 103]], [P, [100, 100]]),
        shapes: [
          group([
            ellipse([70, 70], [-6, -20]),
            ellipse([50, 50], [-38, 0]),
            ellipse([54, 54], [34, -2]),
            rect([118, 44], [-2, 14], 22),
            fill(cloud),
          ]),
        ],
      }),
    ],
  })
}
