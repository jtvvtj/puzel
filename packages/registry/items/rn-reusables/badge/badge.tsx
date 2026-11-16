/**
 * Badge — port de React Native Reusables (MIT, Founded Labs) a StyleSheet (sin NativeWind ni @rn-primitives/slot).
 */
import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text, TextStyleContext } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export type BadgeProps = { variant?: 'default' | 'secondary' | 'destructive' | 'outline'; children?: ReactNode; style?: StyleProp<TextStyle> }

export function Badge({ variant = 'default', children, style }: BadgeProps) {
  const c = useRnTheme()
  const map = {
    default: { bg: c.primary, fg: c.primaryForeground },
    secondary: { bg: c.secondary, fg: c.secondaryForeground },
    destructive: { bg: c.destructive, fg: '#ffffff' },
    outline: { bg: 'transparent', fg: c.foreground },
  }[variant]
  return (
    <TextStyleContext.Provider value={{ fontSize: 12, fontWeight: '500', color: map.fg }}>
      <View style={[styles.base, { backgroundColor: map.bg, borderColor: variant === 'outline' ? c.border : 'transparent' }, style]}>
        {typeof children === 'string' ? <Text>{children}</Text> : children}
      </View>
    </TextStyleContext.Provider>
  )
}

const styles = StyleSheet.create({
  base: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
})
