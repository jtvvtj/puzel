import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, XStack } from 'tamagui'

export default function TamaguiButtonDemo() {
  return (
    <TamaguiRoot gap={12} padding={8}>
      <XStack gap={8} flexWrap="wrap" alignItems="center">
        <Button theme="accent">Guardar cambios</Button>
        <Button>Predeterminado</Button>
        <Button variant="outlined">Contorno</Button>
        <Button variant="quiet">Discreto</Button>
      </XStack>
      <XStack gap={8} flexWrap="wrap" alignItems="center">
        <Button size="xs">XS</Button>
        <Button size="sm">Pequeño</Button>
        <Button size="lg" theme="brand">
          Grande
        </Button>
        <Button size="xl" theme="green">
          Pagar $12.990
        </Button>
      </XStack>
      <XStack gap={8} flexWrap="wrap" alignItems="center">
        <Button theme="red">Eliminar cuenta</Button>
        <Button disabled>Deshabilitado</Button>
        <Button circular aria-label="Agregar">
          +
        </Button>
      </XStack>
    </TamaguiRoot>
  )
}
