import { useEffect, useState } from 'react'
import { Button, Dialog, Portal, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperDialogProps = {
  title?: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  icon?: string
  /** abierto al montar */
  visible?: boolean
}

/** Diálogo modal MD3 (Portal + Dialog) con botón para reabrirlo. */
export function PaperDialog({
  title = '¿Eliminar conversación?',
  message = 'Se borrarán todos los mensajes de este chat. Esta acción no se puede deshacer.',
  confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar',
  icon = 'alert',
  visible = true,
}: PaperDialogProps) {
  const [open, setOpen] = useState(visible)
  useEffect(() => setOpen(visible), [visible])
  const close = () => setOpen(false)
  return (
    <PaperRoot fill surface style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Button mode="contained-tonal" onPress={() => setOpen(true)}>
        Abrir diálogo
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={close} style={{ maxWidth: 380, alignSelf: 'center', width: '90%' }}>
          {icon ? <Dialog.Icon icon={icon} /> : null}
          <Dialog.Title style={icon ? { textAlign: 'center' } : undefined}>{title}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{message}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            {cancelLabel ? <Button onPress={close}>{cancelLabel}</Button> : null}
            <Button onPress={close}>{confirmLabel}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </PaperRoot>
  )
}
