/**
 * Toast — port de gluestack-ui (MIT) a StyleSheet. Notificación con acción semántica
 * (success/error/warning/info/muted), variantes solid / outline, título, descripción y cierre.
 */
import { Pressable, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native-web'
import { FONT, RADIUS, actionColors, useGsTheme, type GsAction } from '@reg/gluestack/box/tokens'

export type ToastProps = {
  action?: Exclude<GsAction, 'primary' | 'secondary'>
  variant?: 'solid' | 'outline'
  title?: string
  description?: string
  onClose?: () => void
  style?: StyleProp<TextStyle>
}

const ICON = { success: '✓', error: '✕', warning: '!', info: 'i', muted: '•' }

export function Toast({ action = 'success', variant = 'outline', title = 'Pedido confirmado', description = 'Tu pedido #4821 llegará mañana entre 9:00 y 12:00.', onClose, style }: ToastProps) {
  const c = useGsTheme()
  const a = actionColors(action, c)
  const solid = variant === 'solid'
  const fg = solid ? '#ffffff' : c.foreground
  return (
    <View
      role="status"
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          alignSelf: 'stretch',
          padding: 14,
          borderRadius: RADIUS.xl,
          backgroundColor: solid ? a.fg : c.popover,
          borderWidth: 1,
          borderColor: solid ? a.fg : c.border,
          shadowColor: '#000',
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        style,
      ]}
    >
      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? 'rgba(255,255,255,0.22)' : a.bg }}>
        <RNText style={{ fontFamily: FONT, fontSize: 13, fontWeight: '800', color: solid ? '#fff' : a.fg }}>{ICON[action]}</RNText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: '700', color: fg }}>{title}</RNText>
        {description ? <RNText style={{ fontFamily: FONT, fontSize: 13, lineHeight: 19, color: solid ? 'rgba(255,255,255,0.88)' : c.mutedForeground }}>{description}</RNText> : null}
      </View>
      {onClose ? (
        <Pressable aria-label="Cerrar" onPress={onClose} style={{ padding: 2 }}>
          <RNText style={{ fontFamily: FONT, color: solid ? '#fff' : c.mutedForeground }}>✕</RNText>
        </Pressable>
      ) : null}
    </View>
  )
}
