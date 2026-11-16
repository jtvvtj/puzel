/**
 * Accordion — port de React Native Reusables (MIT, Founded Labs) a StyleSheet
 * (sin @rn-primitives/accordion ni reanimated).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

type Ctx = { open: string[]; toggle: (v: string) => void }
const AccCtx = createContext<Ctx>({ open: [], toggle: () => {} })
const ItemCtx = createContext('')

export function Accordion({ type = 'single', defaultValue = [], children, style }: { type?: 'single' | 'multiple'; defaultValue?: string[]; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const [open, setOpen] = useState<string[]>(defaultValue)
  const toggle = (v: string) =>
    setOpen((o) => (o.includes(v) ? o.filter((x) => x !== v) : type === 'single' ? [v] : [...o, v]))
  return (
    <AccCtx.Provider value={{ open, toggle }}>
      <View style={[{ width: '100%' }, style]}>{children}</View>
    </AccCtx.Provider>
  )
}

export function AccordionItem({ value, children }: { value: string; children?: ReactNode }) {
  const c = useRnTheme()
  return (
    <ItemCtx.Provider value={value}>
      <View style={{ borderBottomWidth: 1, borderColor: c.border }}>{children}</View>
    </ItemCtx.Provider>
  )
}

export function AccordionTrigger({ children }: { children?: ReactNode }) {
  const c = useRnTheme()
  const value = useContext(ItemCtx)
  const acc = useContext(AccCtx)
  const isOpen = acc.open.includes(value)
  return (
    <Pressable role="button" aria-expanded={isOpen} onPress={() => acc.toggle(value)} style={styles.trigger}>
      <Text style={{ flex: 1, fontSize: 14, fontWeight: '500' }}>{children}</Text>
      <Text style={{ color: c.mutedForeground, fontSize: 12, transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>▼</Text>
    </Pressable>
  )
}

export function AccordionContent({ children }: { children?: ReactNode }) {
  const value = useContext(ItemCtx)
  const acc = useContext(AccCtx)
  if (!acc.open.includes(value)) return null
  return <View style={{ paddingBottom: 16 }}>{typeof children === 'string' ? <Text style={{ fontSize: 14, lineHeight: 20 }}>{children}</Text> : children}</View>
}

const styles = StyleSheet.create({ trigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 16 } })
