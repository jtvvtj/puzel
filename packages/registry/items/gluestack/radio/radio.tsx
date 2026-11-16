/**
 * Radio — port de gluestack-ui (MIT) a StyleSheet. RadioGroup (selección única) + Radio con etiqueta.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

const Ctx = createContext<{ value: string; set: (v: string) => void; color?: string }>({ value: '', set: () => {} })

export function RadioGroup({ value, defaultValue = '', onChange, color, direction = 'column', children, style }: { value?: string; defaultValue?: string; onChange?: (v: string) => void; color?: string; direction?: 'row' | 'column'; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const [inner, setInner] = useState(defaultValue)
  const cur = value ?? inner
  return (
    <Ctx.Provider value={{ value: cur, set: (v) => (setInner(v), onChange?.(v)), color }}>
      <View role="radiogroup" style={[{ flexDirection: direction, gap: direction === 'row' ? 20 : 12 }, style]}>{children}</View>
    </Ctx.Provider>
  )
}

export function Radio({ value, label, isDisabled, children }: { value: string; label?: string; isDisabled?: boolean; children?: ReactNode }) {
  const c = useGsTheme()
  const g = useContext(Ctx)
  const on = g.value === value
  const fill = g.color ?? c.primary
  return (
    <Pressable role="radio" aria-checked={on} onPress={() => !isDisabled && g.set(value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: isDisabled ? 0.5 : 1 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: on ? 2 : 1.5, borderColor: on ? fill : c.ring, alignItems: 'center', justifyContent: 'center' }}>
        {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: fill }} />}
      </View>
      {children ?? (label ? <RNText style={{ fontFamily: FONT, fontSize: 14, color: c.foreground }}>{label}</RNText> : null)}
    </Pressable>
  )
}
