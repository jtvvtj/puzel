/**
 * Accordion — port de gluestack-ui (MIT) a StyleSheet (el original usa @gluestack-ui/core + NativeWind).
 * Tipo single / multiple, colapsable, variantes filled / unfilled.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type AccordionEntry = { value: string; title: string; content: ReactNode; isDisabled?: boolean }

export type AccordionProps = {
  items?: AccordionEntry[]
  type?: 'single' | 'multiple'
  isCollapsible?: boolean
  defaultValue?: string[]
  variant?: 'filled' | 'unfilled'
  style?: StyleProp<TextStyle>
}

const DEFAULT_ITEMS: AccordionEntry[] = [
  { value: 'a', title: '¿Cuánto tarda el envío?', content: 'Los pedidos llegan entre 24 y 72 horas hábiles según tu ciudad.' },
  { value: 'b', title: '¿Puedo devolver un producto?', content: 'Sí, tienes 30 días para devolverlo sin costo desde la app.' },
  { value: 'c', title: '¿Qué medios de pago aceptan?', content: 'Tarjetas de crédito y débito, transferencia y billeteras digitales.' },
]

export function Accordion({ items = DEFAULT_ITEMS, type = 'single', isCollapsible = true, defaultValue = ['a'], variant = 'filled', style }: AccordionProps) {
  const c = useGsTheme()
  const [open, setOpen] = useState<string[]>(defaultValue)
  const toggle = (v: string) => {
    setOpen((prev) => {
      const isOpen = prev.includes(v)
      if (type === 'multiple') return isOpen ? prev.filter((x) => x !== v) : [...prev, v]
      if (isOpen) return isCollapsible ? [] : prev
      return [v]
    })
  }
  return (
    <View
      style={[
        { alignSelf: 'stretch', borderRadius: RADIUS.lg, overflow: 'hidden' },
        variant === 'filled' ? { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } } : null,
        style,
      ]}
    >
      {items.map((it, i) => {
        const isOpen = open.includes(it.value)
        return (
          <View key={it.value} style={i > 0 ? { borderTopWidth: 1, borderTopColor: c.border } : undefined}>
            <Pressable
              role="button"
              aria-expanded={isOpen}
              disabled={it.isDisabled}
              onPress={() => toggle(it.value)}
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12, opacity: it.isDisabled ? 0.45 : 1 }}
            >
              <RNText style={{ flex: 1, fontFamily: FONT, fontSize: 15, fontWeight: '600', color: c.foreground }}>{it.title}</RNText>
              <RNText style={{ fontFamily: FONT, fontSize: 14, color: c.mutedForeground, transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>⌄</RNText>
            </Pressable>
            {isOpen && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                {typeof it.content === 'string' ? (
                  <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 21, color: c.mutedForeground }}>{it.content}</RNText>
                ) : (
                  it.content
                )}
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}
