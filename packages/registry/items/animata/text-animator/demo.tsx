import TextAnimator, { type TextAnimationSpec } from './text-animator'

/* Demo propia (Animata no trae historia para el motor): preset "blur-out-up" con textos en español. */
const SPEC: TextAnimationSpec = {
  id: 'demo-blur-out-up',
  target: 'per-word',
  enter: {
    durationMs: 560,
    staggerMs: 28,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    from: { opacity: 0, yPx: 10, blurPx: 6 },
    to: { opacity: 1, yPx: 0, blurPx: 0 },
  },
  exit: {
    durationMs: 480,
    staggerMs: 24,
    easing: 'cubic-bezier(0.64, 0, 0.78, 0)',
    from: { opacity: 1, yPx: 0, blurPx: 0 },
    to: { opacity: 0, yPx: -14, blurPx: 8 },
  },
  swap: { mode: 'sequential', microDelayMs: 35 },
}

export default function Demo() {
  return (
    <TextAnimator
      spec={SPEC}
      samples={['Diseña con movimiento.', 'Cada palabra entra a su ritmo.', 'Y se va con suavidad.']}
      speed={0.72}
      holdMs={550}
      gapMs={320}
      className="text-animator-demo h-80 w-[32rem] max-w-full rounded-lg border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
    />
  )
}
