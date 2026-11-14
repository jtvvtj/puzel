import { View } from 'react-native-web'
import { Icon, type IconName } from '@reg/rn-reusables/icon/icon'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

const NAMES: IconName[] = ['heart', 'star', 'check', 'search', 'settings', 'home', 'mail', 'share', 'download', 'edit', 'info', 'menu']

export default function IconDemo() {
  const c = useRnTheme()
  return (
    <View style={{ width: 320, gap: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {NAMES.map((n) => (
          <View key={n} style={{ width: 66, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: c.border }}>
            <Icon name={n} size={20} />
            <Text variant="muted" style={{ fontSize: 11 }}>{n}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="heart" size={18} color={c.destructive} />
        <Text style={{ fontSize: 14 }}>Te gustan 128 publicaciones</Text>
      </View>
    </View>
  )
}
