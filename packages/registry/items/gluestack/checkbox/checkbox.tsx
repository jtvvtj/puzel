/**
 * Checkbox — port de gluestack-ui (MIT) a StyleSheet. Checkbox con etiqueta y CheckboxGroup
 * (valor = arreglo de seleccionados), tamaños sm/md/lg y estados invalid/disabled.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

const Group = createContext<{ value: string[]; toggle: (v: string) => void } | null>(null)
const BOX = { sm: 16, md: 20, lg: 24 }

export type CheckboxProps = {
  value?: string
  label?: string
  size?: 'sm' | 'md' | 'lg'
  isChecked?: boolean
  defaultIsChecked?: boolean
  isDisabled?: boolean
  isInvalid?: boolean
  color?: string
  onChange?: (checked: boolean) => void
  children?: ReactNode
}

export function Checkbox({ value = '', label, size = 'md', isChecked, defaultIsChecked = false, isDisabled, isInvalid, color, onChange, children }: CheckboxProps) {
  const c = useGsTheme()
  const group = useContext(Group)
  const [inner, setInner] = useState(defaultIsChecked)
  const on = group ? group.value.includes(value) : (isChecked ?? inner)
  const d = BOX[size]
  const fill = color ?? c.primary
  const toggle = () => {
    if (isDisabled) return
    if (group) group.toggle(value)
    else setInner(!on)
    onChange?.(!on)
  }
  return (
    <Pressable role="checkbox" aria-checked={on} onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: isDisabled ? 0.5 : 1 }}>
      <View
        style={{
          width: d,
          height: d,
          borderRadius: RADIUS.sm,
          borderWidth: on ? 0 : 1.5,
          borderColor: isInvalid ? c.error : c.ring,
          backgroundColor: on ? fill : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {on && <RNText style={{ color: color ? '#fff' : c.primaryForeground, fontSize: d * 0.7, fontWeight: '800', lineHeight: d }}>✓</RNText>}
      </View>
      {children ?? (label ? <RNText style={{ fontFamily: FONT, fontSize: size === 'lg' ? 16 : 14, color: isInvalid ? c.error : c.foreground }}>{label}</RNText> : null)}
    </Pressable>
  )
}

export function CheckboxGroup({ value, defaultValue = [], onChange, children, style }: { value?: string[]; defaultValue?: string[]; onChange?: (v: string[]) => void; children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const [inner, setInner] = useState(defaultValue)
  const cur = value ?? inner
  const toggle = (v: string) => {
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]
    setInner(next)
    onChange?.(next)
  }
  return (
    <Group.Provider value={{ value: cur, toggle }}>
      <View style={[{ gap: 12 }, style]}>{children}</View>
    </Group.Provider>
  )
}
