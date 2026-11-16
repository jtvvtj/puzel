/**
 * Divider — port de gluestack-ui (MIT): línea separadora horizontal o vertical.
 */
import { View, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export function Divider({ orientation = 'horizontal', thickness = 1, color, style }: { orientation?: 'horizontal' | 'vertical'; thickness?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const c = useGsTheme()
  return (
    <View
      role="separator"
      style={[
        { backgroundColor: color ?? c.border },
        orientation === 'horizontal' ? { height: thickness, width: '100%' } : { width: thickness, alignSelf: 'stretch' },
        style,
      ]}
    />
  )
}
