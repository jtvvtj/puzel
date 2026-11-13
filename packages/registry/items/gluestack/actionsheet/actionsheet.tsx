/**
 * Actionsheet — port de gluestack-ui (MIT) a StyleSheet. Hoja inferior con indicador de arrastre,
 * título opcional y lista de acciones con ícono (una puede ser destructiva).
 */
import { Pressable, Text as RNText, View } from 'react-native-web'
import { useState } from 'react'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

export type ActionsheetItem = { label: string; icon?: string; destructive?: boolean; isDisabled?: boolean }

export type ActionsheetProps = {
  isOpen?: boolean
  onClose?: () => void
  onSelect?: (label: string) => void
  title?: string
  items?: ActionsheetItem[]
}

const DEFAULT: ActionsheetItem[] = [
  { label: 'Compartir', icon: '↗' },
  { label: 'Copiar enlace', icon: '⧉' },
  { label: 'Guardar en favoritos', icon: '♡' },
  { label: 'Reportar', icon: '⚑', destructive: true },
]

export function Actionsheet({ isOpen = true, onClose, onSelect, title = 'Opciones', items = DEFAULT }: ActionsheetProps) {
  const c = useGsTheme()
  const [hover, setHover] = useState<number | null>(null)
  if (!isOpen) return null
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 50 }}>
      <Pressable aria-label="Cerrar" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.backdrop }} />
      <View style={{ backgroundColor: c.popover, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10, paddingBottom: 24, paddingHorizontal: 12 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 12 }} />
        {title ? <RNText style={{ fontFamily: FONT, fontSize: 13, fontWeight: '600', color: c.mutedForeground, paddingHorizontal: 12, paddingBottom: 6 }}>{title}</RNText> : null}
        {items.map((it, i) => (
          <Pressable
            key={it.label}
            disabled={it.isDisabled}
            onHoverIn={() => setHover(i)}
            onHoverOut={() => setHover(null)}
            onPress={() => {
              onSelect?.(it.label)
              onClose?.()
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12, paddingVertical: 13, borderRadius: 12, backgroundColor: hover === i ? c.accent : 'transparent', opacity: it.isDisabled ? 0.4 : 1 }}
          >
            <RNText style={{ width: 22, textAlign: 'center', fontFamily: FONT, fontSize: 17, color: it.destructive ? c.error : c.foreground }}>{it.icon ?? '•'}</RNText>
            <RNText style={{ fontFamily: FONT, fontSize: 15, fontWeight: '500', color: it.destructive ? c.error : c.foreground }}>{it.label}</RNText>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
