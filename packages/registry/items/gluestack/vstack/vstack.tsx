/**
 * VStack — port de gluestack-ui (MIT): columna con espaciado uniforme (`space`) y `reversed`.
 */
import type { ReactNode } from 'react'
import { View } from 'react-native-web'
import { SPACE, type GsSpace } from '@reg/gluestack/box/tokens'

export type VStackProps = { children?: ReactNode; space?: GsSpace; reversed?: boolean; align?: 'flex-start' | 'center' | 'flex-end' | 'stretch'; style?: unknown }

export function VStack({ children, space = 'md', reversed, align = 'stretch', style }: VStackProps) {
  return <View style={[{ flexDirection: reversed ? 'column-reverse' : 'column', gap: SPACE[space], alignItems: align }, style]}>{children}</View>
}
