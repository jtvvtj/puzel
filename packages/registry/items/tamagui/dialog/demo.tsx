import { useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Dialog, Input, Label, Text, XStack, YStack } from 'tamagui'

export default function TamaguiDialogDemo() {
  const [open, setOpen] = useState(true)
  const [nombre, setNombre] = useState('Camila Rojas')
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center" gap={8}>
      <Text fontSize={14} color="color-11">
        Perfil de {nombre}
      </Text>
      <Button theme="accent" onPress={() => setOpen(true)}>
        Editar perfil
      </Button>
      <Dialog modal open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay key="overlay" backgroundColor="shadow-color" opacity={0.5} onPress={() => setOpen(false)} />
          <Dialog.Content key="content" width="90%" maxWidth={420} gap={14}>
            <Dialog.Title fontSize={20} fontWeight="700">
              Editar perfil
            </Dialog.Title>
            <Dialog.Description fontSize={14} color="color-11">
              Los cambios se verán en tu perfil público.
            </Dialog.Description>
            <YStack gap={6}>
              <Label htmlFor="dlg-nombre" color="color">
                Nombre
              </Label>
              <Input id="dlg-nombre" defaultValue={nombre} onChangeText={setNombre} />
            </YStack>
            <YStack gap={6}>
              <Label htmlFor="dlg-usuario" color="color">
                Usuario
              </Label>
              <Input id="dlg-usuario" defaultValue="@camila.rojas" />
            </YStack>
            <XStack gap={8} justifyContent="flex-end">
              <Button variant="outlined" onPress={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button theme="accent" onPress={() => setOpen(false)}>
                Guardar
              </Button>
            </XStack>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </TamaguiRoot>
  )
}
