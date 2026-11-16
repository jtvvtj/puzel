/**
 * RadioGroup — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/radio-group).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

const Ctx = createContext<{ value: string; set: (v: string) => void }>({ value: '', set: () => {} })

export type RadioGroupProps = { value?: string; defaultValue?: string; onValueChange?: (v: string) => void; children?: ReactNode; style?: StyleProp<TextStyle> }

export function RadioGroup({ value, defaultValue = '', onValueChange, children, style }: RadioGroupProps) {
  const [inner, setInner] = useState(defaultValue)
  const v = value ?? inner
  return (
    <Ctx.Provider value={{ value: v, set: (n) => (setInner(n), onValueChange?.(n)) }}>
      <View role="radiogroup" style={[{ gap: 12 }, style]}>{children}</View>
    </Ctx.Provider>
  )
}

export function RadioGroupItem({ value, label }: { value: string; label?: string }) {
  const c = useRnTheme()
  const ctx = useContext(Ctx)
  const on = ctx.value === value
  return (
    <Pressable role="radio" aria-checked={on} onPress={() => ctx.set(value)} style={styles.row}>
      <View style={[styles.outer, { borderColor: on ? c.primary : c.input }]}>{on ? <View style={[styles.dot, { backgroundColor: c.primary }]} /> : null}</View>
      {label ? <Text variant="small">{label}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  outer: { width: 16, height: 16, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 999 },
})
