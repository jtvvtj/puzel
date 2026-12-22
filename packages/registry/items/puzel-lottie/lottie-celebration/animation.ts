import { animation, ellipse, fill, group, kf, layer, rect, seeded, star, stroke, type LottieJSON } from '@reg/puzel-lottie/lottie-player/lottie-kit'

export const CELEBRATION_COLORS = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']

/**
 * Celebración (creada para Puzel): onda expansiva, estrella que salta y una explosión de
 * confeti que cae girando y se desvanece. 2,5 s a 60 fps. Determinista (semilla fija).
 */
export function createCelebrationAnimation({ colors = CELEBRATION_COLORS, star: starColor = '#f59e0b', pieces = 28, seed = 7 } = {}): LottieJSON {
  const P = 150
  const rnd = seeded(seed)
  const palette = colors.length ? colors : CELEBRATION_COLORS

  const confetti = Array.from({ length: pieces }, (_, i) => {
    const angle = (i / pieces) * Math.PI * 2 + rnd() * 0.4
    const dist = 70 + rnd() * 60
    const bx = Math.cos(angle) * dist
    const by = Math.sin(angle) * dist * 0.8 - 30
    const fall = 60 + rnd() * 70
    const drift = (rnd() - 0.5) * 40
    const spin = (rnd() > 0.5 ? 1 : -1) * (360 + rnd() * 540)
    const c = palette[i % palette.length]!
    const shape = i % 3 === 0 ? ellipse([9, 9]) : rect([7 + rnd() * 5, 12 + rnd() * 6], [0, 0], 1.5)
    const delay = Math.round(rnd() * 6)
    return group([shape, fill(c)], {
      p: kf([0, [0, 0]], [8 + delay, [0, 0], 'out'], [40 + delay, [bx, by], 'linear'], [P - 10, [bx + drift, by + fall]]),
      r: kf([0, 0, 'linear'], [P - 10, spin]),
      s: kf([0, [0, 0]], [8 + delay, [0, 0], 'out'], [20 + delay, [100, 100]], [P - 10, [70, 70]]),
      o: kf([0, 100], [100, 100], [P - 10, 0]),
    })
  })

  return animation({
    name: 'puzel-celebracion',
    w: 300,
    h: 300,
    op: P,
    layers: [
      layer({ name: 'confeti', p: [150, 150], shapes: confetti }),
      layer({
        name: 'estrella',
        p: [150, 150],
        s: kf([0, [0, 0], 'back'], [24, [120, 120]], [36, [100, 100]], [P - 30, [100, 100]], [P - 10, [0, 0]]),
        r: kf([0, -40, 'out'], [30, 0]),
        shapes: [
          group([star(5, 22, 10, [-10, -10]), fill('#ffffff', 40)], { s: [40, 40] }),
          group([star(5, 46, 21), fill(starColor)]),
        ],
      }),
      layer({
        name: 'onda',
        p: [150, 150],
        shapes: [group([ellipse(kf([0, [30, 30], 'out'], [36, [250, 250]])), stroke(starColor, kf([0, 14, 'out'], [36, 0]), kf([0, 90], [36, 0]))])],
      }),
    ],
  })
}
