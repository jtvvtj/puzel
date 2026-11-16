/**
 * Pressable — port de gluestack-ui (MIT) a StyleSheet. Contenedor presionable con estados
 * hover / pressed / focus / disabled. Igual que el original, `style` y `children` pueden ser
 * funciones que reciben el estado actual para cambiar el aspecto.
 */
import { useState, type ReactNode } from 'react'
import { Pressable as RNPressable, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type PressableState = { hovered: boolean; pressed: boolean; focused: boolean; disabled: boolean }

export type PressableProps = {
  children?: ReactNode | ((s: PressableState) => ReactNode)
  onPress?: () => void
  onLongPress?: () => void
  isDisabled?: boolean
  /** estilo por defecto con fondo y borde que reaccionan al estado */
  variant?: 'plain' | 'surface'
  accessibilityLabel?: string
  style?: StyleProp<TextStyle> | ((s: PressableState) => unknown)
}

export function Pressable({ children, onPress, onLongPress, isDisabled = false, variant = 'surface', accessibilityLabel, style }: PressableProps) {
  const c = useGsTheme()
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focused, setFocused] = useState(false)
  const state: PressableState = { hovered, pressed, focused, disabled: isDisabled }
  const surface =
    variant === 'surface'
      ? {
          padding: 16,
          borderRadius: RADIUS.lg,
          borderWidth: 1,
          borderColor: focused ? c.ring : c.border,
          backgroundColor: pressed ? c.muted : hovered ? c.accent : c.background,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        }
      : null
  return (
    <RNPressable
      role="button"
      aria-label={accessibilityLabel}
      disabled={isDisabled}
      onPress={onPress}
      onLongPress={onLongPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[surface, { opacity: isDisabled ? 0.45 : 1 }, typeof style === 'function' ? (style as (s: PressableState) => unknown)(state) : style]}
    >
      {typeof children === 'function' ? children(state) : children}
    </RNPressable>
  )
}
