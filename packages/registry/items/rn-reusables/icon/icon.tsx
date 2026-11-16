/**
 * Icon — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * El original envuelve un ícono de lucide-react-native (`<Icon as={HeartIcon} />`) y le aplica
 * color y tamaño del tema. Aquí:
 *  - `as`: cualquier componente de ícono que acepte `size` y `color` (p. ej. lucide-react-native
 *    en el proyecto Expo exportado).
 *  - `name`: sin dependencias extra, dibuja uno de los íconos básicos como glifo Unicode, que
 *    funciona igual en react-native-web y en nativo.
 */
import { type ComponentType } from 'react'
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export const ICON_GLYPHS = {
  heart: '♥',
  star: '★',
  check: '✓',
  x: '✕',
  plus: '+',
  minus: '−',
  search: '⌕',
  settings: '⚙',
  bell: '🔔',
  home: '⌂',
  user: '👤',
  mail: '✉',
  phone: '✆',
  calendar: '📅',
  camera: '📷',
  lock: '🔒',
  trash: '🗑',
  edit: '✎',
  share: '↗',
  download: '⤓',
  info: 'ℹ',
  alert: '⚠',
  'chevron-down': '⌄',
  'chevron-right': '›',
  'chevron-left': '‹',
  'arrow-right': '→',
  'arrow-left': '←',
  menu: '☰',
  sun: '☀',
  moon: '☾',
  'map-pin': '📍',
  bookmark: '🔖',
} as const

export type IconName = keyof typeof ICON_GLYPHS

export type IconProps = {
  name?: IconName
  as?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
  size?: number
  color?: string
  strokeWidth?: number
  accessibilityLabel?: string
  style?: StyleProp<TextStyle>
}

export function Icon({ name = 'heart', as: As, size = 16, color, strokeWidth = 2, accessibilityLabel, style }: IconProps) {
  const c = useRnTheme()
  const tint = color || c.foreground
  if (As) return <As size={size} color={tint} strokeWidth={strokeWidth} />
  return (
    <View
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <RNText style={{ fontSize: size * 0.9, lineHeight: size, color: tint, fontWeight: strokeWidth > 2 ? '700' : '400', textAlign: 'center' }}>
        {ICON_GLYPHS[name] ?? '•'}
      </RNText>
    </View>
  )
}
