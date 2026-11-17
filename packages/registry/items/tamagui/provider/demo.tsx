import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Text, XStack } from 'tamagui'

export default function TamaguiRootDemo() {
  return (
    <TamaguiRoot surface padding={20} borderRadius={16} borderWidth={1} borderColor="border-color" gap={12}>
      <Text fontSize={20} fontWeight="700" color="color">
        Tamagui v6
      </Text>
      <Text fontSize={14} lineHeight={20} color="color-11">
        TamaguiRoot crea la config una sola vez y aplica el tema claro u oscuro a todos los componentes.
      </Text>
      <XStack gap={8}>
        <Button theme="accent">Aceptar</Button>
        <Button variant="outlined">Cancelar</Button>
      </XStack>
    </TamaguiRoot>
  )
}
