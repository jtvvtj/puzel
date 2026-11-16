/**
 * Dialog — port de React Native Reusables (MIT, Founded Labs) usando el `Modal` de React Native
 * (el original usa @rn-primitives/dialog + portal).
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

const Ctx = createContext<{ open: boolean; setOpen: (o: boolean) => void }>({ open: false, setOpen: () => {} })

export function Dialog({ defaultOpen = false, children }: { defaultOpen?: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return <Ctx.Provider value={{ open, setOpen }}>{children}</Ctx.Provider>
}
export function DialogTrigger({ children }: { children?: ReactNode }) {
  const { setOpen } = useContext(Ctx)
  return <Pressable style={{ alignSelf: 'center' }} onPress={() => setOpen(true)}>{children}</Pressable>
}
export function DialogClose({ children }: { children?: ReactNode }) {
  const { setOpen } = useContext(Ctx)
  return <Pressable onPress={() => setOpen(false)}>{children}</Pressable>
}
export function DialogContent({ children, style, animationType = 'fade' }: { children?: ReactNode; style?: StyleProp<TextStyle>; animationType?: 'none' | 'fade' | 'slide' }) {
  const c = useRnTheme()
  const { open, setOpen } = useContext(Ctx)
  return (
    <Modal transparent visible={open} animationType={animationType} onRequestClose={() => setOpen(false)}>
      <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
        <Pressable onPress={() => {}} style={[styles.content, { backgroundColor: c.background, borderColor: c.border }, style]}>
          {children}
          <Pressable accessibilityLabel="Cerrar" onPress={() => setOpen(false)} style={styles.close}>
            <Text style={{ color: c.mutedForeground, fontSize: 16 }}>✕</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
export function DialogHeader({ children }: { children?: ReactNode }) {
  return <View style={{ gap: 6 }}>{children}</View>
}
export function DialogFooter({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>{children}</View>
}
export function DialogTitle({ children }: { children?: ReactNode }) {
  return <Text style={{ fontSize: 18, fontWeight: '600' }}>{children}</Text>
}
export function DialogDescription({ children }: { children?: ReactNode }) {
  return <Text variant="muted">{children}</Text>
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  content: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: RADIUS.lg, padding: 24, gap: 16, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16 },
  close: { position: 'absolute', top: 14, right: 16, padding: 4 },
})
