/**
 * Box — port de gluestack-ui (MIT) a StyleSheet. Contenedor base (View) con atajos de estilo.
 * También aloja los tokens compartidos de la librería (`./tokens`).
 */
import type { ReactNode } from 'react'
import { View, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useGsTheme } from './tokens'

export type BoxProps = {
  children?: ReactNode
  /** relleno interno en px */
  padding?: number
  /** color de fondo; `card`/`muted` usan el tema, cualquier otro valor se usa tal cual */
  background?: 'none' | 'card' | 'muted' | 'primary' | string
  bordered?: boolean
  rounded?: keyof typeof RADIUS
  style?: StyleProp<TextStyle>
}

export function Box({ children, padding = 0, background = 'none', bordered = false, rounded = 'lg', style }: BoxProps) {
  const c = useGsTheme()
  const bg =
    background === 'none' ? 'transparent' : background === 'card' ? c.card : background === 'muted' ? c.muted : background === 'primary' ? c.primary : background
  return (
    <View style={[{ padding, backgroundColor: bg, borderRadius: RADIUS[rounded] }, bordered && { borderWidth: 1, borderColor: c.border }, style]}>
      {children}
    </View>
  )
}
