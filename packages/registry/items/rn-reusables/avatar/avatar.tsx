/**
 * Avatar — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin @rn-primitives/avatar).
 * Muestra la imagen si carga; si no, el fallback (iniciales).
 */
import { useState, type ReactNode } from 'react'
import { Image, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type AvatarProps = { src?: string; alt?: string; fallback?: string; size?: number; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Avatar({ src, alt = '', fallback = 'RN', size = 40, children, style }: AvatarProps) {
  const c = useRnTheme()
  const [failed, setFailed] = useState(false)
  return (
    <View style={[styles.root, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.muted }, style]}>
      {src && !failed ? (
        <Image accessibilityLabel={alt} source={{ uri: src }} onError={() => setFailed(true)} style={{ width: size, height: size }} />
      ) : (
        children ?? <Text style={{ fontSize: size * 0.36, fontWeight: '500', color: c.foreground }}>{fallback}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({ root: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } })
