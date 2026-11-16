/**
 * Tabs — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/tabs).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

const Ctx = createContext<{ value: string; set: (v: string) => void }>({ value: '', set: () => {} })

export function Tabs({ defaultValue = '', value, onValueChange, children, style }: { defaultValue?: string; value?: string; onValueChange?: (v: string) => void; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const [inner, setInner] = useState(defaultValue)
  const v = value ?? inner
  return (
    <Ctx.Provider value={{ value: v, set: (n) => (setInner(n), onValueChange?.(n)) }}>
      <View style={[{ gap: 8, width: '100%' }, style]}>{children}</View>
    </Ctx.Provider>
  )
}

export function TabsList({ children, style }: { children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useRnTheme()
  return <View role="tablist" style={[styles.list, { backgroundColor: c.muted }, style]}>{children}</View>
}

export function TabsTrigger({ value, children }: { value: string; children?: ReactNode }) {
  const c = useRnTheme()
  const ctx = useContext(Ctx)
  const on = ctx.value === value
  return (
    <TextStyleContext.Provider value={{ fontSize: 14, fontWeight: '500', color: on ? c.foreground : c.mutedForeground }}>
      <Pressable role="tab" aria-selected={on} onPress={() => ctx.set(value)} style={[styles.trigger, on && { backgroundColor: c.background, ...shadow }]}>
        {typeof children === 'string' ? <Text>{children}</Text> : children}
      </Pressable>
    </TextStyleContext.Provider>
  )
}

export function TabsContent({ value, children, style }: { value: string; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const ctx = useContext(Ctx)
  if (ctx.value !== value) return null
  return <View role="tabpanel" style={style}>{children}</View>
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } }
const styles = StyleSheet.create({
  list: { flexDirection: 'row', borderRadius: RADIUS.lg, padding: 3, height: 40, alignItems: 'center' },
  trigger: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.md, paddingHorizontal: 8 },
})
