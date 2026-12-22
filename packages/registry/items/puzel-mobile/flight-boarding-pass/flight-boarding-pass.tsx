import { View } from 'react-native-web'
import { Btn, Header, PhoneScreen, Sym, Txt, alpha } from '@reg/puzel-mobile/kit/kit'

export type FlightBoardingPassProps = {
  passenger?: string
  airline?: string
  flight?: string
  fromCode?: string
  fromCity?: string
  toCode?: string
  toCity?: string
  departure?: string
  arrival?: string
  gate?: string
  seat?: string
  accent?: string
}

/** Tarjeta de embarque: ruta, horarios, puerta/asiento y código de barras, con muesca troquelada. */
export function FlightBoardingPass({
  passenger = 'Camila Rojas Fuentes',
  airline = 'Andes Air',
  flight = 'AA 1342',
  fromCode = 'SCL',
  fromCity = 'Santiago',
  toCode = 'PMC',
  toCity = 'Puerto Montt',
  departure = '07:45',
  arrival = '09:30',
  gate = '14B',
  seat = '12A',
  accent = '#1d4ed8',
}: FlightBoardingPassProps) {
  const bars = Array.from({ length: 46 }, (_, i) => ((i * 7919) % 5) + 1)
  return (
    <PhoneScreen bg={accent} dark backgroundImage={`linear-gradient(180deg, ${accent} 0%, #0f172a 100%)`}>
      <Header left="‹" title="Tarjeta de embarque" right="↗" color="#ffffff" />
      <View style={{ marginHorizontal: 22, marginTop: 10, borderRadius: 28, backgroundColor: '#ffffff', overflow: 'hidden' }}>
        <View style={{ padding: 22, gap: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
                <Sym c="✈" size={15} color="#ffffff" />
              </View>
              <Txt size={15} weight="800" color="#0f172a">
                {airline}
              </Txt>
            </View>
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: alpha('#16a34a', 0.12) }}>
              <Txt size={11} weight="800" color="#16a34a">
                A TIEMPO
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Txt size={36} weight="800" color="#0f172a">
                {fromCode}
              </Txt>
              <Txt size={13} color="#64748b">
                {fromCity}
              </Txt>
            </View>
            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                <View style={{ flex: 1, height: 0, borderTopWidth: 2, borderTopColor: '#cbd5e1', borderStyle: 'dashed' }} />
                <Sym c="✈" size={18} color={accent} style={{ marginHorizontal: 4 }} />
                <View style={{ flex: 1, height: 0, borderTopWidth: 2, borderTopColor: '#cbd5e1', borderStyle: 'dashed' }} />
              </View>
              <Txt size={11} weight="600" color="#64748b">
                1 h 45 min
              </Txt>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Txt size={36} weight="800" color="#0f172a">
                {toCode}
              </Txt>
              <Txt size={13} color="#64748b">
                {toCity}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
            {[
              ['Pasajero', passenger],
              ['Vuelo', flight],
              ['Salida', departure],
              ['Llegada', arrival],
              ['Puerta', gate],
              ['Asiento', seat],
            ].map(([k, v], i) => (
              <View key={k} style={{ width: i === 0 ? '100%' : '33.33%' }}>
                <Txt size={11} weight="600" color="#94a3b8" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {k}
                </Txt>
                <Txt size={i === 0 ? 17 : 19} weight="800" color="#0f172a">
                  {v}
                </Txt>
              </View>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 28 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#1e3a8a', marginLeft: -14 }} />
          <View style={{ flex: 1, height: 0, borderTopWidth: 2, borderTopColor: '#e2e8f0', borderStyle: 'dashed' }} />
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#1e3a8a', marginRight: -14 }} />
        </View>
        <View style={{ padding: 22, paddingTop: 14, alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'stretch', height: 64, gap: 2 }}>
            {bars.map((w, i) => (
              <View key={i} style={{ width: w, backgroundColor: i % 3 === 2 ? 'transparent' : '#0f172a' }} />
            ))}
          </View>
          <Txt size={12} weight="600" color="#64748b" style={{ letterSpacing: 3 }}>
            {flight.replace(/\s/g, '')} · {seat} · 2026-11-14
          </Txt>
        </View>
      </View>
      <View style={{ marginHorizontal: 22, marginTop: 18, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)' }}>
          <Sym c="⏰" size={18} />
          <Txt size={13} color="#ffffff" style={{ flex: 1 }}>
            El embarque comienza a las 07:05. La puerta cierra 15 min antes.
          </Txt>
        </View>
        <Btn label="Agregar a Wallet" icon="＋" color="#ffffff" textColor="#0f172a" />
      </View>
    </PhoneScreen>
  )
}
