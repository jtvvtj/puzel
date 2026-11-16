/**
 * Select — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 * El original usa @rn-primitives/select + portal; aquí la lista se ancla al disparador con las
 * primitivas flotantes del Popover. API compatible: Select, SelectTrigger, SelectValue,
 * SelectContent, SelectGroup, SelectLabel, SelectItem y SelectSeparator.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FloatingContent, FloatingRoot, useFloating } from '@reg/rn-reusables/popover/popover'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type SelectOption = { value: string; label: string }

type SelectCtx = { value?: SelectOption; onValueChange: (o: SelectOption) => void; disabled?: boolean }
const Ctx = createContext<SelectCtx>({ onValueChange: () => {} })

export type SelectProps = {
  value?: SelectOption
  defaultValue?: SelectOption
  onValueChange?: (o: SelectOption) => void
  defaultOpen?: boolean
  disabled?: boolean
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Select({ value, defaultValue, onValueChange, defaultOpen, disabled, children, style }: SelectProps) {
  const [inner, setInner] = useState<SelectOption | undefined>(defaultValue)
  return (
    <Ctx.Provider
      value={{
        value: value ?? inner,
        disabled,
        onValueChange: (o) => {
          setInner(o)
          onValueChange?.(o)
        },
      }}
    >
      <FloatingRoot defaultOpen={defaultOpen} style={style}>
        {children}
      </FloatingRoot>
    </Ctx.Provider>
  )
}

export function SelectTrigger({ children, size = 'default', style }: { children?: ReactNode; size?: 'default' | 'sm'; style?: StyleProp<TextStyle> }) {
  const c = useRnTheme()
  const { disabled } = useContext(Ctx)
  const { open, setOpen } = useFloating()
  return (
    <Pressable
      role="combobox"
      aria-expanded={open}
      disabled={disabled}
      onPress={() => setOpen(!open)}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          height: size === 'sm' ? 32 : 40,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: open ? c.ring : c.input,
          borderRadius: RADIUS.md,
          backgroundColor: c.background,
          opacity: disabled ? 0.5 : 1,
          minWidth: 180,
        },
        style,
      ]}
    >
      {children}
      <Text style={{ fontSize: 12, color: c.mutedForeground, transform: [{ rotate: open ? '180deg' : '0deg' }] }}>▾</Text>
    </Pressable>
  )
}

export function SelectValue({ placeholder = 'Selecciona…' }: { placeholder?: string }) {
  const c = useRnTheme()
  const { value } = useContext(Ctx)
  return (
    <Text numberOfLines={1} style={{ fontSize: 14, flex: 1, color: value ? c.foreground : c.mutedForeground }}>
      {value?.label ?? placeholder}
    </Text>
  )
}

export function SelectContent({ children, maxHeight = 240, width, style }: { children?: ReactNode; maxHeight?: number; width?: number; style?: StyleProp<TextStyle> }) {
  return (
    <FloatingContent role="listbox" side="bottom" align="start" sideOffset={4} width={width} style={[{ padding: 4, minWidth: 180 }, style]}>
      <ScrollView style={{ maxHeight }}>{children}</ScrollView>
    </FloatingContent>
  )
}

export function SelectGroup({ children }: { children?: ReactNode }) {
  return <View role="group">{children}</View>
}

export function SelectLabel({ children }: { children?: ReactNode }) {
  const c = useRnTheme()
  return <Text style={{ fontSize: 12, color: c.mutedForeground, paddingHorizontal: 8, paddingVertical: 6 }}>{children}</Text>
}

export function SelectItem({ value, label, disabled, children }: { value: string; label: string; disabled?: boolean; children?: ReactNode }) {
  const c = useRnTheme()
  const ctx = useContext(Ctx)
  const { setOpen } = useFloating()
  const [hover, setHover] = useState(false)
  const selected = ctx.value?.value === value
  return (
    <Pressable
      role="option"
      aria-selected={selected}
      disabled={disabled}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        ctx.onValueChange({ value, label })
        setOpen(false)
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 32,
        paddingVertical: 6,
        paddingLeft: 8,
        paddingRight: 32,
        borderRadius: RADIUS.sm,
        backgroundColor: hover && !disabled ? c.accent : 'transparent',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children ?? <Text style={{ fontSize: 14 }}>{label}</Text>}
      {selected ? <Text style={{ position: 'absolute', right: 10, fontSize: 13 }}>✓</Text> : null}
    </Pressable>
  )
}

export function SelectSeparator() {
  const c = useRnTheme()
  return <View role="separator" style={{ height: 1, backgroundColor: c.border, marginVertical: 4, marginHorizontal: -4 }} />
}
