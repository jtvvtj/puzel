import { View } from 'react-native-web'
import { Avatar } from '@reg/rn-reusables/avatar/avatar'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export default function AvatarDemo() {
  const c = useRnTheme()
  return (
    <View style={{ gap: 16, padding: 8 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar fallback="CV" size={48} />
        <View>
          <Text variant="large">Camila Vera</Text>
          <Text variant="muted">Diseñadora de producto</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['JT', 'MA', 'LP', '+4'].map((f, i) => (
          <Avatar key={f} fallback={f} size={36} style={{ marginLeft: i ? -10 : 0, borderWidth: 2, borderColor: c.background }} />
        ))}
      </View>
    </View>
  )
}
