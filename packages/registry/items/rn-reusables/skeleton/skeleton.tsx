/**
 * Skeleton — port de React Native Reusables (MIT, Founded Labs) con Animated
 * (el original usa react-native-reanimated).
 */
import { useEffect, useRef } from 'react'
import { Animated, type StyleProp, type TextStyle } from 'react-native-web'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type SkeletonProps = { width?: number | string; height?: number; radius?: number; style?: StyleProp<TextStyle> }

export function Skeleton({ width = '100%', height = 16, radius = 6, style }: SkeletonProps) {
  const c = useRnTheme()
  const o = useRef(new Animated.Value(1)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 0.5, duration: 1000, useNativeDriver: false }),
        Animated.timing(o, { toValue: 1, duration: 1000, useNativeDriver: false }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [])
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.accent, opacity: o }, style]} />
}
