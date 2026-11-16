import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Input, Label, Popover, Text, XStack, YStack } from 'tamagui'

export default function TamaguiPopoverDemo() {
  return (
    <TamaguiRoot alignItems="center" minHeight={260}>
      <Popover defaultOpen placement="bottom" allowFlip>
        <Popover.Trigger asChild>
          <Button theme="accent">Compartir lista</Button>
        </Popover.Trigger>
        <Popover.Content borderWidth={1} borderColor="border-color" boxShadow="lg" width={280}>
          <Popover.Arrow borderWidth={1} borderColor="border-color" />
          <YStack gap={10} alignSelf="stretch">
            <Text fontSize={15} fontWeight="700" color="color">
              Invitar a la lista
            </Text>
            <YStack gap={4}>
              <Label htmlFor="pop-correo" color="color">
                Correo
              </Label>
              <Input id="pop-correo" size="sm" placeholder="amiga@correo.com" />
            </YStack>
            <XStack gap={8} justifyContent="flex-end">
              <Popover.Close asChild>
                <Button size="sm" variant="outlined">
                  Cancelar
                </Button>
              </Popover.Close>
              <Popover.Close asChild>
                <Button size="sm" theme="accent">
                  Enviar
                </Button>
              </Popover.Close>
            </XStack>
          </YStack>
        </Popover.Content>
      </Popover>
    </TamaguiRoot>
  )
}
