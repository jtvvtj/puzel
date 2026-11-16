/**
 * AspectRatio — port de React Native Reusables (MIT, Founded Labs) usando la prop `aspectRatio` de RN.
 */
import type { ReactNode } from 'react'
import { View, type StyleProp, type TextStyle } from 'react-native-web'

export function AspectRatio({ ratio = 16 / 9, children, style }: { ratio?: number; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  return <View style={[{ width: '100%', aspectRatio: ratio, overflow: 'hidden' }, style]}>{children}</View>
}
