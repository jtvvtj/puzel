/**
 * Badge — port de gluestack-ui (MIT) a StyleSheet. Variantes `action` (error, warning, success,
 * info, muted), `variant` solid/outline y tamaños sm/md/lg. API: Badge, BadgeText, BadgeIcon.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { actionColors, FONT, RADIUS, useGsTheme, type GsAction } from '@reg/gluestack/box/tokens'

const SZ = { sm: { fs: 10, px: 6, py: 1 }, md: { fs: 12, px: 8, py: 2 }, lg: { fs: 14, px: 10, py: 3 } }
const Ctx = createContext<{ fg: string; fs: number }>({ fg: '#000', fs: 12 })

export type BadgeProps = {
  children?: ReactNode
  action?: Exclude<GsAction, 'primary' | 'secondary'>
  variant?: 'solid' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  style?: StyleProp<TextStyle>
}

export function Badge({ children, action = 'muted', variant = 'solid', size = 'md', style }: BadgeProps) {
  const c = useGsTheme()
  const a = actionColors(action, c)
  const s = SZ[size]
  return (
    <Ctx.Provider value={{ fg: a.fg, fs: s.fs }}>
      <View
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: s.px, paddingVertical: s.py, borderRadius: RADIUS.sm, backgroundColor: a.bg },
          variant === 'outline' && { borderWidth: 1, borderColor: a.border },
          style,
        ]}
      >
        {typeof children === 'string' ? <BadgeText>{children}</BadgeText> : children}
      </View>
    </Ctx.Provider>
  )
}

export function BadgeText({ children }: { children?: ReactNode }) {
  const { fg, fs } = useContext(Ctx)
  return <RNText style={{ fontFamily: FONT, color: fg, fontSize: fs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 }}>{children}</RNText>
}

export function BadgeIcon({ as }: { as: string }) {
  const { fg, fs } = useContext(Ctx)
  return <RNText style={{ color: fg, fontSize: fs }}>{as}</RNText>
}
