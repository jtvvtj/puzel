import { View } from 'react-native-web'
import { Text } from '@reg/gluestack/text/text'

export default function TextDemo() {
  return (
    <View style={{ gap: 6 }}>
      <Text size="2xl" bold>Texto grande y en negrita</Text>
      <Text size="lg">El diseño es cómo funciona, no solo cómo se ve.</Text>
      <Text italic>Cursiva para énfasis suave</Text>
      <Text underline>Subrayado</Text>
      <Text strikeThrough muted>Precio anterior: $19.990</Text>
      <Text>
        Puedes <Text highlight>resaltar</Text> palabras clave.
      </Text>
      <Text size="xs" muted>Texto pequeño · actualizado hace 2 min</Text>
    </View>
  )
}
