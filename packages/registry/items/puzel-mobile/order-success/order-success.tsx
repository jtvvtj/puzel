import { View } from 'react-native-web'
import { Btn, Card, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type OrderSuccessProps = {
  title?: string
  message?: string
  orderId?: string
  total?: string
  eta?: string
  accent?: string
  dark?: boolean
}

/** Confirmación de compra: check animado con confeti estático, resumen del pedido y acciones. */
export function OrderSuccess({
  title = '¡Pedido confirmado!',
  message = 'Gracias por tu compra, Camila. Te avisaremos cuando tu pedido salga a reparto.',
  orderId = '#TG-20481',
  total = '$146.952',
  eta = 'Martes 18 de noviembre',
  accent = '#16a34a',
  dark = false,
}: OrderSuccessProps) {
  const p = pal(dark)
  const confetti = [
    [40, 60, '#f59e0b', 12],
    [300, 80, '#ec4899', -20],
    [80, 200, '#3b82f6', 35],
    [290, 220, accent, 10],
    [160, 40, '#a855f7', -35],
    [240, 150, '#ef4444', 50],
    [30, 300, '#14b8a6', -10],
    [320, 320, '#f59e0b', 25],
  ] as const
  return (
    <PhoneScreen bg={p.bg} dark={dark} scroll={false}>
      <View style={{ flex: 1, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        {confetti.map(([x, y, c, r], i) => (
          <View key={i} style={{ position: 'absolute', left: x, top: y, width: i % 2 ? 8 : 12, height: i % 2 ? 14 : 6, borderRadius: 2, backgroundColor: c, transform: [{ rotate: `${r}deg` }], opacity: 0.85 }} />
        ))}
        <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: alpha(accent, 0.12), alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: accent, alignItems: 'center', justifyContent: 'center', boxShadow: `0 16px 30px ${alpha(accent, 0.45)}` }}>
            <Sym c="✓" size={48} color="#ffffff" />
          </View>
        </View>
        <Txt size={28} weight="800" color={p.text} align="center">
          {title}
        </Txt>
        <Txt size={15} color={p.muted} align="center">
          {message}
        </Txt>
        <Card bg={p.surface} border={p.border} style={{ alignSelf: 'stretch' }}>
          {[
            ['N.º de pedido', orderId],
            ['Total pagado', total],
            ['Entrega estimada', eta],
            ['Método de pago', 'Visa •••• 4821'],
          ].map(([k, v], i) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, borderBottomWidth: i < 3 ? 1 : 0, borderBottomColor: p.border }}>
              <Txt size={14} color={p.muted}>
                {k}
              </Txt>
              <Txt size={14} weight="700" color={p.text}>
                {v}
              </Txt>
            </View>
          ))}
        </Card>
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: 12, gap: 10 }}>
        <Btn label="Seguir mi pedido" icon="📦" color={accent} />
        <Btn label="Volver a la tienda" variant="ghost" color={p.text} />
      </View>
    </PhoneScreen>
  )
}
