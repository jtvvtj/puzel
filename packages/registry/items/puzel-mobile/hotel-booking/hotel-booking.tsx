import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native-web'
import { Avatar, Btn, IconButton, PhoneScreen, Stepper, Sym, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type HotelBookingProps = {
  name?: string
  location?: string
  pricePerNight?: number
  accent?: string
  dark?: boolean
  rating?: number
}

const AMENITIES = [
  ['📶', 'Wifi'],
  ['🏊', 'Piscina'],
  ['🍳', 'Desayuno'],
  ['🅿️', 'Estacionamiento'],
  ['♨️', 'Tinaja'],
]
const DATES = [
  ['Vie', 14],
  ['Sáb', 15],
  ['Dom', 16],
  ['Lun', 17],
  ['Mar', 18],
  ['Mié', 19],
  ['Jue', 20],
] as const

/** Reserva de alojamiento: galería, servicios, selección de fechas y huéspedes con total calculado. */
export function HotelBooking({ name = 'Lodge Lago Llanquihue', location = 'Puerto Varas, Los Lagos', pricePerNight = 89000, accent = '#0891b2', dark = false, rating = 4.9 }: HotelBookingProps) {
  const p = pal(dark)
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(3)
  const [guests, setGuests] = useState(2)
  const [fav, setFav] = useState(false)
  const nights = Math.max(1, to - from)
  const total = nights * pricePerNight + (guests > 2 ? (guests - 2) * 15000 * nights : 0)
  const pick = (i: number) => {
    if (i <= from || i - from > 5) {
      setFrom(i)
      setTo(Math.min(DATES.length - 1, i + 1))
    } else setTo(i)
  }
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: p.border, backgroundColor: p.bg }}>
          <View>
            <Txt size={20} weight="800" color={p.text}>
              ${total.toLocaleString('es-CL')}
            </Txt>
            <Txt size={12} color={p.muted}>
              {nights} noche{nights > 1 ? 's' : ''} · {guests} huésped{guests > 1 ? 'es' : ''}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Btn label="Reservar" color={accent} />
          </View>
        </View>
      }
    >
      <View style={{ marginHorizontal: 14 }}>
        <Thumb color="#0e7490" emoji="🏔️" w="100%" h={250} radius={26} />
        <View style={{ position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton icon="‹" color={p.text} bg={p.bg} />
          <IconButton icon={fav ? '♥' : '♡'} color={fav ? '#e11d48' : p.text} bg={p.bg} onPress={() => setFav(!fav)} />
        </View>
        <View style={{ position: 'absolute', bottom: 12, right: 12, flexDirection: 'row', gap: 6 }}>
          {['#155e75', '#0f766e', '#334155'].map((c, i) => (
            <View key={c} style={{ borderRadius: 12, borderWidth: 2, borderColor: '#ffffff' }}>
              <Thumb color={c} emoji={['🛏️', '🛁', '🌲'][i]} size={46} radius={10} />
            </View>
          ))}
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 16 }}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt size={22} weight="800" color={p.text} style={{ flex: 1 }}>
              {name}
            </Txt>
            <Txt size={14} weight="700" color="#f59e0b">
              ★ {rating.toFixed(1)}
            </Txt>
          </View>
          <Txt size={14} color={p.muted}>
            📍 {location}
          </Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {AMENITIES.map(([i, l]) => (
            <View key={l} style={{ alignItems: 'center', gap: 4, width: 74, paddingVertical: 10, borderRadius: 16, backgroundColor: p.surface }}>
              <Sym c={i!} size={20} />
              <Txt size={11} weight="600" color={p.text}>
                {l}
              </Txt>
            </View>
          ))}
        </ScrollView>
        <View style={{ gap: 10 }}>
          <Txt size={16} weight="700" color={p.text}>
            Fechas · Noviembre
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {DATES.map(([d, n], i) => {
              const edge = i === from || i === to
              const mid = i > from && i < to
              return (
                <Pressable key={n} onPress={() => pick(i)} style={{ width: 44, paddingVertical: 10, borderRadius: 14, alignItems: 'center', gap: 2, backgroundColor: edge ? accent : mid ? alpha(accent, 0.14) : p.surface }}>
                  <Txt size={11} color={edge ? '#ffffff' : p.muted}>
                    {d}
                  </Txt>
                  <Txt size={16} weight="800" color={edge ? '#ffffff' : p.text}>
                    {String(n)}
                  </Txt>
                </Pressable>
              )
            })}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18, backgroundColor: p.surface }}>
          <View style={{ flex: 1 }}>
            <Txt size={15} weight="700" color={p.text}>
              Huéspedes
            </Txt>
            <Txt size={12} color={p.muted}>
              Máximo 4 · +$15.000 por persona extra
            </Txt>
          </View>
          <Stepper value={guests} min={1} max={4} onChange={setGuests} color={p.text} bg={p.bg} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name="Rosa Oyarzún" color="#0891b2" size={44} />
          <View style={{ flex: 1 }}>
            <Txt size={14} weight="700" color={p.text}>
              Anfitriona: Rosa Oyarzún
            </Txt>
            <Txt size={12} color={p.muted}>
              Superanfitriona · responde en 1 hora
            </Txt>
          </View>
          <IconButton icon="💬" color={accent} bg={alpha(accent, 0.12)} />
        </View>
      </View>
    </PhoneScreen>
  )
}
