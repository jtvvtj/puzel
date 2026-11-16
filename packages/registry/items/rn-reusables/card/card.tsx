/**
 * Card — port de React Native Reusables (MIT, Founded Labs) a StyleSheet.
 */
import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

type P = { children?: ReactNode; style?: StyleProp<TextStyle> }

export function Card({ children, style }: P) {
  const c = useRnTheme()
  return (
    <TextStyleContext.Provider value={{ color: c.cardForeground }}>
      <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>{children}</View>
    </TextStyleContext.Provider>
  )
}
export function CardHeader({ children, style }: P) {
  return <View style={[styles.header, style]}>{children}</View>
}
export function CardTitle({ children, style }: P) {
  return <Text style={[{ fontSize: 16, fontWeight: '600', lineHeight: 20 }, style]}>{children}</Text>
}
export function CardDescription({ children, style }: P) {
  const c = useRnTheme()
  return <Text style={[{ fontSize: 14, color: c.mutedForeground }, style]}>{children}</Text>
}
export function CardContent({ children, style }: P) {
  return <View style={[{ paddingHorizontal: 24 }, style]}>{children}</View>
}
export function CardFooter({ children, style }: P) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, gap: 8 }, style]}>{children}</View>
}

const styles = StyleSheet.create({
  card: { flexDirection: 'column', gap: 24, borderWidth: 1, borderRadius: RADIUS.xl, paddingVertical: 24, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  header: { flexDirection: 'column', gap: 6, paddingHorizontal: 24 },
})
