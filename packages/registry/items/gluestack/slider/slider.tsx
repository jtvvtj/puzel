/**
 * Slider — port de gluestack-ui (MIT) a StyleSheet. Arrastre con el sistema de responders de RN
 * (funciona igual en nativo y en react-native-web). Pista, relleno y thumb con color configurable.
 */
import { useRef, useState } from 'react'
import { View, type StyleProp, type TextStyle } from 'react-native-web'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export type SliderProps = { value?: number; defaultValue?: number; minValue?: number; maxValue?: number; step?: number; onChange?: (v: number) => void; color?: string; size?: 'sm' | 'md' | 'lg'; isDisabled?: boolean; style?: StyleProp<TextStyle> }

const TRACK = { sm: 4, md: 6, lg: 8 }
const THUMB = { sm: 16, md: 20, lg: 24 }

export function Slider({ value, defaultValue = 50, minValue = 0, maxValue = 100, step = 1, onChange, color, size = 'md', isDisabled, style }: SliderProps) {
  const c = useGsTheme()
  const [inner, setInner] = useState(defaultValue)
  const [width, setWidth] = useState(0)
  const cur = Math.min(maxValue, Math.max(minValue, value ?? inner))
  const pct = (cur - minValue) / (maxValue - minValue || 1)
  const ref = useRef<{ pageX0: number; left0: number }>({ pageX0: 0, left0: 0 })
  const fill = color ?? c.primary
  const t = THUMB[size]

  const setFromX = (x: number) => {
    if (!width) return
    const raw = minValue + (Math.min(width, Math.max(0, x)) / width) * (maxValue - minValue)
    const v = Math.round(raw / step) * step
    setInner(v)
    onChange?.(v)
  }

  return (
    <View
      role="slider"
      aria-valuenow={cur}
      onLayout={(e: { nativeEvent: { layout: { width: number } } }) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => !isDisabled}
      onMoveShouldSetResponder={() => !isDisabled}
      onResponderGrant={(e: { nativeEvent: { locationX: number; pageX: number } }) => {
        ref.current = { pageX0: e.nativeEvent.pageX, left0: e.nativeEvent.locationX }
        setFromX(e.nativeEvent.locationX)
      }}
      onResponderMove={(e: { nativeEvent: { pageX: number } }) => setFromX(ref.current.left0 + e.nativeEvent.pageX - ref.current.pageX0)}
      style={[{ height: t + 12, justifyContent: 'center', alignSelf: 'stretch', opacity: isDisabled ? 0.5 : 1, cursor: 'pointer', ...({ userSelect: 'none' } as object) }, style]}
    >
      <View pointerEvents="none" style={{ height: TRACK[size], borderRadius: 99, backgroundColor: c.muted, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: fill }} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: Math.max(0, pct * width - t / 2),
          width: t,
          height: t,
          borderRadius: t,
          backgroundColor: '#ffffff',
          borderWidth: 2,
          borderColor: fill,
          shadowColor: '#000',
          shadowOpacity: 0.15,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 1 },
        }}
      />
    </View>
  )
}
