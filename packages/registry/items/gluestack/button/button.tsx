/**
 * Button — port de gluestack-ui (MIT) a StyleSheet (el original usa @gluestack-ui/core + NativeWind).
 * API compuesta como el original: Button, ButtonText, ButtonIcon, ButtonSpinner, ButtonGroup.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme, type GsColors } from '@reg/gluestack/box/tokens'

export type ButtonVariant = 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
export type ButtonSize = 'sm' | 'default' | 'lg' | 'icon'

const SIZES: Record<ButtonSize, { minHeight: number; paddingHorizontal: number; fontSize: number; width?: number }> = {
  sm: { minHeight: 32, paddingHorizontal: 12, fontSize: 12 },
  default: { minHeight: 36, paddingHorizontal: 16, fontSize: 14 },
  lg: { minHeight: 40, paddingHorizontal: 24, fontSize: 14 },
  icon: { minHeight: 36, paddingHorizontal: 0, fontSize: 14, width: 36 },
}

function palette(v: ButtonVariant, c: GsColors, active: boolean) {
  switch (v) {
    case 'destructive':
      return { bg: c.destructive, fg: '#ffffff', border: 'transparent', opacity: active ? 0.9 : 1 }
    case 'outline':
      return { bg: active ? c.accent : c.background, fg: active ? c.accentForeground : c.foreground, border: c.border, opacity: 1 }
    case 'secondary':
      return { bg: c.secondary, fg: c.secondaryForeground, border: 'transparent', opacity: active ? 0.8 : 1 }
    case 'ghost':
      return { bg: active ? c.accent : 'transparent', fg: c.foreground, border: 'transparent', opacity: 1 }
    case 'link':
      return { bg: 'transparent', fg: c.primary, border: 'transparent', opacity: 1 }
    default:
      return { bg: c.primary, fg: c.primaryForeground, border: 'transparent', opacity: active ? 0.9 : 1 }
  }
}

type Ctx = { fg: string; fontSize: number; underline: boolean }
const ButtonCtx = createContext<Ctx>({ fg: '#000', fontSize: 14, underline: false })

export type ButtonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  isDisabled?: boolean
  onPress?: () => void
  /** texto directo (atajo de <ButtonText>) o hijos compuestos */
  children?: ReactNode
  /** color de fondo personalizado (solo variante default) */
  color?: string
  fullWidth?: boolean
  style?: StyleProp<TextStyle>
}

export function Button({ variant = 'default', size = 'default', isDisabled, onPress, children, color, fullWidth, style }: ButtonProps) {
  const c = useGsTheme()
  const [hover, setHover] = useState(false)
  const [press, setPress] = useState(false)
  const p = palette(variant, c, hover || press)
  const s = SIZES[size]
  const bg = color && variant === 'default' ? color : p.bg
  return (
    <ButtonCtx.Provider value={{ fg: p.fg, fontSize: s.fontSize, underline: variant === 'link' && (hover || press) }}>
      <Pressable
        role="button"
        disabled={isDisabled}
        onPress={onPress}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        onPressIn={() => setPress(true)}
        onPressOut={() => setPress(false)}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: RADIUS.md,
            borderWidth: variant === 'outline' ? 1 : 0,
            borderColor: p.border,
            backgroundColor: bg,
            opacity: isDisabled ? 0.5 : p.opacity,
            minHeight: s.minHeight,
            paddingHorizontal: s.paddingHorizontal,
            transform: [{ scale: press ? 0.98 : 1 }],
          },
          s.width ? { width: s.width } : null,
          fullWidth ? { alignSelf: 'stretch' } : { alignSelf: 'flex-start' },
          variant === 'outline' && { shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
          style,
        ]}
      >
        {typeof children === 'string' ? <ButtonText>{children}</ButtonText> : children}
      </Pressable>
    </ButtonCtx.Provider>
  )
}

export function ButtonText({ children, style }: { children?: ReactNode; style?: StyleProp<TextStyle> }) {
  const { fg, fontSize, underline } = useContext(ButtonCtx)
  return <RNText style={[{ fontFamily: FONT, color: fg, fontSize, fontWeight: '500', textDecorationLine: underline ? 'underline' : 'none' }, style]}>{children}</RNText>
}

/** Ícono como glifo de texto (sin dependencias nativas de íconos). */
export function ButtonIcon({ as, style }: { as: string; style?: StyleProp<TextStyle> }) {
  const { fg, fontSize } = useContext(ButtonCtx)
  return <RNText style={[{ color: fg, fontSize: fontSize + 2, lineHeight: fontSize + 4 }, style]}>{as}</RNText>
}

export function ButtonSpinner() {
  const { fg } = useContext(ButtonCtx)
  return <ActivityIndicator size="small" color={fg} />
}

export function ButtonGroup({ children, flexDirection = 'row', isAttached, style }: { children?: ReactNode; flexDirection?: 'row' | 'column'; isAttached?: boolean; style?: StyleProp<TextStyle> }) {
  return <View style={[{ flexDirection, gap: isAttached ? 0 : 8, flexWrap: 'wrap', alignItems: 'center' }, style]}>{children}</View>
}
