import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Card, Image, Text, XStack, YStack } from 'tamagui'

export default function TamaguiCardDemo() {
  return (
    <TamaguiRoot gap={12} alignItems="center">
      <Card width="100%" maxWidth={360} overflow="hidden" borderWidth={1} borderColor="border-color">
        <Image src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=640&q=80" width="100%" height={170} objectFit="cover" alt="Reloj" />
        <Card.Header gap={4}>
          <Text fontSize={12} fontWeight="600" color="color-11" textTransform="uppercase" letterSpacing={1}>
            Nuevo
          </Text>
          <Text fontSize={18} fontWeight="700" color="color">
            Reloj Clásico
          </Text>
          <Text fontSize={14} lineHeight={20} color="color-11">
            Caja de acero y correa de cuero.
          </Text>
        </Card.Header>
        <Card.Footer alignItems="center" justifyContent="space-between">
          <Text fontSize={18} fontWeight="700" color="color">
            $89.990
          </Text>
          <Button size="sm" theme="accent">
            Agregar
          </Button>
        </Card.Footer>
      </Card>
      <Card size="sm" width="100%" maxWidth={360} borderWidth={1} borderColor="border-color" theme="accent">
        <Card.Header>
          <XStack alignItems="center" justifyContent="space-between">
            <YStack gap={2}>
              <Text fontSize={14} fontWeight="600" color="color">
                Envío gratis
              </Text>
              <Text fontSize={13} color="color-11">
                En compras sobre $30.000
              </Text>
            </YStack>
            <Button size="xs" variant="outlined">
              Ver
            </Button>
          </XStack>
        </Card.Header>
      </Card>
    </TamaguiRoot>
  )
}
