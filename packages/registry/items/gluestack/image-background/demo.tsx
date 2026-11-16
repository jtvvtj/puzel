import { View } from 'react-native-web'
import { ImageBackground } from '@reg/gluestack/image-background/image-background'
import { Button } from '@reg/gluestack/button/button'
import { Text } from '@reg/gluestack/text/text'

export default function ImageBackgroundDemo() {
  return (
    <View style={{ width: 360 }}>
      <ImageBackground height={260} overlay={0.4}>
        <Text size="xs" bold color="#e2e8f0">RUTA DESTACADA</Text>
        <Text size="2xl" bold color="#ffffff">Torres del Paine en 5 días</Text>
        <Text size="sm" color="#e2e8f0">Circuito W · 72 km · dificultad media</Text>
        <Button size="sm" variant="secondary" style={{ marginTop: 8 }}>Ver itinerario</Button>
      </ImageBackground>
    </View>
  )
}
