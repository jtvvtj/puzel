/**
 * Drawer — port de gluestack-ui (MIT) a StyleSheet. Panel que entra desde un borde (izquierda,
 * derecha, arriba o abajo) sobre un fondo oscurecido, con encabezado, cuerpo, pie y botón de
 * cierre. En web se dibuja sobre el contenedor más cercano con `position: relative`.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { Pressable, ScrollView, Text as RNText, View } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

const Ctx = createContext<{ onClose?: () => void }>({})

export type DrawerProps = {
  isOpen?: boolean
  onClose?: () => void
  anchor?: 'left' | 'right' | 'top' | 'bottom'
  size?: 'sm' | 'md' | 'lg' | 'full'
  closeOnOverlayClick?: boolean
  children?: ReactNode
}

const SIZE = { sm: '50%', md: '70%', lg: '85%', full: '100%' } as const

export function Drawer({ isOpen = true, onClose, anchor = 'left', size = 'md', closeOnOverlayClick = true, children }: DrawerProps) {
  const c = useGsTheme()
  if (!isOpen) return null
  const horizontal = anchor === 'left' || anchor === 'right'
  const pos =
    anchor === 'left'
      ? { left: 0, top: 0, bottom: 0, width: SIZE[size], borderRightWidth: 1 }
      : anchor === 'right'
        ? { right: 0, top: 0, bottom: 0, width: SIZE[size], borderLeftWidth: 1 }
        : anchor === 'top'
          ? { top: 0, left: 0, right: 0, height: SIZE[size], borderBottomWidth: 1 }
          : { bottom: 0, left: 0, right: 0, height: SIZE[size], borderTopWidth: 1 }
  return (
    <Ctx.Provider value={{ onClose }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 }}>
        <Pressable
          aria-label="Cerrar"
          onPress={closeOnOverlayClick ? onClose : undefined}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.backdrop }}
        />
        <View
          role="dialog"
          aria-modal
          style={[
            {
              position: 'absolute',
              backgroundColor: c.popover,
              borderColor: c.border,
              padding: 20,
              gap: 16,
              shadowColor: '#000',
              shadowOpacity: 0.25,
              shadowRadius: 24,
              shadowOffset: { width: horizontal ? (anchor === 'left' ? 6 : -6) : 0, height: horizontal ? 0 : anchor === 'top' ? 6 : -6 },
            },
            pos,
          ]}
        >
          {children}
        </View>
      </View>
    </Ctx.Provider>
  )
}

export function DrawerHeader({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>{children}</View>
}

export function DrawerTitle({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return <RNText role="heading" style={{ fontFamily: FONT, fontSize: 18, fontWeight: '700', color: c.foreground, flex: 1 }}>{children}</RNText>
}

export function DrawerCloseButton() {
  const c = useGsTheme()
  const { onClose } = useContext(Ctx)
  return (
    <Pressable aria-label="Cerrar" onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.muted }}>
      <RNText style={{ fontFamily: FONT, color: c.mutedForeground, fontSize: 14 }}>✕</RNText>
    </Pressable>
  )
}

export function DrawerBody({ children }: { children?: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 4 }}>
      {children}
    </ScrollView>
  )
}

export function DrawerFooter({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>{children}</View>
}
