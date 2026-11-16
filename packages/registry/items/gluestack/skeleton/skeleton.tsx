/**
 * Skeleton — port de gluestack-ui (MIT) a StyleSheet + Animated: bloque pulsante y SkeletonText
 * (varias líneas, la última más corta). Variantes rounded / sharp / circular.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, View, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

function usePulse() {
  const a = useRef(new Animated.Value(0.5)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: false }),
        Animated.timing(a, { toValue: 0.5, duration: 700, useNativeDriver: false }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [])
  return a
}

export type SkeletonProps = { variant?: 'rounded' | 'sharp' | 'circular'; width?: number | string; height?: number; isLoaded?: boolean; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Skeleton({ variant = 'rounded', width = '100%', height = 16, isLoaded, children, style }: SkeletonProps) {
  const c = useGsTheme()
  const op = usePulse()
  if (isLoaded) return <>{children}</>
  const radius = variant === 'circular' ? 999 : variant === 'sharp' ? 0 : 8
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.muted, opacity: op }, style]} />
}

export function SkeletonText({ _lines = 3, gap = 8, height = 12 }: { _lines?: number; gap?: number; height?: number }) {
  return (
    <View style={{ gap, alignSelf: 'stretch' }}>
      {Array.from({ length: _lines }, (_, i) => (
        <Skeleton key={i} height={height} width={i === _lines - 1 && _lines > 1 ? '60%' : '100%'} />
      ))}
    </View>
  )
}
