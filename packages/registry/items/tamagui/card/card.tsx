import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Card, Image, Text } from 'tamagui'

export type TamaguiCardProps = {
  title?: string
  description?: string
  image?: string
  price?: string
  action?: string
  size?: 'sm' | 'md' | 'lg'
}

/** Card de Tamagui con imagen, encabezado y pie con acciones. */
export function TamaguiCard({
  title = 'Reloj Clásico',
  description = 'Caja de acero, correa de cuero y resistencia al agua de 50 m.',
  image = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=640&q=80',
  price = '$89.990',
  action = 'Agregar al carro',
  size = 'md',
}: TamaguiCardProps) {
  return (
    <TamaguiRoot alignItems="center">
      <Card size={size} width="100%" maxWidth={360} overflow="hidden" borderWidth={1} borderColor="border-color">
        {image ? <Image src={image} width="100%" height={180} objectFit="cover" alt={title} /> : null}
        <Card.Header gap={4}>
          <Text fontSize={18} fontWeight="700" color="color">
            {title}
          </Text>
          <Text fontSize={14} lineHeight={20} color="color-11">
            {description}
          </Text>
        </Card.Header>
        <Card.Footer alignItems="center" justifyContent="space-between" gap={8}>
          <Text fontSize={18} fontWeight="700" color="color">
            {price}
          </Text>
          {action ? (
            <Button size="sm" theme="accent">
              {action}
            </Button>
          ) : null}
        </Card.Footer>
      </Card>
    </TamaguiRoot>
  )
}
