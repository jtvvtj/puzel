/**
 * Tooltip — port de gluestack-ui (MIT) a StyleSheet. Globo de ayuda que aparece al pasar el
 * cursor o mantener presionado, con ubicación top / bottom.
 */
import { useState, type ReactNode } from 'react'
import { Pressable, Text as RNText, View } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

export type TooltipProps = { content?: string; placement?: 'top' | 'bottom'; defaultOpen?: boolean; children?: ReactNode }

export function Tooltip({ content = 'Guardar cambios (Ctrl + S)', placement = 'top', defaultOpen = false, children }: TooltipProps) {
  const c = useGsTheme()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <View style={{ position: 'relative', alignSelf: 'flex-start', alignItems: 'center' }}>
      <Pressable onHoverIn={() => setOpen(true)} onHoverOut={() => setOpen(defaultOpen)} onLongPress={() => setOpen(true)} onPressOut={() => setOpen(defaultOpen)}>
        {children ?? (
          <View style={{ paddingHorizontal: 16, height: 38, borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
            <RNText style={{ fontFamily: FONT, fontSize: 14, fontWeight: '500', color: c.foreground }}>Pasa el cursor</RNText>
          </View>
        )}
      </Pressable>
      {open && (
        <View
          role="tooltip"
          pointerEvents="none"
          style={[
            { position: 'absolute', alignItems: 'center', zIndex: 30, width: 240 },
            placement === 'top' ? { bottom: '100%', marginBottom: 8, flexDirection: 'column' } : { top: '100%', marginTop: 8, flexDirection: 'column-reverse' },
          ]}
        >
          <View style={{ backgroundColor: c.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.md }}>
            <RNText style={{ fontFamily: FONT, fontSize: 12, fontWeight: '500', color: c.primaryForeground, textAlign: 'center' }}>{content}</RNText>
          </View>
          <View style={{ width: 10, height: 10, backgroundColor: c.primary, transform: [{ rotate: '45deg' }], marginTop: placement === 'top' ? -5 : 0, marginBottom: placement === 'top' ? 0 : -5 }} />
        </View>
      )}
    </View>
  )
}
