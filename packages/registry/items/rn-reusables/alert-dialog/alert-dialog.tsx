/**
 * AlertDialog — port de React Native Reusables (MIT, Founded Labs) usando el `Modal` de
 * React Native (el original usa @rn-primitives/alert-dialog + portal). A diferencia de Dialog,
 * no se cierra al tocar el fondo: el usuario debe elegir Cancelar o la acción.
 */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native-web'
import { Button, type ButtonVariant } from '@reg/rn-reusables/button/button'
import { Text } from '@reg/rn-reusables/text/text'
import { RADIUS, useRnTheme } from '@reg/rn-reusables/text/theme'

const Ctx = createContext<{ open: boolean; setOpen: (o: boolean) => void }>({ open: false, setOpen: () => {} })

export type AlertDialogProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; children?: ReactNode }

export function AlertDialog({ open: openProp, defaultOpen = false, onOpenChange, children }: AlertDialogProps) {
  const [inner, setInner] = useState(defaultOpen)
  const open = openProp ?? inner
  const setOpen = (o: boolean) => {
    setInner(o)
    onOpenChange?.(o)
  }
  return <Ctx.Provider value={{ open, setOpen }}>{children}</Ctx.Provider>
}

export function AlertDialogTrigger({ children }: { children?: ReactNode }) {
  const { setOpen } = useContext(Ctx)
  return (
    <Pressable style={{ alignSelf: 'center' }} onPress={() => setOpen(true)}>
      {children}
    </Pressable>
  )
}

export function AlertDialogContent({ children, style, animationType = 'fade' }: { children?: ReactNode; style?: StyleProp<TextStyle>; animationType?: 'none' | 'fade' | 'slide' }) {
  const c = useRnTheme()
  const { open, setOpen } = useContext(Ctx)
  return (
    <Modal transparent visible={open} animationType={animationType} onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}>
        <View role="alertdialog" aria-modal style={[styles.content, { backgroundColor: c.background, borderColor: c.border }, style]}>
          {children}
        </View>
      </View>
    </Modal>
  )
}

export function AlertDialogHeader({ children }: { children?: ReactNode }) {
  return <View style={{ gap: 8 }}>{children}</View>
}

export function AlertDialogFooter({ children }: { children?: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>{children}</View>
}

export function AlertDialogTitle({ children }: { children?: ReactNode }) {
  return <Text style={{ fontSize: 18, fontWeight: '600' }}>{children}</Text>
}

export function AlertDialogDescription({ children }: { children?: ReactNode }) {
  return <Text variant="muted" style={{ fontSize: 14, lineHeight: 20 }}>{children}</Text>
}

export function AlertDialogAction({ children, onPress, variant = 'default' }: { children?: ReactNode; onPress?: () => void; variant?: ButtonVariant }) {
  const { setOpen } = useContext(Ctx)
  return (
    <Button
      variant={variant}
      onPress={() => {
        onPress?.()
        setOpen(false)
      }}
    >
      {children}
    </Button>
  )
}

export function AlertDialogCancel({ children = 'Cancelar', onPress }: { children?: ReactNode; onPress?: () => void }) {
  const { setOpen } = useContext(Ctx)
  return (
    <Button
      variant="outline"
      onPress={() => {
        onPress?.()
        setOpen(false)
      }}
    >
      {children}
    </Button>
  )
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  content: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: RADIUS.lg, padding: 24, gap: 16, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16 },
})
