import { View } from 'react-native-web'
import { Textarea } from '@reg/rn-reusables/textarea/textarea'
import { Label } from '@reg/rn-reusables/label/label'
import { Text } from '@reg/rn-reusables/text/text'

export default function TextareaDemo() {
  return (
    <View style={{ gap: 6, padding: 8, width: '100%' }}>
      <Label>Cuéntanos tu experiencia</Label>
      <Textarea placeholder="Escribe tu reseña aquí…" />
      <Text variant="muted">Máximo 500 caracteres.</Text>
    </View>
  )
}
