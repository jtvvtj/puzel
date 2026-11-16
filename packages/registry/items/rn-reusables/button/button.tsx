/**
 * Button — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin NativeWind).
 * Variantes y tamaños equivalentes a `buttonVariants` del original.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme, type RnColors } from '@reg/rn-reusables/text/theme'

export type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon'

export type ButtonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  onPress?: () => void
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

const sizes = StyleSheet.create({
  default: { height: 40, paddingHorizontal: 16 },
  sm: { height: 36, paddingHorizontal: 12, gap: 6 },
  lg: { height: 44, paddingHorizontal: 24 },
  icon: { height: 40, width: 40 },
})

function variantStyle(v: ButtonVariant, c: RnColors, active: boolean) {
  switch (v) {
    case 'destructive':
      return { box: { backgroundColor: c.destructive, opacity: active ? 0.9 : 1 }, text: { color: '#ffffff' } }
    case 'outline':
      return { box: { backgroundColor: active ? c.accent : c.background, borderWidth: 1, borderColor: c.border }, text: { color: c.foreground } }
    case 'secondary':
      return { box: { backgroundColor: c.secondary, opacity: active ? 0.8 : 1 }, text: { color: c.secondaryForeground } }
    case 'ghost':
      return { box: { backgroundColor: active ? c.accent : 'transparent' }, text: { color: c.foreground } }
    case 'link':
      return { box: { backgroundColor: 'transparent' }, text: { color: c.primary, textDecorationLine: active ? 'underline' : 'none' } }
    default:
      return { box: { backgroundColor: c.primary, opacity: active ? 0.9 : 1 }, text: { color: c.primaryForeground } }
  }
}

export function Button({ variant = 'default', size = 'default', disabled, onPress, children, style }: ButtonProps) {
  const c = useRnTheme()
  const [active, setActive] = useState(false)
  const v = variantStyle(variant, c, active)
  const shadow = variant === 'ghost' || variant === 'link' ? null : styles.shadow
  return (
    <TextStyleContext.Provider value={{ fontSize: 14, fontWeight: '500', ...v.text }}>
      <Pressable
        role="button"
        disabled={disabled}
        onPress={onPress}
        onHoverIn={() => setActive(true)}
        onHoverOut={() => setActive(false)}
        onPressIn={() => setActive(true)}
        onPressOut={() => setActive(false)}
        style={[styles.base, sizes[size], v.box, shadow, disabled && styles.disabled, style]}
      >
        {typeof children === 'string' ? <Text>{children}</Text> : <View style={styles.row}>{children}</View>}
      </Pressable>
    </TextStyleContext.Provider>
  )
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: RADIUS.md, flexShrink: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shadow: { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  disabled: { opacity: 0.5 },
})
