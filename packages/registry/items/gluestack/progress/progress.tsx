/**
 * Progress — port de gluestack-ui (MIT) a StyleSheet + Animated: barra con transición suave.
 */
import { useEffect, useRef, useState } from 'react'
import { Animated, View, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

const H = { xs: 2, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 20 }

export function Progress({ value = 50, size = 'md', color, style }: { value?: number; size?: keyof typeof H; color?: string; style?: StyleProp<TextStyle> }) {
  const c = useGsTheme()
  const [w, setW] = useState(0)
  const a = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(a, { toValue: Math.min(100, Math.max(0, value)), duration: 450, useNativeDriver: false }).start()
  }, [value])
  return (
    <View
      role="progressbar"
      aria-valuenow={value}
      onLayout={(e: { nativeEvent: { layout: { width: number } } }) => setW(e.nativeEvent.layout.width)}
      style={[{ height: H[size], borderRadius: 99, backgroundColor: c.muted, overflow: 'hidden', alignSelf: 'stretch' }, style]}
    >
      <Animated.View style={{ height: '100%', borderRadius: 99, backgroundColor: color ?? c.primary, width: a.interpolate({ inputRange: [0, 100], outputRange: [0, w] }) }} />
    </View>
  )
}
