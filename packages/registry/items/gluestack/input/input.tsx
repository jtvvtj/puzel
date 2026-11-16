/**
 * Input — port de gluestack-ui (MIT) a StyleSheet. API compuesta del original:
 * Input (contenedor con variantes outline / underlined / rounded), InputField, InputSlot, InputIcon.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, TextInput, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

type Size = 'sm' | 'md' | 'lg' | 'xl'
const H: Record<Size, number> = { sm: 32, md: 36, lg: 40, xl: 48 }
const FS: Record<Size, number> = { sm: 13, md: 14, lg: 15, xl: 16 }
const Ctx = createContext<{ size: Size; setFocus: (b: boolean) => void; disabled: boolean; invalid: boolean }>({ size: 'md', setFocus: () => {}, disabled: false, invalid: false })

export type InputProps = {
  variant?: 'outline' | 'underlined' | 'rounded'
  size?: Size
  isDisabled?: boolean
  isInvalid?: boolean
  /** atajo: placeholder si no hay hijos */
  placeholder?: string
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Input({ variant = 'outline', size = 'md', isDisabled = false, isInvalid = false, placeholder, children, style }: InputProps) {
  const c = useGsTheme()
  const [focus, setFocus] = useState(false)
  const border = isInvalid ? c.error : focus ? c.foreground : c.border
  return (
    <Ctx.Provider value={{ size, setFocus, disabled: isDisabled, invalid: isInvalid }}>
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center', height: H[size], paddingHorizontal: 10, gap: 8, opacity: isDisabled ? 0.5 : 1, alignSelf: 'stretch' },
          variant === 'underlined'
            ? { borderBottomWidth: 1, borderBottomColor: border, paddingHorizontal: 0 }
            : { borderWidth: 1, borderColor: border, borderRadius: variant === 'rounded' ? RADIUS.full : RADIUS.md, backgroundColor: c.background },
          focus && variant !== 'underlined' && { boxShadow: `0 0 0 3px ${isInvalid ? 'rgba(220,38,38,0.2)' : 'rgba(115,115,115,0.25)'}` },
          style,
        ]}
      >
        {children ?? <InputField placeholder={placeholder} />}
      </View>
    </Ctx.Provider>
  )
}

export function InputField({ placeholder, type = 'text', value, defaultValue, onChangeText }: { placeholder?: string; type?: 'text' | 'password'; value?: string; defaultValue?: string; onChangeText?: (t: string) => void }) {
  const c = useGsTheme()
  const { size, setFocus, disabled } = useContext(Ctx)
  return (
    <TextInput
      placeholder={placeholder}
      placeholderTextColor={c.mutedForeground}
      secureTextEntry={type === 'password'}
      editable={!disabled}
      value={value}
      defaultValue={defaultValue}
      onChangeText={onChangeText}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={{ flex: 1, minWidth: 0, height: '100%', fontFamily: FONT, fontSize: FS[size], color: c.foreground, ...({ outlineStyle: 'none' } as object) }}
    />
  )
}

export function InputSlot({ children, onPress }: { children?: ReactNode; onPress?: () => void }) {
  return onPress ? <Pressable onPress={onPress} style={{ padding: 2 }}>{children}</Pressable> : <View>{children}</View>
}

export function InputIcon({ as, color }: { as: string; color?: string }) {
  const c = useGsTheme()
  return <RNText style={{ color: color ?? c.mutedForeground, fontSize: 15 }}>{as}</RNText>
}
