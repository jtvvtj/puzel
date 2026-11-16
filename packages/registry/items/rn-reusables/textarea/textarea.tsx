/**
 * Textarea — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import { useState } from 'react'
import { StyleSheet, TextInput, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type TextareaProps = { placeholder?: string; numberOfLines?: number; defaultValue?: string; style?: StyleProp<TextStyle>; [k: string]: unknown }

export function Textarea({ numberOfLines = 4, style, ...props }: TextareaProps) {
  const c = useRnTheme()
  const [focused, setFocused] = useState(false)
  return (
    <TextInput
      multiline
      numberOfLines={numberOfLines}
      placeholderTextColor={c.mutedForeground}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.base, { color: c.foreground, borderColor: focused ? c.ring : c.input, minHeight: numberOfLines * 22 + 16 }, style]}
      {...props}
    />
  )
}

const styles = StyleSheet.create({
  base: { width: '100%', borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, textAlignVertical: 'top', ...({ outlineStyle: 'none' } as object) },
})
