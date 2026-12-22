import { useState } from 'react'
import { Pressable, ScrollView, TextInput, View } from 'react-native-web'
import { Avatar, Chip, FONT, IconButton, PhoneScreen, SectionTitle, Sym, TabBar, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type ShopHomeProps = {
  greeting?: string
  userName?: string
  bannerTitle?: string
  bannerText?: string
  accent?: string
  dark?: boolean
}

const CATS = ['Todo', 'Zapatillas', 'Chaquetas', 'Mochilas', 'Accesorios']
const PRODUCTS = [
  { n: 'Zapatillas Trail Andes', pr: '$64.990', c: '#64748b', e: '👟', r: 4.8, cat: 1 },
  { n: 'Chaqueta Cortaviento', pr: '$54.990', c: '#f97316', e: '🧥', r: 4.6, cat: 2 },
  { n: 'Mochila Volcán 28 L', pr: '$42.990', c: '#0ea5e9', e: '🎒', r: 4.9, cat: 3 },
  { n: 'Gorro Lana Chilota', pr: '$12.990', c: '#a855f7', e: '🧢', r: 4.7, cat: 4 },
  { n: 'Lentes Glaciar', pr: '$29.990', c: '#14b8a6', e: '🕶️', r: 4.5, cat: 4 },
  { n: 'Botines Patagonia', pr: '$89.990', c: '#b45309', e: '🥾', r: 4.9, cat: 1 },
]

/** Inicio de tienda: saludo, buscador, banner promocional, categorías y grilla de productos. */
export function ShopHome({
  greeting = 'Buenos días',
  userName = 'Ignacia',
  bannerTitle = 'Temporada de trekking',
  bannerText = 'Hasta 40% en equipamiento outdoor',
  accent = '#f97316',
  dark = false,
}: ShopHomeProps) {
  const p = pal(dark)
  const [cat, setCat] = useState(0)
  const [fav, setFav] = useState<Record<string, boolean>>({ 'Mochila Volcán 28 L': true })
  const list = PRODUCTS.filter((x) => cat === 0 || x.cat === cat)
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={<TabBar accent={accent} bg={p.bg} border={p.border} items={[{ icon: '⌂', label: 'Inicio' }, { icon: '☰', label: 'Categorías' }, { icon: '♡', label: 'Favoritos' }, { icon: '🛍', label: 'Carrito', badge: 3 }, { icon: '◉', label: 'Cuenta' }]} />}
    >
      <View style={{ paddingHorizontal: 18, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4 }}>
          <Avatar name={`${userName} Paz`} color={accent} size={44} />
          <View style={{ flex: 1 }}>
            <Txt size={13} color={p.muted}>
              {greeting} 👋
            </Txt>
            <Txt size={18} weight="800" color={p.text}>
              {userName}
            </Txt>
          </View>
          <IconButton icon="🔔" color={p.text} bg={p.surface} badge={2} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 14, backgroundColor: p.surface, paddingHorizontal: 14 }}>
            <Sym c="⌕" size={18} color={p.muted} />
            <TextInput placeholder="Buscar productos" placeholderTextColor={p.muted} style={{ flex: 1, fontSize: 15, color: p.text, fontFamily: FONT, ...({ outlineStyle: 'none' } as object) }} />
          </View>
          <IconButton icon="⚙" color="#ffffff" bg={p.text} size={48} />
        </View>
        <View style={{ height: 150, borderRadius: 24, padding: 20, overflow: 'hidden', backgroundColor: accent, backgroundImage: `linear-gradient(120deg, ${accent}, #ef4444)` }}>
          <View style={{ position: 'absolute', right: -10, bottom: -18 }}>
            <Sym c="🏔️" size={120} />
          </View>
          <View style={{ width: '62%', gap: 6 }}>
            <Txt size={20} weight="800" color="#ffffff">
              {bannerTitle}
            </Txt>
            <Txt size={13} color="rgba(255,255,255,0.9)">
              {bannerText}
            </Txt>
            <Pressable style={{ alignSelf: 'flex-start', marginTop: 6, backgroundColor: '#ffffff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 }}>
              <Txt size={13} weight="700" color={accent}>
                Ver ofertas
              </Txt>
            </Pressable>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {CATS.map((c, i) => (
            <Chip key={c} label={c} active={cat === i} onPress={() => setCat(i)} accent={p.text} dark={dark} />
          ))}
        </ScrollView>
        <View>
          <SectionTitle title="Populares" action="Ver todo" color={p.text} accent={accent} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
            {list.map((x) => (
              <View key={x.n} style={{ width: '48%', gap: 6 }}>
                <View>
                  <View style={{ backgroundColor: alpha(x.c, 0.12), borderRadius: 20, alignItems: 'center', paddingVertical: 14 }}>
                    <Thumb color={x.c} emoji={x.e} size={96} radius={48} />
                  </View>
                  <View style={{ position: 'absolute', top: 8, right: 8 }}>
                    <IconButton icon={fav[x.n] ? '♥' : '♡'} color={fav[x.n] ? '#e11d48' : p.text} bg={p.bg} size={32} onPress={() => setFav({ ...fav, [x.n]: !fav[x.n] })} />
                  </View>
                </View>
                <Txt size={14} weight="600" color={p.text} lines={1}>
                  {x.n}
                </Txt>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt size={15} weight="800" color={p.text}>
                    {x.pr}
                  </Txt>
                  <Txt size={12} weight="600" color="#f59e0b">
                    ★ {x.r}
                  </Txt>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </PhoneScreen>
  )
}
