/**
 * Label — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/label).
 */
import type { StyleProp, TextStyle } from 'react-native-web'
import type { ReactNode } from 'react'
import { Text } from '@reg/rn-reusables/text/text'

export type LabelProps = { children?: ReactNode; disabled?: boolean; style?: StyleProp<TextStyle> }

export function Label({ children = 'Etiqueta', disabled, style }: LabelProps) {
  return <Text style={[{ fontSize: 14, fontWeight: '500', lineHeight: 16 }, disabled && { opacity: 0.5 }, style]}>{children}</Text>
}
