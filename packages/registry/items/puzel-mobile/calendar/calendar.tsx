import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Avatar, Header, IconButton, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type CalendarProps = {
  title?: string
  month?: string
  accent?: string
  dark?: boolean
  startOffset?: number
  days?: number
}

type Ev = { d: number; t: string; h: string; c: string; who?: string[] }
const EVENTS: Ev[] = [
  { d: 14, t: 'Daily del equipo', h: '09:30 – 09:45', c: '#6366f1', who: ['Ana Díaz', 'Luis Peña', 'Rocío Vidal'] },
  { d: 14, t: 'Almuerzo con Benja', h: '13:00 – 14:00', c: '#f59e0b' },
  { d: 14, t: 'Revisión de diseño', h: '16:00 – 17:00', c: '#ec4899', who: ['Paula Reyes', 'Iván Soto'] },
  { d: 15, t: 'Clase de yoga', h: '08:00 – 09:00', c: '#10b981' },
  { d: 18, t: 'Dentista', h: '11:30 – 12:00', c: '#ef4444' },
  { d: 21, t: 'Cumpleaños de la Feña 🎂', h: 'Todo el día', c: '#8b5cf6' },
  { d: 25, t: 'Entrega del proyecto', h: '18:00', c: '#0ea5e9' },
]

/** Calendario mensual con días con eventos, selección de día y agenda del día. */
export function Calendar({ title = 'Agenda', month = 'Noviembre 2026', accent = '#6366f1', dark = false, startOffset = 6, days = 30 }: CalendarProps) {
  const p = pal(dark)
  const [sel, setSel] = useState(14)
  const cells = [...Array.from({ length: Math.max(0, Math.min(6, startOffset)) }, () => 0), ...Array.from({ length: days }, (_, i) => i + 1)]
  const evs = EVENTS.filter((e) => e.d === sel)
  return (
    <PhoneScreen bg={p.bg} dark={dark} header={<Header title={title} large color={p.text} right="＋" />}>
      <View style={{ paddingHorizontal: 18, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt size={17} weight="700" color={p.text} style={{ flex: 1 }}>
            {month}
          </Txt>
          <IconButton icon="‹" color={p.text} size={34} />
          <IconButton icon="›" color={p.text} size={34} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
            <View key={i} style={{ width: '14.28%', alignItems: 'center' }}>
              <Txt size={12} weight="700" color={p.muted}>
                {d}
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6, marginTop: -6 }}>
          {cells.map((d, i) => {
            const on = d === sel
            const has = EVENTS.filter((e) => e.d === d)
            return (
              <View key={i} style={{ width: '14.28%', alignItems: 'center' }}>
                {d ? (
                  <Pressable onPress={() => setSel(d)} style={{ width: 42, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? accent : 'transparent', borderWidth: d === 13 && !on ? 1.5 : 0, borderColor: accent }}>
                    <Txt size={15} weight={on ? '800' : '500'} color={on ? '#ffffff' : i % 7 >= 5 ? p.muted : p.text}>
                      {String(d)}
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 2, height: 5 }}>
                      {has.slice(0, 3).map((e, k) => (
                        <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? '#ffffff' : e.c }} />
                      ))}
                    </View>
                  </Pressable>
                ) : null}
              </View>
            )
          })}
        </View>
        <View style={{ height: 1, backgroundColor: p.border }} />
        <Txt size={16} weight="700" color={p.text}>
          {evs.length ? `${evs.length} evento${evs.length > 1 ? 's' : ''} el ${sel}` : `Sin eventos el ${sel}`}
        </Txt>
        {evs.map((e) => (
          <View key={e.t} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 4, borderRadius: 2, backgroundColor: e.c }} />
            <View style={{ flex: 1, padding: 14, borderRadius: 16, backgroundColor: alpha(e.c, dark ? 0.2 : 0.1), gap: 6 }}>
              <Txt size={15} weight="700" color={p.text}>
                {e.t}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sym c="🕒" size={12} />
                <Txt size={12} color={p.muted}>
                  {e.h}
                </Txt>
              </View>
              {e.who ? (
                <View style={{ flexDirection: 'row' }}>
                  {e.who.map((w, k) => (
                    <View key={w} style={{ marginLeft: k ? -8 : 0, borderRadius: 20, borderWidth: 2, borderColor: p.bg }}>
                      <Avatar name={w} color={['#0ea5e9', '#f97316', '#14b8a6'][k]} size={26} />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}
        {!evs.length ? (
          <View style={{ alignItems: 'center', padding: 24, borderRadius: 18, backgroundColor: p.surface, gap: 6 }}>
            <Sym c="🌤" size={32} />
            <Txt size={13} color={p.muted}>
              Día libre. Aprovecha de descansar.
            </Txt>
          </View>
        ) : null}
      </View>
    </PhoneScreen>
  )
}
