import { Image, View } from 'react-native-web'
import { Card } from '@reg/gluestack/card/card'
import { Heading } from '@reg/gluestack/heading/heading'
import { Text } from '@reg/gluestack/text/text'
import { Button } from '@reg/gluestack/button/button'

export default function CardDemo() {
  return (
    <Card variant="elevated" style={{ width: 320 }}>
      <Image
        source={{ uri: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=640&q=70' }}
        style={{ height: 170, borderRadius: 10, marginBottom: 6 }}
      />
      <Text size="sm" muted>Accesorios · Envío gratis</Text>
      <Heading size="md">Reloj minimalista Nórdico</Heading>
      <Text size="sm" muted>Caja de acero, correa de cuero y 2 años de garantía.</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <Heading size="lg">$89.990</Heading>
        <Button>Comprar</Button>
      </View>
    </Card>
  )
}
