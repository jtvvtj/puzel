/**
 * Fab — port de gluestack-ui (MIT) a StyleSheet. Botón de acción flotante con ícono y etiqueta
 * opcional, tamaños sm/md/lg y posiciones en las esquinas del contenedor.
 */
import { useState } from 'react'
import { Pressable, Text as RNText } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

export type FabProps = {
  label?: string
  icon?: string
  size?: 'sm' | 'md' | 'lg'
  placement?: 'bottom right' | 'bottom left' | 'top right' | 'top left' | 'bottom center' | 'inline'
  color?: string
  onPress?: () => void
}

const S = { sm: { h: 40, fs: 13, icon: 16 }, md: { h: 52, fs: 15, icon: 20 }, lg: { h: 60, fs: 16, icon: 24 } }

export function Fab({ label = 'Nuevo', icon = '+', size = 'md', placement = 'inline', color, onPress }: FabProps) {
  const c = useGsTheme()
  const [press, setPress] = useState(false)
  const s = S[size]
  const pos =
    placement === 'inline'
      ? null
      : {
          position: 'absolute' as const,
          ...(placement.startsWith('bottom') ? { bottom: 20 } : { top: 20 }),
          ...(placement.endsWith('right') ? { right: 20 } : placement.endsWith('left') ? { left: 20 } : { left: '50%', transform: [{ translateX: '-50%' }] }),
        }
  const bg = color ?? c.primary
  const fg = color ? '#ffffff' : c.primaryForeground
  return (
    <Pressable
      role="button"
      onPress={onPress}
      onPressIn={() => setPress(true)}
      onPressOut={() => setPress(false)}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 8,
          height: s.h,
          minWidth: s.h,
          justifyContent: 'center',
          paddingHorizontal: label ? s.h / 2.4 : 0,
          borderRadius: s.h / 2,
          backgroundColor: bg,
          opacity: press ? 0.85 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
        },
        pos,
      ]}
    >
      <RNText style={{ fontFamily: FONT, fontSize: s.icon, lineHeight: s.icon + 2, color: fg, fontWeight: '500' }}>{icon}</RNText>
      {label ? <RNText style={{ fontFamily: FONT, fontSize: s.fs, fontWeight: '600', color: fg }}>{label}</RNText> : null}
    </Pressable>
  )
}
