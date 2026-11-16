/**
 * ToggleGroup — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (selección única o múltiple).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

type Ctx = { isOn: (v: string) => boolean; toggle: (v: string) => void; outline: boolean }
const GroupCtx = createContext<Ctx>({ isOn: () => false, toggle: () => {}, outline: false })

export type ToggleGroupProps = {
  type?: 'single' | 'multiple'
  defaultValue?: string[]
  onValueChange?: (v: string[]) => void
  variant?: 'default' | 'outline'
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function ToggleGroup({ type = 'single', defaultValue = [], onValueChange, variant = 'outline', children, style }: ToggleGroupProps) {
  const c = useRnTheme()
  const [vals, setVals] = useState<string[]>(defaultValue)
  const toggle = (v: string) => {
    const next = type === 'single' ? (vals[0] === v ? [] : [v]) : vals.includes(v) ? vals.filter((x) => x !== v) : [...vals, v]
    setVals(next)
    onValueChange?.(next)
  }
  return (
    <GroupCtx.Provider value={{ isOn: (v) => vals.includes(v), toggle, outline: variant === 'outline' }}>
      <View role="group" style={[styles.group, variant === 'outline' && { borderWidth: 1, borderColor: c.input }, style]}>{children}</View>
    </GroupCtx.Provider>
  )
}

export function ToggleGroupItem({ value, children }: { value: string; children?: ReactNode }) {
  const c = useRnTheme()
  const g = useContext(GroupCtx)
  const on = g.isOn(value)
  return (
    <TextStyleContext.Provider value={{ fontSize: 14, fontWeight: '500', color: on ? c.accentForeground : c.mutedForeground }}>
      <Pressable role="button" aria-pressed={on} onPress={() => g.toggle(value)} style={[styles.item, { backgroundColor: on ? c.accent : 'transparent' }]}>
        {typeof children === 'string' ? <Text>{children}</Text> : children}
      </Pressable>
    </TextStyleContext.Provider>
  )
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: RADIUS.md, overflow: 'hidden' },
  item: { height: 36, minWidth: 40, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
})
