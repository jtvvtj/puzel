/**
 * Separator — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import { View } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type SeparatorProps = { orientation?: 'horizontal' | 'vertical'; style?: unknown }

export function Separator({ orientation = 'horizontal', style }: SeparatorProps) {
  const c = useRnTheme()
  return (
    <View
      role="separator"
      style={[{ backgroundColor: c.border, flexShrink: 0 }, orientation === 'horizontal' ? { height: 1, width: '100%' } : { width: 1, alignSelf: 'stretch' }, style]}
    />
  )
}
