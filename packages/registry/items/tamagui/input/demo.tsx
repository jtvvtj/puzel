import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Input, Label, Text, TextArea, XStack, YStack } from 'tamagui'

export default function TamaguiInputDemo() {
  return (
    <TamaguiRoot gap={14} padding={4}>
      <YStack gap={6}>
        <Label htmlFor="nombre" color="color">
          Nombre
        </Label>
        <Input id="nombre" defaultValue="Camila Rojas" />
      </YStack>
      <YStack gap={6}>
        <Label htmlFor="correo" color="color">
          Correo
        </Label>
        <Input id="correo" placeholder="nombre@correo.com" size="lg" />
      </YStack>
      <XStack gap={8} alignItems="center">
        <Input flex={1} size="sm" placeholder="Código de descuento" />
        <Button size="sm" theme="accent">
          Aplicar
        </Button>
      </XStack>
      <YStack gap={6}>
        <Label htmlFor="mensaje" color="color">
          Mensaje
        </Label>
        <TextArea id="mensaje" placeholder="Cuéntanos en qué te podemos ayudar…" numberOfLines={3} />
        <Text fontSize={12} color="color-11">
          Máximo 500 caracteres.
        </Text>
      </YStack>
    </TamaguiRoot>
  )
}
