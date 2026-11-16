import { useRef } from 'react'
import { AnimatedBeam, Circle, Icons } from './animated-beam'

/** Demo: varias fuentes que convergen en un nodo central y salen hacia el usuario. */
export default function AnimatedBeamDemo() {
  const containerRef = useRef<HTMLDivElement>(null)
  const in1 = useRef<HTMLDivElement>(null)
  const in2 = useRef<HTMLDivElement>(null)
  const in3 = useRef<HTMLDivElement>(null)
  const hub = useRef<HTMLDivElement>(null)
  const out = useRef<HTMLDivElement>(null)

  return (
    <div
      ref={containerRef}
      className='relative mx-auto flex h-[300px] w-full max-w-[520px] items-center justify-center overflow-hidden rounded-xl border bg-neutral-50 p-10 dark:bg-neutral-900'
    >
      <div className='flex h-full w-full items-stretch justify-between'>
        <div className='flex flex-col justify-between'>
          <Circle ref={in1}>
            <Icons.typescript />
          </Circle>
          <Circle ref={in2}>
            <Icons.reactjs />
          </Circle>
          <Circle ref={in3}>
            <Icons.tailwindcss />
          </Circle>
        </div>
        <div className='flex flex-col justify-center'>
          <Circle ref={hub} className='h-16 w-16'>
            <Icons.logo />
          </Circle>
        </div>
        <div className='flex flex-col justify-center'>
          <Circle ref={out}>
            <Icons.user />
          </Circle>
        </div>
      </div>
      <AnimatedBeam containerRef={containerRef} fromRef={in1} toRef={hub} curvature={-40} duration={4} />
      <AnimatedBeam containerRef={containerRef} fromRef={in2} toRef={hub} duration={4} delay={0.4} />
      <AnimatedBeam containerRef={containerRef} fromRef={in3} toRef={hub} curvature={40} duration={4} delay={0.8} />
      <AnimatedBeam containerRef={containerRef} fromRef={hub} toRef={out} duration={3} gradientStartColor='#ffaa40' gradientStopColor='#9c40ff' />
    </div>
  )
}
