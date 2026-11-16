/**
 * Image — port de gluestack-ui (MIT) a StyleSheet. Imagen con tamaños predefinidos, esquinas
 * redondeadas, relación de aspecto y respaldo si la URL falla.
 */
import { useState } from 'react'
import { Image as RNImage, Text as RNText, View, type ImageStyle, type StyleProp } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

const SIZES = { '2xs': 24, xs: 40, sm: 64, md: 96, lg: 128, xl: 160, '2xl': 240, full: '100%' } as const

export type ImageProps = {
  src?: string
  alt?: string
  size?: keyof typeof SIZES
  rounded?: keyof typeof RADIUS | 'none'
  /** ancho / alto, ej. 1.5 para 3:2 */
  aspectRatio?: number
  style?: StyleProp<ImageStyle>
}

export function Image({
  src = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=640&q=70',
  alt = 'Plato de comida',
  size = 'xl',
  rounded = 'xl',
  aspectRatio = 1,
  style,
}: ImageProps) {
  const c = useGsTheme()
  const [failed, setFailed] = useState(false)
  const w = SIZES[size]
  const r = rounded === 'none' ? 0 : RADIUS[rounded]
  const box = { width: w, aspectRatio, borderRadius: r, overflow: 'hidden' as const, backgroundColor: c.muted }
  if (failed) {
    return (
      <View style={[box, { alignItems: 'center', justifyContent: 'center' }, style]}>
        <RNText style={{ fontFamily: FONT, fontSize: 12, color: c.mutedForeground }}>Sin imagen</RNText>
      </View>
    )
  }
  return <RNImage source={{ uri: src }} accessibilityLabel={alt} onError={() => setFailed(true)} resizeMode="cover" style={[box, style]} />
}
