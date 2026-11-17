import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Sheet, Text, YStack } from 'tamagui'

export type TamaguiSheetProps = {
  title?: string
  message?: string
  /** alto del sheet en % de la pantalla */
  snapPoint?: number
  open?: boolean
}

/** Bottom sheet modal de Tamagui (Overlay + Handle + Container) que se puede arrastrar para cerrar. */
export function TamaguiSheet({
  title = 'Compartir ubicación',
  message = 'Tus contactos verán dónde estás durante la próxima hora.',
  snapPoint = 45,
  open: openProp = true,
}: TamaguiSheetProps) {
  const [open, setOpen] = useState(openProp)
  useEffect(() => setOpen(openProp), [openProp])
  return (
    <TamaguiRoot fullHeight surface alignItems="center" justifyContent="center">
      <Button onPress={() => setOpen(true)}>Abrir sheet</Button>
      <Sheet modal open={open} onOpenChange={setOpen} snapPoints={[snapPoint]} dismissOnSnapToBottom zIndex={100_000}>
        <Sheet.Overlay />
        <Sheet.Handle />
        <Sheet.Container>
          <Sheet.Background />
          <YStack padding={20} gap={12}>
            <Text fontSize={18} fontWeight="700" color="color">
              {title}
            </Text>
            <Text fontSize={14} lineHeight={20} color="color-11">
              {message}
            </Text>
            <Button theme="accent" onPress={() => setOpen(false)}>
              Compartir
            </Button>
            <Button variant="outlined" onPress={() => setOpen(false)}>
              Ahora no
            </Button>
          </YStack>
        </Sheet.Container>
      </Sheet>
    </TamaguiRoot>
  )
}
