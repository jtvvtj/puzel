/**
 * Progress — port de React Native Reusables (MIT, Founded Labs) a StyleSheet + Animated
 * (el original usa @rn-primitives/progress + react-native-reanimated).
 */
import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type ProgressProps = { value?: number; color?: string; style?: StyleProp<TextStyle> }

export function Progress({ value = 60, color, style }: ProgressProps) {
  const c = useRnTheme()
  const anim = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(anim, { toValue: Math.max(0, Math.min(100, value)), duration: 600, useNativeDriver: false }).start()
  }, [value])
  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] })
  return (
    <View role="progressbar" aria-valuenow={value} style={[styles.track, { backgroundColor: `${color ?? c.primary}33` }, style]}>
      <Animated.View style={[styles.bar, { width, backgroundColor: color ?? c.primary }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  track: { height: 8, width: '100%', borderRadius: 999, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 999 },
})
