import { View } from 'react-native-web'
import { Heading } from '@reg/gluestack/heading/heading'

export default function HeadingDemo() {
  return (
    <View style={{ gap: 8 }}>
      <Heading size="4xl">Hola, mundo</Heading>
      <Heading size="2xl">Tus pedidos</Heading>
      <Heading size="xl">Resumen semanal</Heading>
      <Heading size="lg">Configuración</Heading>
      <Heading size="sm">Sección secundaria</Heading>
    </View>
  )
}
