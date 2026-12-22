import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, Card, Header, PhoneScreen, Stepper, Sym, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type RestaurantReservationProps = {
  restaurant?: string
  cuisine?: string
  accent?: string
  dark?: boolean
  ctaLabel?: string
}

const DAYS = ['Hoy', 'Mañana', 'Dom 16', 'Lun 17', 'Mar 18']
const TIMES = ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30']
const FULL = new Set(['20:00', '21:00'])
const ZONES = [
  ['🪟', 'Salón'],
  ['🌿', 'Terraza'],
  ['🍷', 'Barra'],
]

/** Reserva de mesa: día, hora con disponibilidad, comensales, zona y nota especial. */
export function RestaurantReservation({ restaurant = 'Bistró Lastarria', cuisine = 'Cocina de autor · $$$', accent = '#b91c1c', dark = false, ctaLabel = 'Confirmar reserva' }: RestaurantReservationProps) {
  const p = pal(dark)
  const [day, setDay] = useState(0)
  const [time, setTime] = useState('20:30')
  const [people, setPeople] = useState(2)
  const [zone, setZone] = useState(1)
  const [ok, setOk] = useState(false)
  return (
    <PhoneScreen
      bg={p.surface}
      dark={dark}
      header={<Header left="‹" title="Reservar mesa" right="↗" color={p.text} />}
      footer={
        <View style={{ padding: 16, paddingBottom: 8, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border, gap: 8 }}>
          {ok ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
              <Sym c="✅" size={14} />
              <Txt size={13} weight="700" color="#16a34a">
                Reserva confirmada · te enviamos un correo
              </Txt>
            </View>
          ) : null}
          <Btn label={ok ? 'Agregar al calendario' : `${ctaLabel} · ${time}`} color={accent} onPress={() => setOk(true)} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <Card bg={p.card} border={p.border} pad={12}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Thumb color={accent} emoji="🍽️" size={70} radius={16} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={17} weight="800" color={p.text}>
                {restaurant}
              </Txt>
              <Txt size={13} color={p.muted}>
                {cuisine}
              </Txt>
              <Txt size={12} weight="700" color="#f59e0b">
                ★ 4,8 · José Victorino Lastarria 307
              </Txt>
            </View>
          </View>
        </Card>
        <View style={{ gap: 10 }}>
          <Txt size={15} weight="700" color={p.text}>
            ¿Cuándo?
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {DAYS.map((d, i) => (
              <Pressable key={d} onPress={() => setDay(i)} style={{ flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: day === i ? p.text : p.card, borderWidth: 1, borderColor: day === i ? p.text : p.border }}>
                <Txt size={12} weight="700" color={day === i ? p.bg : p.text}>
                  {d}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ gap: 10 }}>
          <Txt size={15} weight="700" color={p.text}>
            Hora
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TIMES.map((t) => {
              const full = FULL.has(t)
              const on = t === time
              return (
                <Pressable key={t} onPress={() => !full && setTime(t)} style={{ width: '23%', height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? accent : full ? 'transparent' : alpha(accent, 0.08), borderWidth: 1, borderColor: on ? accent : full ? p.border : alpha(accent, 0.25), opacity: full ? 0.5 : 1 }}>
                  <Txt size={13} weight="700" color={on ? '#ffffff' : full ? p.muted : accent} style={{ textDecorationLine: full ? 'line-through' : 'none' }}>
                    {t}
                  </Txt>
                </Pressable>
              )
            })}
          </View>
        </View>
        <Card bg={p.card} border={p.border}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="700" color={p.text}>
                Comensales
              </Txt>
              <Txt size={12} color={p.muted}>
                Grupos de más de 8: llámanos
              </Txt>
            </View>
            <Stepper value={people} min={1} max={8} onChange={setPeople} color={p.text} bg={p.surface} />
          </View>
        </Card>
        <View style={{ gap: 10 }}>
          <Txt size={15} weight="700" color={p.text}>
            Zona preferida
          </Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {ZONES.map(([i, l], k) => (
              <Pressable key={l} onPress={() => setZone(k)} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: 16, borderWidth: 2, borderColor: zone === k ? accent : p.border, backgroundColor: p.card }}>
                <Sym c={i!} size={22} />
                <Txt size={13} weight="700" color={zone === k ? accent : p.text}>
                  {l}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </PhoneScreen>
  )
}
