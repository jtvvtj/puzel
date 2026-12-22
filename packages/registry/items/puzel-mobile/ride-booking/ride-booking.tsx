import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, IconButton, MapCanvas, MapPin, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type RideBookingProps = {
  origin?: string
  destination?: string
  accent?: string
  dark?: boolean
  ctaLabel?: string
}

const RIDES = [
  { n: 'Económico', d: '4 asientos · 3 min', pr: '$5.890', e: '🚗' },
  { n: 'Confort', d: 'Autos nuevos · 5 min', pr: '$7.450', e: '🚙' },
  { n: 'XL', d: '6 asientos · 8 min', pr: '$9.900', e: '🚐' },
  { n: 'Moto', d: '1 pasajero · 2 min', pr: '$3.200', e: '🏍️' },
]

/** Solicitud de viaje: origen/destino sobre el mapa, tipos de vehículo y método de pago. */
export function RideBooking({ origin = 'Mi ubicación · Metro Tobalaba', destination = 'Aeropuerto Arturo Merino Benítez', accent = '#111827', dark = false, ctaLabel = 'Confirmar viaje' }: RideBookingProps) {
  const p = pal(dark)
  const [sel, setSel] = useState(0)
  const btn = dark && accent === '#111827' ? '#f8fafc' : accent
  return (
    <PhoneScreen bg={p.bg} dark={dark} scroll={false}>
      <View style={{ flex: 1 }}>
        <MapCanvas height="100%" dark={dark}>
          <View style={{ position: 'absolute', left: 76, top: 90, width: 4, height: 150, backgroundColor: btn, borderRadius: 2 }} />
          <View style={{ position: 'absolute', left: 76, top: 240, width: 220, height: 4, backgroundColor: btn, borderRadius: 2 }} />
          <MapPin x={96} y={98} color="#2563eb" icon="●" />
          <MapPin x={300} y={248} color="#ef4444" icon="✈" label="27 min" />
          <View style={{ position: 'absolute', left: 190, top: 150 }}>
            <Sym c="🚗" size={22} />
          </View>
          <View style={{ position: 'absolute', left: 230, top: 60 }}>
            <Sym c="🚗" size={22} />
          </View>
        </MapCanvas>
        <View style={{ position: 'absolute', top: 4, left: 14, right: 14, backgroundColor: p.bg, borderRadius: 20, padding: 12, gap: 6, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <IconButton icon="‹" color={p.text} size={32} />
            <View style={{ flex: 1, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563eb' }} />
                <Txt size={14} color={p.text} lines={1}>
                  {origin}
                </Txt>
              </View>
              <View style={{ height: 1, backgroundColor: p.border, marginLeft: 20 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 10, height: 10, backgroundColor: '#ef4444' }} />
                <Txt size={14} weight="600" color={p.text} lines={1}>
                  {destination}
                </Txt>
              </View>
            </View>
            <IconButton icon="⇅" color={p.muted} size={32} />
          </View>
        </View>
      </View>
      <View style={{ backgroundColor: p.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -28, padding: 18, gap: 10 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.border, marginTop: -6 }} />
        <Txt size={17} weight="800" color={p.text}>
          Elige tu viaje
        </Txt>
        {RIDES.map((r, i) => (
          <Pressable key={r.n} onPress={() => setSel(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, borderWidth: 2, borderColor: sel === i ? btn : 'transparent', backgroundColor: sel === i ? alpha(btn, 0.05) : 'transparent' }}>
            <View style={{ width: 52, height: 40, borderRadius: 12, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Sym c={r.e} size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="700" color={p.text}>
                {r.n}
              </Txt>
              <Txt size={12} color={p.muted}>
                {r.d}
              </Txt>
            </View>
            <Txt size={16} weight="800" color={p.text}>
              {r.pr}
            </Txt>
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
          <Sym c="💳" size={18} />
          <Txt size={14} weight="600" color={p.text} style={{ flex: 1 }}>
            Visa •••• 4821
          </Txt>
          <Txt size={13} weight="700" color={p.muted}>
            Cambiar ›
          </Txt>
        </View>
        <Btn label={`${ctaLabel} · ${RIDES[sel]!.n}`} color={btn} textColor={dark && accent === '#111827' ? '#0f172a' : undefined} />
      </View>
    </PhoneScreen>
  )
}
