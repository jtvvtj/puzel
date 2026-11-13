import { View } from 'react-native-web'
import { Badge } from '@reg/rn-reusables/badge/badge'

export default function BadgeDemo() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', padding: 8 }}>
      <Badge>Nuevo</Badge>
      <Badge variant="secondary">Envío gratis</Badge>
      <Badge variant="destructive">Agotado</Badge>
      <Badge variant="outline">Beta</Badge>
    </View>
  )
}
