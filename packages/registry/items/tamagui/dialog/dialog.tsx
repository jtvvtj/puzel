import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Dialog, XStack } from 'tamagui'

export type TamaguiDialogProps = {
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  open?: boolean
}

/** Diálogo modal de Tamagui (Portal + Overlay + Content) con acciones. */
export function TamaguiDialog({
  title = '¿Cerrar sesión?',
  description = 'Tendrás que volver a ingresar tu correo y contraseña para entrar.',
  confirmLabel = 'Cerrar sesión',
  cancelLabel = 'Cancelar',
  open: openProp = true,
}: TamaguiDialogProps) {
  const [open, setOpen] = useState(openProp)
  useEffect(() => setOpen(openProp), [openProp])
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center">
      <Button onPress={() => setOpen(true)}>Abrir diálogo</Button>
      <Dialog modal open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay key="overlay" backgroundColor="shadow-color" opacity={0.5} onPress={() => setOpen(false)} />
          <Dialog.Content key="content" width="90%" maxWidth={400} gap={12}>
            <Dialog.Title fontSize={20} fontWeight="700">
              {title}
            </Dialog.Title>
            <Dialog.Description fontSize={14} lineHeight={20} color="color-11">
              {description}
            </Dialog.Description>
            <XStack gap={8} justifyContent="flex-end" marginTop={8}>
              {cancelLabel ? (
                <Button variant="outlined" onPress={() => setOpen(false)}>
                  {cancelLabel}
                </Button>
              ) : null}
              <Button theme="red" onPress={() => setOpen(false)}>
                {confirmLabel}
              </Button>
            </XStack>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </TamaguiRoot>
  )
}
