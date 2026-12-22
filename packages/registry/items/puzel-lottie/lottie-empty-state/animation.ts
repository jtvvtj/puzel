import { animation, ellipse, fill, group, kf, layer, path, rect, star, stroke, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

/**
 * Estado vacío (creado para Puzel): una caja abierta con un documento que flota encima,
 * su sombra que respira y dos destellos. Bucle de 2 s a 60 fps.
 */
export function createEmptyStateAnimation({ color = '#6366f1', surface = '#eef2ff', paper = '#ffffff' } = {}): LottieJSON {
  const P = 120
  const sparkle = (pos: [number, number], d: number, size: number) =>
    layer({
      name: `destello-${d}`,
      p: pos,
      s: kf([0, [0, 0]], [d, [0, 0], 'back'], [d + 20, [100, 100]], [d + 40, [0, 0]], [P, [0, 0]]),
      r: kf([0, 0, 'linear'], [P, 90]),
      shapes: [group([star(4, size, size * 0.38), fill(color)])],
    })

  return animation({
    name: 'puzel-vacio',
    w: 200,
    h: 200,
    op: P,
    layers: [
      sparkle([44, 56], 10, 13),
      sparkle([158, 70], 60, 10),
      layer({
        name: 'caja-frente',
        p: [100, 128],
        shapes: [
          // solapas abiertas
          group([path([[-52, -18], [-70, -38]]), stroke(color, 6)]),
          group([path([[52, -18], [70, -38]]), stroke(color, 6)]),
          // borde de la boca
          group([path([[-52, -18], [52, -18]]), stroke(color, 6)]),
          // cuerpo
          group([rect([104, 60], [0, 12], 12), stroke(color, 6), fill(surface)]),
        ],
      }),
      layer({
        name: 'documento',
        p: kf([0, [100, 74]], [P / 2, [100, 60]], [P, [100, 74]]),
        r: kf([0, -5], [P / 2, 4], [P, -5]),
        shapes: [
          group([path([[-12, -10], [12, -10]]), stroke(color, 5, 60)]),
          group([path([[-12, 2], [12, 2]]), stroke(color, 5, 60)]),
          group([path([[-12, 14], [4, 14]]), stroke(color, 5, 60)]),
          group([rect([48, 58], [0, 2], 8), stroke(color, 5), fill(paper)]),
        ],
      }),
      layer({
        name: 'sombra',
        p: [100, 176],
        shapes: [group([ellipse(kf([0, [96, 12]], [P / 2, [72, 9]], [P, [96, 12]])), fill(color, 16)])],
      }),
    ],
  })
}
