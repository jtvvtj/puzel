/**
 * Collapsible — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/collapsible).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, View, type StyleProp, type TextStyle } from 'react-native-web'

const Ctx = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} })

export function Collapsible({ defaultOpen = false, children, style }: { defaultOpen?: boolean; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o) }}>
      <View style={[{ width: '100%', gap: 8 }, style]}>{children}</View>
    </Ctx.Provider>
  )
}
export function CollapsibleTrigger({ children, style }: { children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const ctx = useContext(Ctx)
  return (
    <Pressable role="button" aria-expanded={ctx.open} onPress={ctx.toggle} style={style}>
      {children}
    </Pressable>
  )
}
export function CollapsibleContent({ children, style }: { children?: ReactNode; style?: StyleProp<TextStyle> }) {
  return useContext(Ctx).open ? <View style={[{ gap: 8 }, style]}>{children}</View> : null
}
export function useCollapsible() {
  return useContext(Ctx)
}
