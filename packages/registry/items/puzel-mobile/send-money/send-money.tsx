import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native-web'
import { Avatar, Btn, Header, PhoneScreen, Sym, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type SendMoneyProps = {
  title?: string
  balance?: string
  accent?: string
  dark?: boolean
  currency?: string
}

const CONTACTS = [
  { n: 'Tomás Riquelme', b: 'Banco Estado', c: '#10b981' },
  { n: 'Catalina Fuentes', b: 'Santander', c: '#ec4899' },
  { n: 'Mamá', b: 'BCI', c: '#f59e0b' },
  { n: 'Diego Muñoz', b: 'Banco de Chile', c: '#3b82f6' },
  { n: 'Fernanda Lagos', b: 'Scotiabank', c: '#8b5cf6' },
]

/** Transferencia: elegir contacto, monto con teclado numérico, montos rápidos y glosa. */
export function SendMoney({ title = 'Transferir', balance = '$1.284.530', accent = '#7c3aed', dark = false, currency = '$' }: SendMoneyProps) {
  const p = pal(dark)
  const [to, setTo] = useState(0)
  const [amount, setAmount] = useState('25000')
  const press = (k: string) => {
    if (k === '⌫') setAmount(amount.slice(0, -1))
    else if (amount.length < 8) setAmount((amount + k).replace(/^0+/, ''))
  }
  const n = Number(amount || 0)
  const c = CONTACTS[to]!
  return (
    <PhoneScreen bg={p.bg} dark={dark} scroll={false} header={<Header left="‹" title={title} color={p.text} right="⋯" />}>
      <View style={{ paddingHorizontal: 18, gap: 12 }}>
        <Txt size={13} weight="700" color={p.muted}>
          Para
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
          <View style={{ alignItems: 'center', gap: 6, width: 60 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: p.border, alignItems: 'center', justifyContent: 'center' }}>
              <Sym c="＋" size={20} color={p.muted} />
            </View>
            <Txt size={11} color={p.muted}>
              Nuevo
            </Txt>
          </View>
          {CONTACTS.map((k, i) => (
            <Pressable key={k.n} onPress={() => setTo(i)} style={{ alignItems: 'center', gap: 6, width: 60 }}>
              <Avatar name={k.n} color={k.c} size={52} ring={i === to ? accent : undefined} />
              <Txt size={11} weight={i === to ? '700' : '500'} color={i === to ? p.text : p.muted} lines={1}>
                {k.n.split(' ')[0]}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={{ alignItems: 'center', paddingTop: 22, gap: 6 }}>
        <Txt size={13} color={p.muted}>
          Enviar a {c.n} · {c.b}
        </Txt>
        <Txt size={46} weight="800" color={p.text}>
          {currency}
          {n.toLocaleString('es-CL')}
        </Txt>
        <Txt size={12} color={p.muted}>
          Saldo disponible {balance}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          {[5000, 10000, 20000, 50000].map((v) => (
            <Pressable key={v} onPress={() => setAmount(String(v))} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: n === v ? accent : alpha(accent, 0.1) }}>
              <Txt size={12} weight="700" color={n === v ? '#ffffff' : accent}>
                {currency}
                {(v / 1000).toString()}k
              </Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20 }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) => (
          <Pressable key={k} onPress={() => (k === '000' ? amount && amount.length < 6 && setAmount(amount + '000') : press(k))} style={({ pressed }: { pressed: boolean }) => ({ width: '33.33%', height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: pressed ? p.surface : 'transparent' })}>
            <Txt size={22} weight="600" color={p.text}>
              {k}
            </Txt>
          </Pressable>
        ))}
      </View>
      <View style={{ paddingHorizontal: 18, paddingVertical: 10 }}>
        <Btn label={`Transferir ${currency}${n.toLocaleString('es-CL')}`} color={accent} disabled={!n} iconRight="→" />
      </View>
    </PhoneScreen>
  )
}
