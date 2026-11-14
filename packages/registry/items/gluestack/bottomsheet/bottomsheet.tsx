/**
 * BottomSheet — port de gluestack-ui (MIT) a StyleSheet. El original usa
 * @gorhom/bottom-sheet; aquí es una hoja inferior con fondo oscurecido, indicador de arrastre,
 * puntos de anclaje (snap points) y contenido libre. Tocar el indicador alterna entre los
 * puntos de anclaje; tocar el fondo la cierra.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text as RNText, View } from 'react-native-web'
import { FONT, useGsTheme } from '@reg/gluestack/box/tokens'

const Ctx = createContext<{ onClose?: () => void }>({})

export type BottomSheetProps = {
  isOpen?: boolean
  onClose?: () => void
  /** alturas en % del contenedor, de menor a mayor */
  snapPoints?: number[]
  /** índice inicial dentro de snapPoints */
  index?: number
  showBackdrop?: boolean
  children?: ReactNode
}

export function BottomSheet({ isOpen = true, onClose, snapPoints = [45, 85], index = 0, showBackdrop = true, children }: BottomSheetProps) {
  const c = useGsTheme()
  const [snap, setSnap] = useState(Math.min(index, snapPoints.length - 1))
  if (!isOpen) return null
  const pct = snapPoints[snap] ?? 50
  return (
    <Ctx.Provider value={{ onClose }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', zIndex: 50 }}>
        {showBackdrop ? (
          <Pressable aria-label="Cerrar" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.backdrop }} />
        ) : null}
        <View
          role="dialog"
          style={{
            height: `${pct}%`,
            backgroundColor: c.popover,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: c.border,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: -4 },
          }}
        >
          <Pressable
            aria-label="Cambiar altura"
            onPress={() => setSnap((snap + 1) % snapPoints.length)}
            style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 8 }}
          >
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.border }} />
          </Pressable>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 4 }}>{children}</ScrollView>
        </View>
      </View>
    </Ctx.Provider>
  )
}

export function BottomSheetTitle({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return <RNText style={{ fontFamily: FONT, fontSize: 17, fontWeight: '700', color: c.foreground, paddingVertical: 6 }}>{children}</RNText>
}

export function BottomSheetItem({ children, onPress, closeOnPress = true }: { children?: ReactNode; onPress?: () => void; closeOnPress?: boolean }) {
  const c = useGsTheme()
  const { onClose } = useContext(Ctx)
  const [hover, setHover] = useState(false)
  return (
    <Pressable
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={() => {
        onPress?.()
        if (closeOnPress) onClose?.()
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, backgroundColor: hover ? c.accent : 'transparent' }}
    >
      {typeof children === 'string' ? <BottomSheetItemText>{children}</BottomSheetItemText> : children}
    </Pressable>
  )
}

export function BottomSheetItemText({ children }: { children?: ReactNode }) {
  const c = useGsTheme()
  return <RNText style={{ fontFamily: FONT, fontSize: 15, fontWeight: '500', color: c.foreground, flex: 1 }}>{children}</RNText>
}
