/**
 * Card — port de gluestack-ui (MIT) a StyleSheet. Variantes elevated / outline / ghost / filled
 * y tamaños sm / md / lg.
 */
import type { ReactNode } from 'react'
import { View, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type CardProps = { children?: ReactNode; variant?: 'elevated' | 'outline' | 'ghost' | 'filled'; size?: 'sm' | 'md' | 'lg'; style?: StyleProp<TextStyle> }

const PAD = { sm: 12, md: 16, lg: 24 }

export function Card({ children, variant = 'elevated', size = 'md', style }: CardProps) {
  const c = useGsTheme()
  const v =
    variant === 'outline'
      ? { borderWidth: 1, borderColor: c.border, backgroundColor: c.card }
      : variant === 'ghost'
        ? { backgroundColor: 'transparent' }
        : variant === 'filled'
          ? { backgroundColor: c.muted }
          : { backgroundColor: c.card, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, borderWidth: 1, borderColor: c.border }
  return <View style={[{ borderRadius: RADIUS.xl, padding: PAD[size], gap: 8 }, v, style]}>{children}</View>
}
