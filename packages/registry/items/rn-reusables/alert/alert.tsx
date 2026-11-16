/**
 * Alert — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

export type AlertProps = { variant?: 'default' | 'destructive'; title?: string; description?: string; icon?: string; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Alert({ variant = 'default', title = 'Atención', description, icon = 'ⓘ', children, style }: AlertProps) {
  const c = useRnTheme()
  const fg = variant === 'destructive' ? c.destructive : c.foreground
  return (
    <View role="alert" style={[styles.box, { borderColor: c.border, backgroundColor: c.card }, style]}>
      <Text style={{ color: fg, fontSize: 16, lineHeight: 20 }}>{icon}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: fg, fontSize: 14, fontWeight: '600' }}>{title}</Text>
        {description ? <Text style={{ fontSize: 14, color: variant === 'destructive' ? c.destructive : c.mutedForeground, opacity: variant === 'destructive' ? 0.9 : 1 }}>{description}</Text> : null}
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({ box: { flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: RADIUS.lg, paddingHorizontal: 16, paddingVertical: 12, width: '100%' } })
