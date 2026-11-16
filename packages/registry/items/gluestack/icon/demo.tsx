import { View } from 'react-native-web'
import { AddIcon, CheckCircleIcon, Icon, MailIcon, type GsIconName } from '@reg/gluestack/icon/icon'
import { Text } from '@reg/gluestack/text/text'
import { useGsTheme } from '@reg/gluestack/box/tokens'

const NAMES: GsIconName[] = ['add', 'check', 'close', 'search', 'settings', 'mail', 'calendar', 'star', 'favourite', 'edit', 'trash', 'share']

export default function IconDemo() {
  const c = useGsTheme()
  return (
    <View style={{ width: 330, gap: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {NAMES.map((n) => (
          <View key={n} style={{ width: 70, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: c.border }}>
            <Icon name={n} size="lg" />
            <Text size="2xs" muted>{n}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <AddIcon size="sm" color={c.info} />
          <Text size="sm">Agregar</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <MailIcon size="sm" />
          <Text size="sm">3 mensajes</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <CheckCircleIcon size="sm" color={c.success} />
          <Text size="sm">Listo</Text>
        </View>
      </View>
    </View>
  )
}
