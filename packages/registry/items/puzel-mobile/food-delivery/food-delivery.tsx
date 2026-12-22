import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native-web'
import { IconButton, PhoneScreen, SectionTitle, Sym, TabBar, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type FoodDeliveryProps = {
  address?: string
  promoTitle?: string
  promoCode?: string
  accent?: string
  dark?: boolean
}

const CATS = [
  ['🍕', 'Pizza'],
  ['🍣', 'Sushi'],
  ['🍔', 'Burger'],
  ['🥗', 'Saludable'],
  ['🌮', 'Mexicana'],
  ['🍰', 'Postres'],
]
const RESTOS = [
  { n: 'Masa Madre Pizzería', c: 'Pizza napolitana', t: '25–35 min', f: 'Envío gratis', r: 4.9, e: '🍕', col: '#dc2626', cat: 0 },
  { n: 'Kintaro Sushi', c: 'Japonesa', t: '30–40 min', f: '$1.490', r: 4.7, e: '🍣', col: '#0f766e', cat: 1 },
  { n: 'Smash Bros', c: 'Hamburguesas', t: '20–30 min', f: '$990', r: 4.6, e: '🍔', col: '#ea580c', cat: 2 },
  { n: 'Verde Bowl', c: 'Saludable', t: '15–25 min', f: 'Envío gratis', r: 4.8, e: '🥗', col: '#16a34a', cat: 3 },
]

/** Inicio de app de delivery: dirección, promo, categorías y restaurantes cercanos con filtro. */
export function FoodDelivery({ address = 'Av. Providencia 1208', promoTitle = '30% en tu primer pedido', promoCode = 'HAMBRE30', accent = '#ef4444', dark = false }: FoodDeliveryProps) {
  const p = pal(dark)
  const [cat, setCat] = useState<number | null>(null)
  const list = RESTOS.filter((r) => cat === null || r.cat === cat)
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} items={[{ icon: '⌂', label: 'Inicio' }, { icon: '⌕', label: 'Buscar' }, { icon: '🧾', label: 'Pedidos', badge: 1 }, { icon: '◉', label: 'Perfil' }]} />}
    >
      <View style={{ paddingHorizontal: 18, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Txt size={12} color={p.muted}>
              Entregar en
            </Txt>
            <Txt size={16} weight="800" color={p.text}>
              📍 {address} ⌄
            </Txt>
          </View>
          <IconButton icon="🛒" color={p.text} bg={p.surface} badge={2} />
        </View>
        <Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 16, backgroundColor: p.surface, paddingHorizontal: 14 }}>
          <Sym c="⌕" size={18} color={p.muted} />
          <Txt size={15} color={p.muted}>
            ¿Qué se te antoja hoy?
          </Txt>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 18, borderRadius: 24, backgroundColor: accent, backgroundImage: `linear-gradient(110deg, ${accent}, #f97316)`, overflow: 'hidden' }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size={19} weight="800" color="#ffffff">
              {promoTitle}
            </Txt>
            <Txt size={12} color="rgba(255,255,255,0.9)">
              Usa el código
            </Txt>
            <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1.5, borderColor: '#ffffff', borderStyle: 'dashed' }}>
              <Txt size={13} weight="800" color="#ffffff" style={{ letterSpacing: 1 }}>
                {promoCode}
              </Txt>
            </View>
          </View>
          <Sym c="🍔" size={76} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {CATS.map(([e, l], i) => (
            <Pressable key={l} onPress={() => setCat(cat === i ? null : i)} style={{ alignItems: 'center', gap: 6 }}>
              <View style={{ width: 62, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: cat === i ? accent : alpha(accent, 0.08) }}>
                <Sym c={e!} size={28} />
              </View>
              <Txt size={12} weight={cat === i ? '700' : '500'} color={cat === i ? accent : p.text}>
                {l}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
        <View>
          <SectionTitle title={cat === null ? 'Cerca de ti' : CATS[cat]![1]!} action="Ver mapa" color={p.text} accent={accent} />
          <View style={{ gap: 16 }}>
            {list.map((r) => (
              <View key={r.n} style={{ gap: 8 }}>
                <View>
                  <Thumb color={r.col} emoji={r.e} w="100%" h={140} radius={20} />
                  <View style={{ position: 'absolute', left: 10, top: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: p.bg }}>
                    <Txt size={11} weight="700" color={p.text}>
                      {r.t}
                    </Txt>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Txt size={16} weight="700" color={p.text}>
                      {r.n}
                    </Txt>
                    <Txt size={12} color={p.muted}>
                      {r.c} · Envío {r.f}
                    </Txt>
                  </View>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: p.surface }}>
                    <Txt size={12} weight="800" color={p.text}>
                      ★ {r.r}
                    </Txt>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </PhoneScreen>
  )
}
