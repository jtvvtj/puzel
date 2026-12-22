import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native-web'
import { Header, PhoneScreen, Sym, Txt } from '@reg/puzel-mobile/kit/kit'

export type WeatherProps = {
  city?: string
  temperature?: number
  condition?: string
  skyFrom?: string
  skyTo?: string
}

const HOURS = [
  ['Ahora', '☀️', 24],
  ['15', '☀️', 25],
  ['16', '🌤', 25],
  ['17', '🌤', 23],
  ['18', '⛅', 21],
  ['19', '🌇', 19],
  ['20', '🌙', 17],
  ['21', '🌙', 15],
] as const
const DAYS = [
  ['Hoy', '☀️', 11, 25],
  ['Sáb', '🌤', 12, 27],
  ['Dom', '⛅', 10, 22],
  ['Lun', '🌧', 8, 16],
  ['Mar', '🌦', 9, 19],
  ['Mié', '☀️', 11, 26],
] as const

/** Clima: temperatura actual sobre cielo degradado, pronóstico por hora, por día y métricas. */
export function Weather({ city = 'Santiago', temperature = 24, condition = 'Mayormente despejado', skyFrom = '#38bdf8', skyTo = '#1e40af' }: WeatherProps) {
  const [unitF, setUnitF] = useState(false)
  const u = (c: number) => (unitF ? Math.round(c * 1.8 + 32) : c)
  const glass = { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }
  return (
    <PhoneScreen bg={skyTo} dark backgroundImage={`linear-gradient(180deg, ${skyFrom} 0%, ${skyTo} 100%)`}>
      <Header left="☰" color="#ffffff" right={<Pressable onPress={() => setUnitF(!unitF)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)' }}><Txt size={13} weight="700" color="#ffffff">{unitF ? '°F' : '°C'}</Txt></Pressable>} />
      <View style={{ alignItems: 'center', paddingVertical: 10 }}>
        <Txt size={14} weight="600" color="rgba(255,255,255,0.85)">
          📍 Mi ubicación
        </Txt>
        <Txt size={32} weight="700" color="#ffffff">
          {city}
        </Txt>
        <Txt size={96} weight="400" color="#ffffff" style={{ lineHeight: 104 }}>
          {u(temperature)}°
        </Txt>
        <Txt size={17} weight="600" color="rgba(255,255,255,0.9)">
          {condition}
        </Txt>
        <Txt size={15} weight="600" color="#ffffff">
          Máx. {u(25)}° · Mín. {u(11)}°
        </Txt>
      </View>
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <View style={{ ...glass, padding: 14, gap: 10 }}>
          <Txt size={13} color="rgba(255,255,255,0.9)">
            Tarde soleada. Viento suave del suroeste hasta 15 km/h. Índice UV alto: usa bloqueador.
          </Txt>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.25)' }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18 }}>
            {HOURS.map(([h, e, t]) => (
              <View key={h} style={{ alignItems: 'center', gap: 6 }}>
                <Txt size={13} weight="600" color="#ffffff">
                  {h}
                </Txt>
                <Sym c={e} size={22} />
                <Txt size={16} weight="700" color="#ffffff">
                  {u(t)}°
                </Txt>
              </View>
            ))}
          </ScrollView>
        </View>
        <View style={{ ...glass, padding: 14 }}>
          <Txt size={12} weight="700" color="rgba(255,255,255,0.75)" style={{ marginBottom: 4 }}>
            📅 PRONÓSTICO 6 DÍAS
          </Txt>
          {DAYS.map(([d, e, lo, hi]) => (
            <View key={d} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 }}>
              <Txt size={15} weight="600" color="#ffffff" style={{ width: 44 }}>
                {d}
              </Txt>
              <Sym c={e} size={20} style={{ width: 28 }} />
              <Txt size={15} color="rgba(255,255,255,0.7)" style={{ width: 34, textAlign: 'right' }}>
                {u(lo)}°
              </Txt>
              <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                <View style={{ position: 'absolute', left: `${((lo - 6) / 24) * 100}%`, right: `${100 - ((hi - 6) / 24) * 100}%`, height: 5, borderRadius: 3, backgroundImage: 'linear-gradient(90deg, #67e8f9, #fde047, #fb923c)', backgroundColor: '#fde047' }} />
              </View>
              <Txt size={15} weight="700" color="#ffffff" style={{ width: 34 }}>
                {u(hi)}°
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {[
            ['☀️ ÍNDICE UV', '8', 'Muy alto'],
            ['💨 VIENTO', '15 km/h', 'Suroeste'],
            ['💧 HUMEDAD', '32%', 'Punto de rocío 6°'],
            ['🌫 CALIDAD DEL AIRE', '48', 'Buena'],
          ].map(([k, v, d]) => (
            <View key={k} style={{ ...glass, width: '48%', padding: 14, gap: 4 }}>
              <Txt size={11} weight="700" color="rgba(255,255,255,0.75)">
                {k}
              </Txt>
              <Txt size={24} weight="700" color="#ffffff">
                {v}
              </Txt>
              <Txt size={12} color="rgba(255,255,255,0.85)">
                {d}
              </Txt>
            </View>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
