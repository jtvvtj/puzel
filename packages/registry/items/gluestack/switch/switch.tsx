/**
 * Switch — port de gluestack-ui (MIT) a StyleSheet + Animated. Tamaños sm/md/lg y color de pista.
 */
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

const SZ = { sm: { w: 32, h: 18 }, md: { w: 44, h: 24 }, lg: { w: 56, h: 30 } }

export type SwitchProps = { value?: boolean; defaultValue?: boolean; onToggle?: (v: boolean) => void; size?: 'sm' | 'md' | 'lg'; trackColor?: string; isDisabled?: boolean; style?: StyleProp<TextStyle> }

export function Switch({ value, defaultValue = false, onToggle, size = 'md', trackColor, isDisabled, style }: SwitchProps) {
  const c = useGsTheme()
  const [inner, setInner] = useState(defaultValue)
  const on = value ?? inner
  const { w, h } = SZ[size]
  const x = useRef(new Animated.Value(on ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(x, { toValue: on ? 1 : 0, duration: 180, useNativeDriver: false }).start()
  }, [on])
  const knob = h - 4
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      onPress={() => {
        if (isDisabled) return
        setInner(!on)
        onToggle?.(!on)
      }}
      style={[{ width: w, height: h, borderRadius: h, padding: 2, backgroundColor: on ? (trackColor ?? c.primary) : c.input, opacity: isDisabled ? 0.5 : 1 }, style]}
    >
      <Animated.View
        style={{
          width: knob,
          height: knob,
          borderRadius: knob,
          backgroundColor: '#ffffff',
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, w - h] }) }],
        }}
      />
    </Pressable>
  )
}
