import type { ReactNode } from 'react'
import { View } from 'react-native-web'
import { Progress } from '@reg/gluestack/progress/progress'
import { Avatar, Card, IconButton, PhoneScreen, SectionTitle, Sym, TabBar, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type FitnessDashboardProps = {
  userName?: string
  steps?: number
  stepsGoal?: number
  calories?: number
  accent?: string
  dark?: boolean
}

/** Anillo de un solo trazo dibujado con bordes (sin SVG, portátil a React Native). */
function Ring({ pct, size, color, track, children }: { pct: number; size: number; color: string; track: string; children?: ReactNode }) {
  const deg = Math.min(100, pct) * 3.6
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: track, backgroundImage: `conic-gradient(${color} ${deg}deg, ${track} ${deg}deg)`, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size - 26, height: size - 26, borderRadius: size, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  )
}

/** Panel de actividad: anillo de pasos, métricas diarias, frecuencia cardíaca y entrenamientos. */
export function FitnessDashboard({ userName = 'Martín', steps = 8432, stepsGoal = 10000, calories = 1840, accent = '#84cc16', dark = true }: FitnessDashboardProps) {
  const p = pal(dark)
  const pct = (steps / Math.max(1, stepsGoal)) * 100
  const heart = [62, 70, 68, 95, 120, 132, 110, 88, 76, 72, 80, 74]
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} muted={p.muted} items={[{ icon: '◎', label: 'Hoy' }, { icon: '🏃', label: 'Entrenar' }, { icon: '📈', label: 'Progreso' }, { icon: '◉', label: 'Perfil' }]} />}
    >
      <View style={{ paddingHorizontal: 18, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt size={13} color={p.muted}>
              Viernes 14 de noviembre
            </Txt>
            <Txt size={24} weight="800" color={p.text}>
              ¡Vamos, {userName}! 💪
            </Txt>
          </View>
          <Avatar name={`${userName} Vega`} color={accent} size={44} />
        </View>
        <Card bg={p.card} border={p.border} pad={18}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <Ring pct={pct} size={136} color={accent} track={p.surface}>
              <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: p.card, alignItems: 'center', justifyContent: 'center' }}>
                <Sym c="👟" size={20} />
                <Txt size={22} weight="800" color={p.text}>
                  {steps.toLocaleString('es-CL')}
                </Txt>
                <Txt size={11} color={p.muted}>
                  de {stepsGoal.toLocaleString('es-CL')}
                </Txt>
              </View>
            </Ring>
            <View style={{ flex: 1, gap: 12 }}>
              {[
                ['🔥', `${calories.toLocaleString('es-CL')} kcal`, 'Calorías', '#f97316', 74],
                ['⏱', '48 min', 'Activo', '#22d3ee', 80],
                ['📍', '6,1 km', 'Distancia', '#a78bfa', 61],
              ].map(([i, v, l, c, pc]) => (
                <View key={String(l)} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Sym c={String(i)} size={13} />
                    <Txt size={14} weight="800" color={p.text}>
                      {String(v)}
                    </Txt>
                    <Txt size={11} color={p.muted}>
                      {String(l)}
                    </Txt>
                  </View>
                  <Progress value={Number(pc)} color={String(c)} size="sm" />
                </View>
              ))}
            </View>
          </View>
        </Card>
        <Card bg={p.card} border={p.border}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Sym c="❤" size={16} color="#ef4444" />
            <Txt size={15} weight="700" color={p.text} style={{ flex: 1, marginLeft: 8 }}>
              Frecuencia cardíaca
            </Txt>
            <Txt size={20} weight="800" color={p.text}>
              74
            </Txt>
            <Txt size={12} color={p.muted}>
              {' '}lpm
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 5 }}>
            {heart.map((h, i) => (
              <View key={i} style={{ flex: 1, height: `${(h / 140) * 100}%`, borderRadius: 4, backgroundColor: h > 100 ? '#ef4444' : alpha('#ef4444', 0.35) }} />
            ))}
          </View>
        </Card>
        <View>
          <SectionTitle title="Entrenamientos sugeridos" action="Ver todos" color={p.text} accent={accent} />
          {[
            ['🧘', 'Movilidad matutina', '15 min · Principiante', '#22d3ee'],
            ['🏃', 'Intervalos en el Parque Forestal', '32 min · Intermedio', accent],
            ['🏋️', 'Fuerza tren superior', '40 min · Avanzado', '#f97316'],
          ].map(([e, t, d, c]) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <View style={{ width: 50, height: 50, borderRadius: 16, backgroundColor: alpha(c!, 0.18), alignItems: 'center', justifyContent: 'center' }}>
                <Sym c={e!} size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="700" color={p.text}>
                  {t}
                </Txt>
                <Txt size={12} color={p.muted}>
                  {d}
                </Txt>
              </View>
              <IconButton icon="▶" color={dark ? '#0b0b10' : '#ffffff'} bg={c} size={36} />
            </View>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
