import { View } from 'react-native-web'
import { Badge, BadgeIcon, BadgeText } from '@reg/gluestack/badge/badge'

export default function BadgeDemo() {
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Badge action="success"><BadgeText>Pagado</BadgeText><BadgeIcon as="✓" /></Badge>
        <Badge action="warning">Pendiente</Badge>
        <Badge action="error">Vencido</Badge>
        <Badge action="info">Nuevo</Badge>
        <Badge action="muted">Borrador</Badge>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Badge action="success" variant="outline" size="sm">Activo</Badge>
        <Badge action="info" variant="outline" size="md">Beta</Badge>
        <Badge action="error" variant="outline" size="lg">Agotado</Badge>
      </View>
    </View>
  )
}
