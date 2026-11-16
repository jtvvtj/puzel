/**
 * Link — port de gluestack-ui (MIT) a StyleSheet. Enlace con subrayado al pasar el cursor,
 * ícono opcional y apertura de URL (en web, `href` real).
 */
import { useState } from 'react'
import { Linking, Pressable, Text as RNText } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

export type LinkProps = { children?: string; href?: string; isExternal?: boolean; color?: string; size?: number; onPress?: () => void }

export function Link({ children = 'Ver términos y condiciones', href = '#', isExternal = false, color, size = 14, onPress }: LinkProps) {
  const c = useGsTheme()
  const [hover, setHover] = useState(false)
  const col = color ?? (c.background === '#ffffff' ? '#2563eb' : '#60a5fa')
  return (
    <Pressable
      role="link"
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        if (onPress) return onPress()
        if (href && href !== '#') void Linking.openURL(href)
      }}
      style={{ alignSelf: 'flex-start' }}
    >
      <RNText style={{ fontFamily: FONT, fontSize: size, color: col, textDecorationLine: hover ? 'underline' : 'none', fontWeight: '500' }}>
        {children}
        {isExternal ? ' ↗' : ''}
      </RNText>
    </Pressable>
  )
}
