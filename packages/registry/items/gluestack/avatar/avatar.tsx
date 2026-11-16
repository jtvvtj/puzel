/**
 * Avatar — port de gluestack-ui (MIT) a StyleSheet. Avatar, AvatarImage, AvatarFallbackText
 * (iniciales automáticas), AvatarBadge (indicador en línea) y AvatarGroup (superpuestos).
 */
import { Children, createContext, useContext, useState, type ReactNode } from 'react'
import { Image, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

const SIZES = { xs: 24, sm: 32, md: 48, lg: 64, xl: 96, '2xl': 128 } as const
export type AvatarSize = keyof typeof SIZES
const Ctx = createContext<{ px: number; imgFailed: boolean; setImgFailed: (b: boolean) => void; hasImg: boolean; setHasImg: (b: boolean) => void }>({
  px: 48,
  imgFailed: false,
  setImgFailed: () => {},
  hasImg: false,
  setHasImg: () => {},
})

export type AvatarProps = { children?: ReactNode; size?: AvatarSize; color?: string; /** atajo: nombre para las iniciales si no hay hijos */ name?: string; online?: boolean; style?: StyleProp<TextStyle> }

export function Avatar({ children, size = 'md', color = '#4f46e5', name, online, style }: AvatarProps) {
  const px = SIZES[size]
  const [imgFailed, setImgFailed] = useState(false)
  const [hasImg, setHasImg] = useState(false)
  return (
    <Ctx.Provider value={{ px, imgFailed, setImgFailed, hasImg, setHasImg }}>
      <View style={[{ width: px, height: px, borderRadius: px / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }, style]}>
        {children ?? (name ? <AvatarFallbackText>{name}</AvatarFallbackText> : null)}
        {online && <AvatarBadge />}
      </View>
    </Ctx.Provider>
  )
}

export function AvatarImage({ source }: { source: { uri: string } }) {
  const { px, imgFailed, setImgFailed } = useContext(Ctx)
  if (imgFailed || !source?.uri) return null
  return <Image source={source} onError={() => setImgFailed(true)} style={{ position: 'absolute', inset: 0, width: px, height: px, borderRadius: px / 2 }} />
}

export function AvatarFallbackText({ children }: { children?: string }) {
  const { px } = useContext(Ctx)
  const initials = (children ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
  return <RNText style={{ fontFamily: FONT, color: '#ffffff', fontWeight: '600', fontSize: Math.max(10, px * 0.38) }}>{initials}</RNText>
}

export function AvatarBadge({ color = '#22c55e' }: { color?: string }) {
  const c = useGsTheme()
  const { px } = useContext(Ctx)
  const d = Math.max(8, Math.round(px * 0.28))
  return <View style={{ position: 'absolute', right: 0, bottom: 0, width: d, height: d, borderRadius: d, backgroundColor: color, borderWidth: 2, borderColor: c.background }} />
}

export function AvatarGroup({ children, max }: { children?: ReactNode; max?: number }) {
  const c = useGsTheme()
  const arr = Children.toArray(children)
  const shown = max ? arr.slice(0, max) : arr
  const rest = arr.length - shown.length
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((ch, i) => (
        <View key={i} style={{ marginLeft: i === 0 ? 0 : -12, borderWidth: 2, borderColor: c.background, borderRadius: 999 }}>
          {ch}
        </View>
      ))}
      {rest > 0 && (
        <View style={{ marginLeft: -12, borderWidth: 2, borderColor: c.background, borderRadius: 999, width: 52, height: 52, backgroundColor: c.muted, alignItems: 'center', justifyContent: 'center' }}>
          <RNText style={{ fontFamily: FONT, color: c.mutedForeground, fontWeight: '600' }}>+{rest}</RNText>
        </View>
      )}
    </View>
  )
}
