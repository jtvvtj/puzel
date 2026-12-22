import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, IconButton, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type WorkoutDetailProps = {
  title?: string
  level?: string
  accent?: string
  dark?: boolean
  restSeconds?: number
}

const EXERCISES = [
  { n: 'Sentadillas con salto', d: '3 × 12', e: '🦵' },
  { n: 'Flexiones de brazos', d: '3 × 10', e: '💪' },
  { n: 'Plancha abdominal', d: '3 × 45 s', e: '🧱' },
  { n: 'Zancadas alternas', d: '3 × 16', e: '🚶' },
  { n: 'Burpees', d: '3 × 8', e: '🔥' },
  { n: 'Estiramiento final', d: '5 min', e: '🧘' },
]

/** Detalle de rutina con resumen, lista de ejercicios marcables y temporizador de descanso. */
export function WorkoutDetail({ title = 'Cuerpo completo en casa', level = 'Intermedio', accent = '#f97316', dark = false, restSeconds = 45 }: WorkoutDetailProps) {
  const p = pal(dark)
  const [done, setDone] = useState<Record<number, boolean>>({ 0: true, 1: true })
  const [rest, setRest] = useState(0)
  useEffect(() => {
    if (rest <= 0) return
    const id = setTimeout(() => setRest(rest - 1), 1000)
    return () => clearTimeout(id)
  }, [rest])
  const count = Object.values(done).filter(Boolean).length
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={
        <View style={{ padding: 16, paddingBottom: 8, gap: 10, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border }}>
          {rest > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10, borderRadius: 14, backgroundColor: alpha(accent, 0.12) }}>
              <Sym c="⏳" size={16} />
              <Txt size={14} weight="700" color={accent}>
                Descanso: 0:{String(rest).padStart(2, '0')}
              </Txt>
            </View>
          ) : null}
          <Btn label={count === EXERCISES.length ? '¡Rutina completada! 🎉' : `Continuar · ${count}/${EXERCISES.length}`} color={accent} />
        </View>
      }
    >
      <View style={{ height: 230, marginHorizontal: 14, borderRadius: 28, overflow: 'hidden', backgroundColor: accent, backgroundImage: `linear-gradient(150deg, #fde047, ${accent} 55%, #be123c)`, padding: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton icon="‹" color="#ffffff" bg="rgba(0,0,0,0.2)" />
          <IconButton icon="♡" color="#ffffff" bg="rgba(0,0,0,0.2)" />
        </View>
        <View style={{ position: 'absolute', right: 20, bottom: 10 }}>
          <Sym c="🏋️" size={110} />
        </View>
        <View style={{ position: 'absolute', left: 18, bottom: 18, gap: 6 }}>
          <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)' }}>
            <Txt size={11} weight="800" color="#ffffff">
              {level.toUpperCase()}
            </Txt>
          </View>
          <Txt size={24} weight="800" color="#ffffff" style={{ maxWidth: 220 }}>
            {title}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginHorizontal: 18, marginTop: 16, gap: 10 }}>
        {[
          ['⏱', '28 min'],
          ['🔥', '320 kcal'],
          ['🧩', `${EXERCISES.length} ejercicios`],
        ].map(([i, v]) => (
          <View key={v} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 16, backgroundColor: p.surface }}>
            <Sym c={i!} size={18} />
            <Txt size={13} weight="700" color={p.text}>
              {v}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ paddingHorizontal: 18, marginTop: 18, gap: 10 }}>
        <Txt size={17} weight="800" color={p.text}>
          Ejercicios
        </Txt>
        {EXERCISES.map((x, i) => {
          const on = !!done[i]
          return (
            <View key={x.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: on ? alpha(accent, 0.4) : p.border, backgroundColor: on ? alpha(accent, 0.06) : p.card }}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Sym c={x.e} size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="700" color={p.text} style={{ textDecorationLine: on ? 'line-through' : 'none' }}>
                  {x.n}
                </Txt>
                <Txt size={12} color={p.muted}>
                  {x.d}
                </Txt>
              </View>
              <Pressable
                onPress={() => {
                  setDone({ ...done, [i]: !on })
                  if (!on) setRest(restSeconds)
                }}
                style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: on ? accent : p.border, backgroundColor: on ? accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}
              >
                {on ? <Sym c="✓" size={14} color="#ffffff" /> : null}
              </Pressable>
            </View>
          )
        })}
      </View>
    </PhoneScreen>
  )
}
