/**
 * Center — port de gluestack-ui (MIT): centra su contenido en ambos ejes.
 */
import type { ReactNode } from 'react'
import { View } from 'react-native-web'

export function Center({ children, height, style }: { children?: ReactNode; height?: number; style?: unknown }) {
  return <View style={[{ alignItems: 'center', justifyContent: 'center' }, height ? { height } : null, style]}>{children}</View>
}
