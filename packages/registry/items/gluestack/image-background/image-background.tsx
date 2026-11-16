/**
 * ImageBackground — port de gluestack-ui (MIT) a StyleSheet. Imagen de fondo que cubre el
 * contenedor, con capa oscura opcional para dar contraste al contenido que va encima.
 * Si la imagen no carga, queda un color de respaldo.
 */
import { useState, type ReactNode } from 'react'
import { Image as RNImage, View, type StyleProp, type TextStyle } from 'react-native-web'
import { RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type ImageBackgroundProps = {
  src?: string
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center'
  /** opacidad de la capa oscura (0–1) */
  overlay?: number
  height?: number
  rounded?: 'none' | 'md' | 'lg' | 'xl' | '2xl'
  align?: 'flex-start' | 'center' | 'flex-end'
  justify?: 'flex-start' | 'center' | 'flex-end'
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function ImageBackground({
  src = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=900&q=70',
  resizeMode = 'cover',
  overlay = 0.35,
  height = 240,
  rounded = 'xl',
  align = 'flex-start',
  justify = 'flex-end',
  children,
  style,
}: ImageBackgroundProps) {
  const c = useGsTheme()
  const [failed, setFailed] = useState(false)
  return (
    <View
      style={[
        { position: 'relative', height, overflow: 'hidden', borderRadius: rounded === 'none' ? 0 : RADIUS[rounded], backgroundColor: c.muted, alignItems: align, justifyContent: justify, padding: 20 },
        style,
      ]}
    >
      {failed ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#1e293b' }} />
      ) : (
        <RNImage
          source={{ uri: src }}
          resizeMode={resizeMode}
          onError={() => setFailed(true)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
        />
      )}
      {overlay > 0 ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: `rgba(0,0,0,${Math.min(1, Math.max(0, overlay))})` }} /> : null}
      <View style={{ position: 'relative', alignItems: align, gap: 6 }}>{children}</View>
    </View>
  )
}
