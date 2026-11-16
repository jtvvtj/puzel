/**
 * Text — port de gluestack-ui (MIT) a StyleSheet. Escala de tamaños 2xs–6xl y modificadores
 * bold / italic / underline / strikeThrough / highlight / sub / isTruncated.
 */
import type { ReactNode } from 'react'
import { Text as RNText, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, FONT_SIZE, useGsTheme, type GsSize } from '@reg/gluestack/box/tokens'

export type TextProps = {
  children?: ReactNode
  size?: GsSize
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikeThrough?: boolean
  highlight?: boolean
  sub?: boolean
  isTruncated?: boolean
  muted?: boolean
  color?: string
  style?: StyleProp<TextStyle>
}

export function Text({ children, size = 'md', bold, italic, underline, strikeThrough, highlight, sub, isTruncated, muted, color, style }: TextProps) {
  const c = useGsTheme()
  const fs = FONT_SIZE[sub ? 'xs' : size]
  const deco = underline && strikeThrough ? 'underline line-through' : underline ? 'underline' : strikeThrough ? 'line-through' : 'none'
  return (
    <RNText
      numberOfLines={isTruncated ? 1 : undefined}
      style={[
        {
          fontFamily: FONT,
          fontSize: fs,
          lineHeight: Math.round(fs * 1.5),
          color: color ?? (muted ? c.mutedForeground : c.foreground),
          fontWeight: bold ? '700' : '400',
          fontStyle: italic ? 'italic' : 'normal',
          textDecorationLine: deco,
        },
        highlight && { backgroundColor: '#fef08a', color: '#0a0a0a' },
        sub && { ...({ verticalAlign: 'sub' } as object) },
        style,
      ]}
    >
      {children}
    </RNText>
  )
}
