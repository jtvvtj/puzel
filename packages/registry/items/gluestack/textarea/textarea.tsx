/**
 * Textarea — port de gluestack-ui (MIT) a StyleSheet: campo multilínea con foco y estado inválido.
 */
import { useState } from 'react'
import { TextInput, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type TextareaProps = { placeholder?: string; defaultValue?: string; numberOfLines?: number; isInvalid?: boolean; isDisabled?: boolean; onChangeText?: (t: string) => void; style?: StyleProp<TextStyle> }

export function Textarea({ placeholder = 'Escribe aquí…', defaultValue, numberOfLines = 4, isInvalid, isDisabled, onChangeText, style }: TextareaProps) {
  const c = useGsTheme()
  const [focus, setFocus] = useState(false)
  return (
    <TextInput
      multiline
      numberOfLines={numberOfLines}
      placeholder={placeholder}
      placeholderTextColor={c.mutedForeground}
      defaultValue={defaultValue}
      editable={!isDisabled}
      onChangeText={onChangeText}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={[
        {
          minHeight: numberOfLines * 22 + 16,
          borderWidth: 1,
          borderColor: isInvalid ? c.error : focus ? c.foreground : c.border,
          borderRadius: RADIUS.md,
          padding: 10,
          fontFamily: FONT,
          fontSize: 14,
          lineHeight: 22,
          color: c.foreground,
          backgroundColor: c.background,
          textAlignVertical: 'top',
          ...({ outlineStyle: 'none' } as object),
          opacity: isDisabled ? 0.5 : 1,
          alignSelf: 'stretch',
        },
        style,
      ]}
    />
  )
}
