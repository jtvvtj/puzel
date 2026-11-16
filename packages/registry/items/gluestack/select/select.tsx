/**
 * Select — port de gluestack-ui (MIT) a StyleSheet. Disparador con valor seleccionado y lista
 * desplegable de opciones (en el original se abre como Actionsheet; aquí como menú anclado).
 */
import { useState } from 'react'
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

/** Rol ARIA solo-web: react-native-web lo emite tal cual, pero los tipos de RN no lo incluyen. */
const webRole = (r?: string) => r as never

export type SelectOption = { label: string; value: string; isDisabled?: boolean }

export type SelectProps = {
  options?: SelectOption[]
  placeholder?: string
  defaultValue?: string
  defaultOpen?: boolean
  variant?: 'outline' | 'underlined' | 'rounded'
  isDisabled?: boolean
  isInvalid?: boolean
  onValueChange?: (v: string) => void
  style?: StyleProp<TextStyle>
}

const DEFAULT: SelectOption[] = [
  { label: 'Colombia', value: 'co' },
  { label: 'México', value: 'mx' },
  { label: 'Argentina', value: 'ar' },
  { label: 'Chile', value: 'cl' },
  { label: 'España', value: 'es' },
]

export function Select({ options = DEFAULT, placeholder = 'Selecciona un país', defaultValue, defaultOpen = false, variant = 'outline', isDisabled, isInvalid, onValueChange, style }: SelectProps) {
  const c = useGsTheme()
  const [open, setOpen] = useState(defaultOpen)
  const [value, setValue] = useState(defaultValue)
  const sel = options.find((o) => o.value === value)
  const border = isInvalid ? c.error : open ? c.foreground : c.border
  return (
    <View style={[{ alignSelf: 'stretch', position: 'relative', zIndex: open ? 20 : 1 }, style]}>
      <Pressable
        role="combobox"
        aria-expanded={open}
        disabled={isDisabled}
        onPress={() => setOpen((o) => !o)}
        style={[
          { flexDirection: 'row', alignItems: 'center', height: 42, paddingHorizontal: 12, gap: 8, opacity: isDisabled ? 0.5 : 1, backgroundColor: c.background },
          variant === 'underlined' ? { borderBottomWidth: 1, borderBottomColor: border, paddingHorizontal: 0 } : { borderWidth: 1, borderColor: border, borderRadius: variant === 'rounded' ? RADIUS.full : RADIUS.md },
        ]}
      >
        <RNText style={{ flex: 1, fontFamily: FONT, fontSize: 14, color: sel ? c.foreground : c.mutedForeground }}>{sel?.label ?? placeholder}</RNText>
        <RNText style={{ fontFamily: FONT, color: c.mutedForeground, transform: [{ rotate: open ? '180deg' : '0deg' }] }}>⌄</RNText>
      </Pressable>
      {open && (
        <View
          role={webRole('listbox')}
          style={{ position: 'absolute', top: 46, left: 0, right: 0, backgroundColor: c.popover, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, padding: 4, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }}
        >
          {options.map((o) => {
            const active = o.value === value
            return (
              <Pressable
                key={o.value}
                role="option"
                aria-selected={active}
                disabled={o.isDisabled}
                onPress={() => {
                  setValue(o.value)
                  setOpen(false)
                  onValueChange?.(o.value)
                }}
                style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 9, borderRadius: RADIUS.md, backgroundColor: active ? c.accent : 'transparent', opacity: o.isDisabled ? 0.4 : 1 }}
              >
                <RNText style={{ flex: 1, fontFamily: FONT, fontSize: 14, color: c.foreground, fontWeight: active ? '600' : '400' }}>{o.label}</RNText>
                {active ? <RNText style={{ fontFamily: FONT, color: c.foreground }}>✓</RNText> : null}
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}
