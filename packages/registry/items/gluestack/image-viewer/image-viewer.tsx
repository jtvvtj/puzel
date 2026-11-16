/**
 * ImageViewer — port de gluestack-ui (MIT) a StyleSheet. El original usa
 * react-native-gesture-handler para pellizcar/arrastrar; aquí no hay gestos: galería de
 * miniaturas que abre un visor a pantalla completa (dentro del contenedor) con anterior /
 * siguiente, contador, acercar / alejar con botones y cierre. Funciona en web y en nativo.
 */
import { useState } from 'react'
import { Image as RNImage, Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type ViewerImage = { uri: string; alt?: string }

export type ImageViewerProps = {
  images?: ViewerImage[]
  /** índice abierto al inicio (-1 = cerrado) */
  defaultIndex?: number
  columns?: number
  thumbSize?: number
  maxZoom?: number
  onIndexChange?: (i: number) => void
  style?: StyleProp<TextStyle>
}

const DEFAULT: ViewerImage[] = [
  { uri: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&q=70', alt: 'Lago entre montañas' },
  { uri: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=900&q=70', alt: 'Cabaña junto al lago' },
  { uri: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=900&q=70', alt: 'Bosque con luz' },
  { uri: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900&q=70', alt: 'Camino en el valle' },
]

export function ImageViewer({ images = DEFAULT, defaultIndex = -1, columns = 2, thumbSize = 150, maxZoom = 3, onIndexChange, style }: ImageViewerProps) {
  const c = useGsTheme()
  const [index, setIndex] = useState(defaultIndex)
  const [zoom, setZoom] = useState(1)
  const open = index >= 0 && index < images.length
  const go = (i: number) => {
    const n = (i + images.length) % images.length
    setIndex(n)
    setZoom(1)
    onIndexChange?.(n)
  }
  const ctrl = (label: string, aria: string, onPress: () => void, disabled = false) => (
    <Pressable
      aria-label={aria}
      disabled={disabled}
      onPress={onPress}
      style={{ minWidth: 36, height: 36, paddingHorizontal: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}
    >
      <RNText style={{ fontFamily: FONT, color: '#fff', fontSize: 16, fontWeight: '600' }}>{label}</RNText>
    </Pressable>
  )
  return (
    <View style={[{ position: 'relative', alignSelf: 'flex-start' }, style]}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: columns * thumbSize + (columns - 1) * 8 }}>
        {images.map((img, i) => (
          <Pressable key={img.uri + i} aria-label={`Ver ${img.alt ?? `imagen ${i + 1}`}`} onPress={() => go(i)}>
            <RNImage
              source={{ uri: img.uri }}
              accessibilityLabel={img.alt}
              resizeMode="cover"
              style={{ width: thumbSize, height: thumbSize, borderRadius: RADIUS.lg, backgroundColor: c.muted }}
            />
          </Pressable>
        ))}
      </View>
      {open ? (
        <View role="dialog" aria-modal style={{ position: 'absolute', top: -8, left: -8, right: -8, bottom: -8, backgroundColor: 'rgba(0,0,0,0.92)', borderRadius: RADIUS.xl, zIndex: 50, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, zIndex: 2 }}>
            <RNText style={{ fontFamily: FONT, color: '#fff', fontSize: 13 }}>
              {index + 1} / {images.length}
            </RNText>
            {ctrl('✕', 'Cerrar', () => setIndex(-1))}
          </View>
          <View style={{ flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <RNImage
              source={{ uri: images[index]!.uri }}
              accessibilityLabel={images[index]!.alt}
              resizeMode="contain"
              style={{ width: '100%', height: '100%', transform: [{ scale: zoom }] }}
            />
          </View>
          {images[index]!.alt ? (
            <RNText style={{ fontFamily: FONT, color: '#e5e5e5', fontSize: 13, textAlign: 'center', paddingHorizontal: 12, paddingTop: 6 }}>{images[index]!.alt}</RNText>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10 }}>
            {ctrl('‹', 'Anterior', () => go(index - 1), images.length < 2)}
            {ctrl('−', 'Alejar', () => setZoom(Math.max(1, zoom - 0.5)), zoom <= 1)}
            {ctrl(`${Math.round(zoom * 100)}%`, 'Restablecer zoom', () => setZoom(1))}
            {ctrl('+', 'Acercar', () => setZoom(Math.min(maxZoom, zoom + 0.5)), zoom >= maxZoom)}
            {ctrl('›', 'Siguiente', () => go(index + 1), images.length < 2)}
          </View>
        </View>
      ) : null}
    </View>
  )
}
