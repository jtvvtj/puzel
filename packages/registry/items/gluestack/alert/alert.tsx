/**
 * Alert — port de gluestack-ui (MIT) a StyleSheet. Variantes `action` y `variant`
 * solid / outline / accent (barra lateral). API: Alert, AlertIcon, AlertText.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { actionColors, FONT, RADIUS, useGsTheme, type GsAction } from '@reg/gluestack/box/tokens'

const ICONS: Record<string, string> = { error: '⚠', warning: '!', success: '✓', info: 'i', muted: '•' }
const Ctx = createContext<{ fg: string }>({ fg: '#000' })

export type AlertProps = {
  action?: 'error' | 'warning' | 'success' | 'info' | 'muted'
  variant?: 'solid' | 'outline' | 'accent'
  /** atajos para uso directo (sin hijos) */
  title?: string
  description?: string
  children?: ReactNode
  style?: StyleProp<TextStyle>
}

export function Alert({ action = 'info', variant = 'solid', title, description, children, style }: AlertProps) {
  const c = useGsTheme()
  const a = actionColors(action as GsAction, c)
  return (
    <Ctx.Provider value={{ fg: a.fg }}>
      <View
        role="alert"
        style={[
          { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: RADIUS.lg, backgroundColor: a.bg, alignSelf: 'stretch' },
          variant === 'outline' && { borderWidth: 1, borderColor: a.border, backgroundColor: 'transparent' },
          variant === 'accent' && { borderLeftWidth: 4, borderLeftColor: a.fg, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },
          style,
        ]}
      >
        {children ?? (
          <>
            <AlertIcon as={ICONS[action]!} />
            <View style={{ flex: 1, gap: 2 }}>
              {title ? <AlertText bold>{title}</AlertText> : null}
              {description ? <AlertText muted>{description}</AlertText> : null}
            </View>
          </>
        )}
      </View>
    </Ctx.Provider>
  )
}

export function AlertIcon({ as }: { as: string }) {
  const { fg } = useContext(Ctx)
  return (
    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: fg, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
      <RNText style={{ color: fg, fontSize: 11, fontWeight: '800', lineHeight: 13 }}>{as}</RNText>
    </View>
  )
}

export function AlertText({ children, bold, muted }: { children?: ReactNode; bold?: boolean; muted?: boolean }) {
  const c = useGsTheme()
  const { fg } = useContext(Ctx)
  return <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 20, color: muted ? c.foreground : fg, opacity: muted ? 0.8 : 1, fontWeight: bold ? '600' : '400' }}>{children}</RNText>
}
