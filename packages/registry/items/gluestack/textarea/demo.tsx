import { View } from 'react-native-web'
import { Textarea } from '@reg/gluestack/textarea/textarea'
import { Text } from '@reg/gluestack/text/text'

export default function TextareaDemo() {
  return (
    <View style={{ gap: 6, width: 320 }}>
      <Text size="sm" bold>Comentarios del pedido</Text>
      <Textarea placeholder="Ej: dejar en conserjería, timbre no funciona…" />
      <Text size="xs" muted>Máximo 300 caracteres.</Text>
    </View>
  )
}
