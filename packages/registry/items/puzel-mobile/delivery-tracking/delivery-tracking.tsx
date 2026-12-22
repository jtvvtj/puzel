import { View } from 'react-native-web'
import { Avatar, Bar, IconButton, MapCanvas, MapPin, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type DeliveryTrackingProps = {
  orderId?: string
  eta?: string
  courierName?: string
  restaurant?: string
  accent?: string
  dark?: boolean
  progress?: number
}

/** Seguimiento de pedido en mapa: ruta, repartidor, ETA y línea de tiempo del pedido. */
export function DeliveryTracking({
  orderId = '#48213',
  eta = '12 min',
  courierName = 'Felipe Araya',
  restaurant = 'Sushi Kintaro · Providencia',
  accent = '#16a34a',
  dark = false,
  progress = 65,
}: DeliveryTrackingProps) {
  const p = pal(dark)
  const steps = [
    ['Pedido confirmado', '13:02'],
    ['En preparación', '13:05'],
    ['En camino', '13:21'],
    ['Entregado', '—'],
  ]
  const done = progress >= 100 ? 4 : progress >= 50 ? 3 : progress >= 20 ? 2 : 1
  return (
    <PhoneScreen bg={p.bg} dark={dark} scroll={false}>
      <View style={{ flex: 1 }}>
        <MapCanvas height="100%" dark={dark}>
          <View style={{ position: 'absolute', left: 92, top: 120, width: 4, height: 210, backgroundColor: accent, borderRadius: 2 }} />
          <View style={{ position: 'absolute', left: 92, top: 326, width: 160, height: 4, backgroundColor: accent, borderRadius: 2 }} />
          <View style={{ position: 'absolute', left: 92, top: 120, width: 4, height: 210 * (1 - progress / 100), backgroundColor: alpha(accent, 0.3), borderRadius: 2 }} />
          <MapPin x={112} y={120} color="#ef4444" icon="🍣" label="Restaurante" />
          <MapPin x={112} y={120 + 210 * (progress / 100)} color={accent} icon="🛵" />
          <MapPin x={268} y={330} color="#2563eb" icon="⌂" label="Tú" />
        </MapCanvas>
        <View style={{ position: 'absolute', top: 6, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton icon="‹" color={p.text} bg={p.bg} />
          <View style={{ flex: 1, backgroundColor: p.bg, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 }}>
            <Txt size={12} color={p.muted}>
              Pedido {orderId}
            </Txt>
            <Txt size={14} weight="700" color={p.text} lines={1}>
              {restaurant}
            </Txt>
          </View>
        </View>
      </View>
      <View style={{ backgroundColor: p.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -28, padding: 20, gap: 16, boxShadow: '0 -8px 24px rgba(0,0,0,0.08)' }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.border, marginTop: -8 }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Txt size={13} color={p.muted}>
              Llega en
            </Txt>
            <Txt size={30} weight="800" color={p.text}>
              {eta}
            </Txt>
          </View>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: alpha(accent, 0.12) }}>
            <Txt size={12} weight="700" color={accent}>
              {steps[done - 1]![0]}
            </Txt>
          </View>
        </View>
        <Bar value={progress} color={accent} track={p.surface} />
        <View style={{ gap: 0 }}>
          {steps.map(([t, h], i) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', height: 30 }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: i < done ? accent : p.surface, borderWidth: i < done ? 0 : 2, borderColor: p.border, alignItems: 'center', justifyContent: 'center' }}>
                {i < done ? <Sym c="✓" size={10} color="#ffffff" /> : null}
              </View>
              <Txt size={14} weight={i === done - 1 ? '700' : '500'} color={i < done ? p.text : p.muted} style={{ flex: 1 }}>
                {t}
              </Txt>
              <Txt size={12} color={p.muted}>
                {h}
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: p.surface }}>
          <Avatar name={courierName} color="#f59e0b" size={46} />
          <View style={{ flex: 1 }}>
            <Txt size={15} weight="700" color={p.text}>
              {courierName}
            </Txt>
            <Txt size={12} color={p.muted}>
              ★ 4,9 · Moto · LKJR-21
            </Txt>
          </View>
          <IconButton icon="💬" color={accent} bg={alpha(accent, 0.12)} />
          <IconButton icon="📞" color="#ffffff" bg={accent} />
        </View>
      </View>
    </PhoneScreen>
  )
}
