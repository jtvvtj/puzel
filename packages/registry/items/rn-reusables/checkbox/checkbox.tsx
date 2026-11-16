/**
 * Checkbox — port de React Native Reusables (MIT, Founded Labs) a StyleSheet
 * (el original usa @rn-primitives/checkbox + lucide-react-native).
 */
import { useState } from 'react'
import { Pressable, StyleSheet, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type CheckboxProps = { checked?: boolean; defaultChecked?: boolean; onCheckedChange?: (v: boolean) => void; disabled?: boolean; style?: StyleProp<TextStyle> }

export function Checkbox({ checked, defaultChecked = false, onCheckedChange, disabled, style }: CheckboxProps) {
  const c = useRnTheme()
  const [inner, setInner] = useState(defaultChecked)
  const on = checked ?? inner
  return (
    <Pressable
      role="checkbox"
      aria-checked={on}
      disabled={disabled}
      onPress={() => (setInner(!on), onCheckedChange?.(!on))}
      style={[styles.box, { borderColor: on ? c.primary : c.input, backgroundColor: on ? c.primary : 'transparent' }, disabled && { opacity: 0.5 }, style]}
    >
      {on ? <Text style={{ color: c.primaryForeground, fontSize: 11, fontWeight: '800', lineHeight: 12 }}>✓</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({ box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1, alignItems: 'center', justifyContent: 'center' } })
