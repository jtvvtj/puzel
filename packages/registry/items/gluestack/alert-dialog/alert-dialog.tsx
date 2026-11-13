/**
 * AlertDialog — port de gluestack-ui (MIT) a StyleSheet. Diálogo de confirmación con ícono,
 * título, descripción y acciones (cancelar / confirmar, opcionalmente destructiva).
 */
import { Pressable, Text as RNText, View } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type AlertDialogProps = {
  isOpen?: boolean
  onClose?: () => void
  onConfirm?: () => void
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  destructive?: boolean
}

export function AlertDialog({
  isOpen = true,
  onClose,
  onConfirm,
  title = '¿Eliminar esta publicación?',
  description = 'La publicación se borrará de forma permanente y no podrás recuperarla.',
  confirmText = 'Eliminar',
  cancelText = 'Cancelar',
  destructive = true,
}: AlertDialogProps) {
  const c = useGsTheme()
  if (!isOpen) return null
  const accent = destructive ? c.error : c.primary
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 50 }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.backdrop }} />
      <View
        role="alertdialog"
        style={{ width: 320, maxWidth: '100%', backgroundColor: c.popover, borderRadius: RADIUS['2xl'], padding: 22, gap: 12, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 30, shadowOffset: { width: 0, height: 12 } }}
      >
        <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: destructive ? c.errorBg : c.muted }}>
          <RNText style={{ fontFamily: FONT, fontSize: 22, color: accent }}>{destructive ? '🗑' : 'ℹ'}</RNText>
        </View>
        <RNText role="heading" style={{ fontFamily: FONT, fontSize: 18, fontWeight: '700', color: c.foreground, textAlign: 'center' }}>{title}</RNText>
        <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 21, color: c.mutedForeground, textAlign: 'center' }}>{description}</RNText>
        <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 6 }}>
          <Pressable onPress={onConfirm ?? onClose} style={{ height: 42, borderRadius: RADIUS.lg, backgroundColor: destructive ? c.error : c.primary, alignItems: 'center', justifyContent: 'center' }}>
            <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: '600', color: destructive ? '#fff' : c.primaryForeground }}>{confirmText}</RNText>
          </Pressable>
          <Pressable onPress={onClose} style={{ height: 42, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
            <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: '600', color: c.foreground }}>{cancelText}</RNText>
          </Pressable>
        </View>
      </View>
    </View>
  )
}
