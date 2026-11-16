/**
 * FormControl — port de gluestack-ui (MIT) a StyleSheet. Agrupa etiqueta (con asterisco si es
 * requerido), campo, texto de ayuda y mensaje de error.
 */
import type { ReactNode } from 'react'
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'
import { Input, InputField } from '@reg/gluestack/input/input'

export type FormControlProps = {
  label?: string
  helperText?: string
  errorText?: string
  placeholder?: string
  isRequired?: boolean
  isInvalid?: boolean
  isDisabled?: boolean
  type?: 'text' | 'password'
  /** campo personalizado; si no se pasa, se usa un Input */
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function FormControl({
  label = 'Correo electrónico',
  helperText = 'Te enviaremos la confirmación a este correo.',
  errorText = 'Ingresa un correo válido.',
  placeholder = 'tu@correo.com',
  isRequired = true,
  isInvalid = false,
  isDisabled = false,
  type = 'text',
  children,
  style,
}: FormControlProps) {
  const c = useGsTheme()
  return (
    <View style={[{ gap: 6, alignSelf: 'stretch' }, style]}>
      {label ? (
        <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: '600', color: c.foreground }}>
          {label}
          {isRequired ? <RNText style={{ color: c.error }}> *</RNText> : null}
        </RNText>
      ) : null}
      {children ?? (
        <Input isInvalid={isInvalid} isDisabled={isDisabled} size="lg">
          <InputField placeholder={placeholder} type={type} />
        </Input>
      )}
      {isInvalid && errorText ? (
        <RNText style={{ fontFamily: FONT, fontSize: 12, color: c.error }}>⚠ {errorText}</RNText>
      ) : helperText ? (
        <RNText style={{ fontFamily: FONT, fontSize: 12, color: c.mutedForeground }}>{helperText}</RNText>
      ) : null}
    </View>
  )
}
