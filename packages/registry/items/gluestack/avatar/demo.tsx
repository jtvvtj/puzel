import { View } from 'react-native-web'
import { Avatar, AvatarBadge, AvatarFallbackText, AvatarGroup } from '@reg/gluestack/avatar/avatar'

const people = [
  ['Camila Rojas', '#ec4899'],
  ['Diego Muñoz', '#0ea5e9'],
  ['Valentina Soto', '#f59e0b'],
  ['Matías Pérez', '#10b981'],
  ['Josefa Díaz', '#8b5cf6'],
  ['Tomás Silva', '#ef4444'],
] as const

export default function AvatarDemo() {
  return (
    <View style={{ gap: 20, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end' }}>
        <Avatar size="sm" color="#0ea5e9"><AvatarFallbackText>Ana López</AvatarFallbackText></Avatar>
        <Avatar size="md" color="#8b5cf6"><AvatarFallbackText>Bruno Vera</AvatarFallbackText><AvatarBadge /></Avatar>
        <Avatar size="lg" color="#f97316"><AvatarFallbackText>Carla Núñez</AvatarFallbackText><AvatarBadge /></Avatar>
        <Avatar size="xl" color="#111827"><AvatarFallbackText>Daniel Ortiz</AvatarFallbackText><AvatarBadge color="#f59e0b" /></Avatar>
      </View>
      <AvatarGroup max={4}>
        {people.map(([n, c]) => (
          <Avatar key={n} color={c}><AvatarFallbackText>{n}</AvatarFallbackText></Avatar>
        ))}
      </AvatarGroup>
    </View>
  )
}
