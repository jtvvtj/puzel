/**
 * Switch — port de React Native Reusables (MIT, Founded Labs) a StyleSheet + Animated
 * (el original usa @rn-primitives/switch).
 */
import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type SwitchProps = { checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (v: boolean) => void; disabled?: boolean; style?: StyleProp<TextStyle> }

export function Switch({ checked, defaultChecked = false, onCheckedChange, disabled, style }: SwitchProps) {
  const c = useRnTheme()
  const [inner, setInner] = useState(defaultChecked)
  const on = checked ?? inner
  const x = useRef(new Animated.Value(on ? 1 : 0)).current
  useEffect(() => {
    Animated.timing(x, { toValue: on ? 1 : 0, duration: 160, useNativeDriver: false }).start()
  }, [on])
  const toggle = () => {
    if (disabled) return
    setInner(!on)
    onCheckedChange?.(!on)
  }
  return (
    <Pressable
      role="switch"
      aria-checked={on}
      onPress={toggle}
      style={[styles.track, { backgroundColor: on ? c.primary : c.input }, disabled && { opacity: 0.5 }, style]}
    >
      <Animated.View
        style={[
          styles.thumb,
          { backgroundColor: on ? c.primaryForeground : c.background, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 14] }) }] },
        ]}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  track: { width: 32, height: 18, borderRadius: 999, padding: 1, justifyContent: 'center' },
  thumb: { width: 16, height: 16, borderRadius: 999, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
})
