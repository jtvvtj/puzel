/**
 * Toggle — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/toggle).
 */
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type ToggleProps = {
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (v: boolean) => void
  variant?: 'default' | 'outline'
  size?: 'default' | 'sm' | 'lg'
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

const H = { default: 36, sm: 32, lg: 40 }

export function Toggle({ pressed, defaultPressed = false, onPressedChange, variant = 'default', size = 'default', children = 'B', style }: ToggleProps) {
  const c = useRnTheme()
  const [inner, setInner] = useState(defaultPressed)
  const on = pressed ?? inner
  return (
    <TextStyleContext.Provider value={{ fontSize: 14, fontWeight: '600', color: on ? c.accentForeground : c.foreground }}>
      <Pressable
        role="button"
        aria-pressed={on}
        onPress={() => (setInner(!on), onPressedChange?.(!on))}
        style={[
          styles.base,
          { height: H[size], minWidth: H[size], backgroundColor: on ? c.accent : 'transparent' },
          variant === 'outline' && { borderWidth: 1, borderColor: c.input },
          style,
        ]}
      >
        {typeof children === 'string' ? <Text>{children}</Text> : children}
      </Pressable>
    </TextStyleContext.Provider>
  )
}

const styles = StyleSheet.create({ base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: RADIUS.md, paddingHorizontal: 10 } })
