/**
 * Modal — port de gluestack-ui (MIT) a StyleSheet. Modal, ModalBackdrop, ModalContent, ModalHeader,
 * ModalBody, ModalFooter y ModalCloseButton. En web se dibuja sobre el contenedor más cercano
 * con `position: relative` (o la ventana), con fondo oscurecido y tarjeta centrada.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { Pressable, Text as RNText, View } from 'react-native-web'
import { FONT, RADIUS, useGsTheme } from '@reg/gluestack/box/tokens'

const Ctx = createContext<{ onClose?: () => void }>({})

export type ModalProps = {
  isOpen?: boolean
  onClose?: () => void
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'full'
  children?: ReactNode
  /** cerrar al tocar el fondo */
  closeOnOverlayClick?: boolean
}

const W = { xs: 260, sm: 300, md: 340, lg: 400, full: '100%' } as const

export function Modal({ isOpen = true, onClose, size = 'md', children, closeOnOverlayClick = true }: ModalProps) {
  const c = useGsTheme()
  if (!isOpen) return null
  return (
    <Ctx.Provider value={{ onClose }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 50 }}>
        <Pressable
          aria-label="Cerrar"
          onPress={closeOnOverlayClick ? onClose : undefined}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.backdrop }}
        />
        <View
          role="dialog"
          aria-modal
          style={{
            width: W[size],
            maxWidth: '100%',
            backgroundColor: c.popover,
            borderRadius: RADIUS.xl,
            borderWidth: 1,
            borderColor: c.border,
            padding: 20,
            gap: 14,
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 12 },
          }}
        >
          {children}
        </View>
      </View>
    </Ctx.Provider>
  )
}

export function ModalHeader({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>{children}</View>
}

export function ModalTitle({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return <RNText role="heading" style={{ fontFamily: FONT, fontSize: 18, fontWeight: '700', color: c.foreground, flex: 1 }}>{children}</RNText>
}

export function ModalCloseButton() {
  const c = useGsTheme()
  const { onClose } = useContext(Ctx)
  return (
    <Pressable aria-label="Cerrar" onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.muted }}>
      <RNText style={{ fontFamily: FONT, color: c.mutedForeground, fontSize: 14 }}>✕</RNText>
    </Pressable>
  )
}

export function ModalBody({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return (
    <View style={{ gap: 8 }}>
      {typeof children === 'string' ? <RNText style={{ fontFamily: FONT, fontSize: 14, lineHeight: 21, color: c.mutedForeground }}>{children}</RNText> : children}
    </View>
  )
}

export function ModalFooter({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>{children}</View>
}
