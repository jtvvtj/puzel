/**
 * Separator — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import { View, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type SeparatorProps = { orientation?: 'horizontal' | 'vertical'; style?: StyleProp<TextStyle> }

export function Separator({ orientation = 'horizontal', style }: SeparatorProps) {
  const c = useRnTheme()
  return (
    <View
      role="separator"
      style={[{ backgroundColor: c.border, flexShrink: 0 }, orientation === 'horizontal' ? { height: 1, width: '100%' } : { width: 1, alignSelf: 'stretch' }, style]}
    />
  )
}
