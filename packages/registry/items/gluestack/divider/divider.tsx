/**
 * Divider — port de gluestack-ui (MIT): línea separadora horizontal o vertical.
 */
import { View } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export function Divider({ orientation = 'horizontal', thickness = 1, color, style }: { orientation?: 'horizontal' | 'vertical'; thickness?: number; color?: string; style?: unknown }) {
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
