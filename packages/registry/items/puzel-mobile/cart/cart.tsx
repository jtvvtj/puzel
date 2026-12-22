import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Btn, Card, Divider, Field, Header, PhoneScreen, Stepper, Sym, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type CartProps = {
  title?: string
  accent?: string
  dark?: boolean
  shipping?: number
  currency?: string
  ctaLabel?: string
}

type Line = { id: number; name: string; detail: string; price: number; qty: number; color: string; emoji: string }

const INITIAL: Line[] = [
  { id: 1, name: 'Zapatillas Trail Andes', detail: 'Talla 42 · Gris volcán', price: 64990, qty: 1, color: '#64748b', emoji: '👟' },
  { id: 2, name: 'Polerón Merino', detail: 'Talla M · Verde musgo', price: 39990, qty: 2, color: '#16a34a', emoji: '🧥' },
  { id: 3, name: 'Botella térmica 750 ml', detail: 'Acero · Azul glaciar', price: 15990, qty: 1, color: '#0ea5e9', emoji: '🧴' },
]

export const clp = (n: number, cur = '$') => `${cur}${Math.round(n).toLocaleString('es-CL')}`

/** Carrito con cantidades editables, eliminar, cupón y resumen de totales. */
export function Cart({ title = 'Mi carrito', accent = '#ea580c', dark = false, shipping = 3990, currency = '$', ctaLabel = 'Ir a pagar' }: CartProps) {
  const p = pal(dark)
  const [lines, setLines] = useState<Line[]>(INITIAL)
  const [coupon, setCoupon] = useState('BIENVENIDA10')
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0)
  const disc = coupon.trim().toUpperCase() === 'BIENVENIDA10' ? sub * 0.1 : 0
  const total = sub - disc + (lines.length ? shipping : 0)
  const set = (id: number, qty: number) => setLines(lines.map((l) => (l.id === id ? { ...l, qty } : l)))
  return (
    <PhoneScreen
      bg={p.surface}
      dark={dark}
      header={<Header left="‹" title={`${title} (${lines.reduce((a, l) => a + l.qty, 0)})`} right="♡" color={p.text} />}
      footer={
        <View style={{ padding: 18, paddingBottom: 8, backgroundColor: p.bg, borderTopWidth: 1, borderTopColor: p.border, gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={15} color={p.muted}>
              Total
            </Txt>
            <Txt size={20} weight="800" color={p.text}>
              {clp(total, currency)}
            </Txt>
          </View>
          <Btn label={ctaLabel} iconRight="→" color={accent} disabled={!lines.length} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        {lines.map((l) => (
          <Card key={l.id} bg={p.card} border={p.border} pad={12}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Thumb color={l.color} emoji={l.emoji} size={84} radius={14} />
              <View style={{ flex: 1, justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Txt size={15} weight="700" color={p.text} lines={1}>
                      {l.name}
                    </Txt>
                    <Txt size={12} color={p.muted}>
                      {l.detail}
                    </Txt>
                  </View>
                  <Pressable onPress={() => setLines(lines.filter((x) => x.id !== l.id))}>
                    <Sym c="✕" size={14} color={p.muted} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Txt size={16} weight="800" color={accent}>
                    {clp(l.price * l.qty, currency)}
                  </Txt>
                  <Stepper value={l.qty} min={1} onChange={(q) => set(l.id, q)} color={p.text} bg={p.surface} />
                </View>
              </View>
            </View>
          </Card>
        ))}
        {!lines.length ? (
          <View style={{ alignItems: 'center', paddingVertical: 60, gap: 10 }}>
            <Sym c="🛒" size={56} />
            <Txt size={16} weight="700" color={p.text}>
              Tu carrito está vacío
            </Txt>
          </View>
        ) : null}
        <Field value={coupon} onChangeText={setCoupon} placeholder="Código de descuento" icon="🏷" dark={dark} accent={accent} right={disc ? <Txt size={12} weight="700" color="#16a34a">Aplicado</Txt> : null} />
        <Card bg={p.card} border={p.border}>
          {[
            ['Subtotal', clp(sub, currency)],
            ['Descuento', disc ? `−${clp(disc, currency)}` : clp(0, currency)],
            ['Envío', lines.length ? clp(shipping, currency) : '—'],
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
              <Txt size={14} color={p.muted}>
                {k}
              </Txt>
              <Txt size={14} weight="600" color={k === 'Descuento' && disc ? '#16a34a' : p.text}>
                {v}
              </Txt>
            </View>
          ))}
          <Divider color={p.border} my={8} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: alpha(accent, 0.1) }}>
            <Sym c="🚚" size={16} />
            <Txt size={12} color={p.text}>
              Llega entre el <Txt size={12} weight="700" color={p.text}>martes y jueves</Txt>
            </Txt>
          </View>
        </Card>
      </View>
    </PhoneScreen>
  )
}
