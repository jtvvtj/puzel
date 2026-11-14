import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Header, PhoneScreen, Sym, Txt, alpha } from '@reg/tgh-mobile/kit/kit'

export type MeditationProps = {
  title?: string
  subtitle?: string
  accent?: string
  bg?: string
  minutes?: number
}

const PHASES = [
  { l: 'Inhala', s: 4 },
  { l: 'Sostén', s: 4 },
  { l: 'Exhala', s: 6 },
]

/** Sesión de respiración guiada: círculo que se expande/contrae, fases y temporizador. */
export function Meditation({ title = 'Respiración 4·4·6', subtitle = 'Para bajar la ansiedad antes de dormir', accent = '#a78bfa', bg = '#1e1b4b', minutes = 5 }: MeditationProps) {
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState(0)
  const [left, setLeft] = useState(minutes * 60)
  useEffect(() => setLeft(minutes * 60), [minutes])
  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => setPhase((phase + 1) % PHASES.length), PHASES[phase]!.s * 1000)
    return () => clearTimeout(id)
  }, [running, phase])
  useEffect(() => {
    if (!running || left <= 0) return
    const id = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(id)
  }, [running, left])
  const big = running && phase !== 2
  const ph = PHASES[phase]!
  return (
    <PhoneScreen bg={bg} dark scroll={false} backgroundImage={`radial-gradient(circle at 50% 35%, ${alpha(accent, 0.35)} 0%, ${bg} 60%)`}>
      <Header left="✕" right="♡" color="#ffffff" />
      <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 24 }}>
        <Txt size={24} weight="800" color="#ffffff" align="center">
          {title}
        </Txt>
        <Txt size={14} color="rgba(255,255,255,0.7)" align="center">
          {subtitle}
        </Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 300, height: 300, alignItems: 'center', justifyContent: 'center' }}>
          {[1, 0.78, 0.56].map((k, i) => (
            <View
              key={k}
              style={{
                position: 'absolute',
                width: 300 * k,
                height: 300 * k,
                borderRadius: 300,
                backgroundColor: alpha(accent, 0.12 + i * 0.1),
                transform: [{ scale: big ? 1 : 0.62 }],
                transitionProperty: 'transform',
                transitionDuration: `${ph.s}s`,
                transitionTimingFunction: 'ease-in-out',
              }}
            />
          ))}
          <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 60px ${alpha(accent, 0.7)}` }}>
            <Txt size={20} weight="800" color="#1e1b4b">
              {running ? ph.l : 'Listo'}
            </Txt>
            {running ? (
              <Txt size={12} weight="600" color="#1e1b4b">
                {ph.s} segundos
              </Txt>
            ) : null}
          </View>
        </View>
      </View>
      <View style={{ alignItems: 'center', gap: 18, paddingBottom: 24 }}>
        <Txt size={40} weight="400" color="#ffffff" style={{ letterSpacing: 2 }}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 28 }}>
          <Pressable onPress={() => { setLeft(minutes * 60); setPhase(0) }}>
            <Sym c="↺" size={24} color="rgba(255,255,255,0.75)" />
          </Pressable>
          <Pressable onPress={() => setRunning(!running)} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
            <Sym c={running ? '❚❚' : '▶'} size={26} color={bg} />
          </Pressable>
          <Sym c="♫" size={24} color="rgba(255,255,255,0.75)" />
        </View>
        <Txt size={12} color="rgba(255,255,255,0.6)">
          Sonido de fondo: lluvia en el bosque valdiviano
        </Txt>
      </View>
    </PhoneScreen>
  )
}
