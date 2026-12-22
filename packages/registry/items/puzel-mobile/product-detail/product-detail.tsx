import { useState } from 'react'
import { Pressable, View } from 'react-native-web'
import { Button } from '@reg/rn-reusables/button/button'
import { Btn, IconButton, PhoneScreen, Stepper, Sym, Thumb, Txt, alpha, pal } from '@reg/puzel-mobile/kit/kit'

export type ProductDetailProps = {
  name?: string
  brand?: string
  price?: string
  oldPrice?: string
  description?: string
  accent?: string
  dark?: boolean
  rating?: number
}

const COLORS = ['#334155', '#b45309', '#15803d', '#be123c']
const SIZES = ['38', '39', '40', '41', '42', '43']

/** Detalle de producto con galería, colores, tallas, cantidad, reseñas y botón de compra. */
export function ProductDetail({
  name = 'Zapatillas Trail Andes',
  brand = 'Cordillera Outdoor',
  price = '$64.990',
  oldPrice = '$79.990',
  description = 'Suela de alto agarre para senderos húmedos, membrana impermeable y plantilla de espuma reciclada. Pensadas para el sur de Chile.',
  accent = '#0f766e',
  dark = false,
  rating = 4.8,
}: ProductDetailProps) {
  const p = pal(dark)
  const [color, setColor] = useState(0)
  const [size, setSize] = useState(3)
  const [qty, setQty] = useState(1)
  const [fav, setFav] = useState(false)
  const [img, setImg] = useState(0)
  return (
    <PhoneScreen
      bg={p.bg}
      dark={dark}
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: p.border, backgroundColor: p.bg }}>
          <View>
            <Txt size={12} color={p.muted}>
              Precio
            </Txt>
            <Txt size={22} weight="800" color={p.text}>
              {price}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Btn label="Agregar al carrito" icon="🛍" color={accent} />
          </View>
        </View>
      }
    >
      <View style={{ marginHorizontal: 14, borderRadius: 28, overflow: 'hidden', backgroundColor: alpha(COLORS[color]!, 0.12) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 10, zIndex: 1 }}>
          <IconButton icon="‹" color={p.text} bg={p.bg} />
          <IconButton icon={fav ? '♥' : '♡'} color={fav ? '#e11d48' : p.text} bg={p.bg} onPress={() => setFav(!fav)} />
        </View>
        <View style={{ alignItems: 'center', paddingBottom: 18, marginTop: -20 }}>
          <View style={{ transform: [{ rotate: img === 1 ? '0deg' : '-14deg' }] }}>
            <Thumb color={COLORS[color]} emoji={['👟', '🥾', '🧦'][img]} size={210} radius={110} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
            {[0, 1, 2].map((i) => (
              <Pressable key={i} onPress={() => setImg(i)}>
                <View style={{ width: i === img ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: i === img ? p.text : alpha(p.muted, 0.5) }} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 16 }}>
        <View>
          <Txt size={13} weight="600" color={accent}>
            {brand}
          </Txt>
          <Txt size={24} weight="800" color={p.text}>
            {name}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
            <Txt size={14} weight="700" color="#f59e0b">
              ★ {rating.toFixed(1)}
            </Txt>
            <Txt size={13} color={p.muted}>
              (312 reseñas)
            </Txt>
            <Txt size={13} color={p.muted} style={{ textDecorationLine: 'line-through' }}>
              {oldPrice}
            </Txt>
            <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: alpha('#e11d48', 0.12) }}>
              <Txt size={11} weight="800" color="#e11d48">
                −19%
              </Txt>
            </View>
          </View>
        </View>
        <Txt size={14} color={p.muted}>
          {description}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ gap: 8 }}>
            <Txt size={14} weight="700" color={p.text}>
              Color
            </Txt>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {COLORS.map((c, i) => (
                <Pressable key={c} onPress={() => setColor(i)} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: i === color ? c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c }} />
                </Pressable>
              ))}
            </View>
          </View>
          <Stepper value={qty} min={1} onChange={setQty} color={p.text} bg={p.surface} />
        </View>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt size={14} weight="700" color={p.text}>
              Talla (EU)
            </Txt>
            <Button variant="link" size="sm">
              Guía de tallas
            </Button>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {SIZES.map((s, i) => (
              <Pressable key={s} onPress={() => setSize(i)} style={{ flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: i === size ? p.text : p.surface, opacity: s === '38' ? 0.4 : 1 }}>
                <Txt size={14} weight="700" color={i === size ? p.bg : p.text}>
                  {s}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            ['🚚', 'Envío gratis', 'sobre $50.000'],
            ['↺', 'Devolución', '30 días'],
          ].map(([i, t, d]) => (
            <View key={t} style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: p.surface }}>
              <Sym c={i!} size={18} color={accent} />
              <View>
                <Txt size={13} weight="700" color={p.text}>
                  {t}
                </Txt>
                <Txt size={11} color={p.muted}>
                  {d}
                </Txt>
              </View>
            </View>
          ))}
        </View>
      </View>
    </PhoneScreen>
  )
}
