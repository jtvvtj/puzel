/**
 * Input — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import { useState } from 'react'
import { StyleSheet, TextInput, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type InputProps = {
  placeholder?: string
  defaultValue?: string
  value?: string
  onChangeText?: (t: string) => void
  secureTextEntry?: boolean
  editable?: boolean
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad' | 'number-pad' | 'decimal-pad' | 'url'
  style?: StyleProp<TextStyle>
  [k: string]: unknown
}

export function Input({ editable = true, style, ...props }: InputProps) {
  const c = useRnTheme()
  const [focused, setFocused] = useState(false)
  return (
    <TextInput
      editable={editable}
      placeholderTextColor={c.mutedForeground}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.base,
        { color: c.foreground, borderColor: focused ? c.ring : c.input, backgroundColor: c.background },
        focused && { boxShadow: `0 0 0 3px ${c.ring}55` },
        !editable && { opacity: 0.5 },
        style,
      ]}
      {...props}
    />
  )
}

const styles = StyleSheet.create({
  base: { height: 40, width: '100%', minWidth: 0, borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, fontSize: 15, ...({ outlineStyle: 'none' } as object) },
})
