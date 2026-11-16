/**
 * Text — port de React Native Reusables (MIT, Founded Labs) a StyleSheet puro.
 * El original usa NativeWind (className + TextClassContext); aquí `TextStyleContext`
 * permite que Button/Badge/etc. definan el estilo de texto de sus hijos.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { Text as RNText, StyleSheet, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme, type RnColors } from './theme'

export type TextVariant = 'default' | 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'blockquote' | 'code' | 'lead' | 'large' | 'small' | 'muted'

export const TextStyleContext = createContext<Record<string, unknown> | undefined>(undefined)

const base = StyleSheet.create({
  default: { fontSize: 16 },
  h1: { fontSize: 36, fontWeight: '800', letterSpacing: -0.9, textAlign: 'center' },
  h2: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6, paddingBottom: 8, borderBottomWidth: 1 },
  h3: { fontSize: 24, fontWeight: '600', letterSpacing: -0.4 },
  h4: { fontSize: 20, fontWeight: '600', letterSpacing: -0.3 },
  p: { fontSize: 16, lineHeight: 28, marginTop: 12 },
  blockquote: { fontSize: 16, fontStyle: 'italic', borderLeftWidth: 2, paddingLeft: 12, marginTop: 16 },
  code: { fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13, fontWeight: '600', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  lead: { fontSize: 20 },
  large: { fontSize: 18, fontWeight: '600' },
  small: { fontSize: 14, fontWeight: '500', lineHeight: 16 },
  muted: { fontSize: 14 },
})

function colorFor(variant: TextVariant, c: RnColors) {
  switch (variant) {
    case 'h2':
      return { color: c.foreground, borderColor: c.border }
    case 'blockquote':
      return { color: c.foreground, borderColor: c.border }
    case 'code':
      return { color: c.foreground, backgroundColor: c.muted }
    case 'lead':
    case 'muted':
      return { color: c.mutedForeground }
    default:
      return { color: c.foreground }
  }
}

export type TextProps = {
  variant?: TextVariant
  children?: ReactNode
  style?: StyleProp<TextStyle>
  numberOfLines?: number
  [k: string]: unknown
}

export function Text({ variant = 'default', style, children, ...props }: TextProps) {
  const c = useRnTheme()
  const inherited = useContext(TextStyleContext)
  return (
    <RNText
      role={variant.startsWith('h') ? 'heading' : undefined}
      style={[{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }, base[variant], colorFor(variant, c), inherited, style]}
      {...props}
    >
      {children}
    </RNText>
  )
}
