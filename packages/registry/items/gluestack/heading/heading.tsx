/**
 * Heading — port de gluestack-ui (MIT) a StyleSheet. Títulos 5xl–xs con peso bold por defecto.
 */
import type { ReactNode } from 'react'
import { Text as RNText, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, FONT_SIZE, useGsTheme } from '@reg/gluestack/box/tokens'

export type HeadingSize = '5xl' | '4xl' | '3xl' | '2xl' | 'xl' | 'lg' | 'md' | 'sm' | 'xs'

export function Heading({ children, size = 'lg', color, style }: { children?: ReactNode; size?: HeadingSize; color?: string; style?: StyleProp<TextStyle> }) {
  const c = useGsTheme()
  const fs = FONT_SIZE[size]
  return (
    <RNText
      role="heading"
      style={[{ fontFamily: FONT, fontSize: fs, lineHeight: Math.round(fs * 1.25), fontWeight: '700', letterSpacing: fs >= 30 ? -0.6 : -0.2, color: color ?? c.foreground }, style]}
    >
      {children}
    </RNText>
  )
}
