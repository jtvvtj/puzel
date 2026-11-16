import { View } from 'react-native-web'
import { Text } from '@reg/rn-reusables/text/text'

export default function TextDemo() {
  return (
    <View style={{ gap: 6, padding: 8 }}>
      <Text variant="h3">Tipografía móvil</Text>
      <Text variant="lead">Un sistema de texto coherente para tus pantallas nativas.</Text>
      <Text variant="p">
        Los variantes siguen la escala de shadcn/ui y se adaptan solos al tema claro u oscuro.
      </Text>
      <Text variant="blockquote">"La buena tipografía es invisible."</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 }}>
        <Text variant="code">npx expo start</Text>
        <Text variant="muted">· actualizado hace 2 min</Text>
      </View>
    </View>
  )
}
