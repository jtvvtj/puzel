import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, Card, Divider, Header, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type CheckoutProps = {
  title?: string
  accent?: string
  dark?: boolean
  total?: string
  address?: string
}

const STEPS = ['Envío', 'Pago', 'Revisar']

/** Checkout en pasos: dirección, método de envío, tarjeta guardada y confirmación. */
export function Checkout({ title = 'Pagar pedido', accent = '#4f46e5', dark = false, total = '$146.952', address = 'Av. Irarrázaval 2450, depto 803, Ñuñoa' }: CheckoutProps) {
  const p = pal(dark)
  const [ship, setShip] = useState(0)
  const [pay, setPay] = useState(0)
  const radio = (on: boolean) => (
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? accent : p.border, alignItems: 'center', justifyContent: 'center' }}>
      {on ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: accent }} /> : null}
    </View>
  )
  return (
    <PhoneScreen
      bg={p.surface}
      dark={dark}
      header={<Header left="‹" title={title} color={p.text} />}
      footer={
        <View style={{ padding: 18, paddingBottom: 8, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border }}>
          <Btn label={`Pagar ${total}`} icon="🔒" color={accent} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6 }}>
          {STEPS.map((s, i) => (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 0 }}>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i <= 1 ? accent : p.border, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt size={12} weight="800" color={i <= 1 ? '#ffffff' : p.muted}>
                    {i === 0 ? '✓' : String(i + 1)}
                  </Txt>
                </View>
                <Txt size={11} weight="600" color={i <= 1 ? p.text : p.muted}>
                  {s}
                </Txt>
              </View>
              {i < STEPS.length - 1 ? <View style={{ flex: 1, height: 2, backgroundColor: i < 1 ? accent : p.border, marginHorizontal: 6, marginBottom: 18 }} /> : null}
            </View>
          ))}
        </View>
        <Card bg={p.card} border={p.border}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: alpha(accent, 0.12), alignItems: 'center', justifyContent: 'center' }}>
              <Sym c="📍" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt size={13} color={p.muted}>
                Enviar a
              </Txt>
              <Txt size={14} weight="600" color={p.text}>
                {address}
              </Txt>
            </View>
            <Txt size={13} weight="700" color={accent}>
              Cambiar
            </Txt>
          </View>
        </Card>
        <Txt size={16} weight="700" color={p.text}>
          Método de envío
        </Txt>
        <Card bg={p.card} border={p.border} pad={6}>
          {[
            ['Estándar', '3 a 5 días hábiles', '$3.990'],
            ['Express', 'Mañana antes de las 14:00', '$6.990'],
            ['Retiro en tienda', 'Mall Plaza Egaña', 'Gratis'],
          ].map(([n, d, pr], i) => (
            <Pressable key={n} onPress={() => setShip(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, backgroundColor: ship === i ? alpha(accent, 0.07) : 'transparent' }}>
              {radio(ship === i)}
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="700" color={p.text}>
                  {n}
                </Txt>
                <Txt size={12} color={p.muted}>
                  {d}
                </Txt>
              </View>
              <Txt size={14} weight="700" color={pr === 'Gratis' ? '#16a34a' : p.text}>
                {pr}
              </Txt>
            </Pressable>
          ))}
        </Card>
        <Txt size={16} weight="700" color={p.text}>
          Pago
        </Txt>
        <View style={{ height: 170, borderRadius: 22, padding: 20, justifyContent: 'space-between', backgroundColor: '#1e1b4b', backgroundImage: `linear-gradient(135deg, ${accent}, #1e1b4b)` }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ width: 40, height: 30, borderRadius: 6, backgroundColor: '#fbbf24', opacity: 0.9 }} />
            <Txt size={18} weight="800" color="#ffffff" style={{ fontStyle: 'italic' }}>
              VISA
            </Txt>
          </View>
          <Txt size={19} weight="600" color="#ffffff" style={{ letterSpacing: 2 }}>
            •••• •••• •••• 4821
          </Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={12} color="rgba(255,255,255,0.8)">
              CAMILA ROJAS
            </Txt>
            <Txt size={12} color="rgba(255,255,255,0.8)">
              09/28
            </Txt>
          </View>
        </View>
        <Card bg={p.card} border={p.border} pad={6}>
          {['Tarjeta terminada en 4821', 'Transferencia bancaria', 'Pago en cuotas sin interés'].map((n, i) => (
            <Pressable key={n} onPress={() => setPay(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
              {radio(pay === i)}
              <Txt size={14} weight="600" color={p.text}>
                {n}
              </Txt>
            </Pressable>
          ))}
        </Card>
        <Divider color={p.border} my={0} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={15} color={p.muted}>
            Total a pagar
          </Txt>
          <Txt size={18} weight="800" color={p.text}>
            {total}
          </Txt>
        </View>
      </View>
    </PhoneScreen>
  )
}
