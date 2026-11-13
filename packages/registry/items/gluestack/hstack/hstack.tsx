/**
 * HStack — port de gluestack-ui (MIT): fila con espaciado uniforme (`space`) y `reversed`.
 */
import type { ReactNode } from 'react'
import { View } from 'react-native-web'
import { SPACE, type GsSpace } from '@reg/gluestack/box/tokens'

export type HStackProps = { children?: ReactNode; space?: GsSpace; reversed?: boolean; align?: 'flex-start' | 'center' | 'flex-end' | 'stretch'; wrap?: boolean; style?: unknown }

export function HStack({ children, space = 'md', reversed, align = 'center', wrap, style }: HStackProps) {
  return <View style={[{ flexDirection: reversed ? 'row-reverse' : 'row', gap: SPACE[space], alignItems: align, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>
}
