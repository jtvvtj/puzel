/**
 * Spinner — port de gluestack-ui (MIT): indicador de carga (ActivityIndicator) con etiqueta opcional.
 */
import { ActivityIndicator, Text as RNText, View } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

export function Spinner({ size = 'small', color, label }: { size?: 'small' | 'large'; color?: string; label?: string }) {
  const c = useGsTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <ActivityIndicator size={size} color={color ?? c.foreground} />
      {label ? <RNText style={{ fontFamily: FONT, fontSize: 14, color: c.mutedForeground }}>{label}</RNText> : null}
    </View>
  )
}
