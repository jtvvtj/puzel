import { View } from 'react-native-web'
import { Switch } from '@reg/gluestack/switch/switch'
import { Text } from '@reg/gluestack/text/text'

const rows: [string, string, boolean, string?][] = [
  ['Modo oscuro', 'Usa colores oscuros en la app', true],
  ['Notificaciones push', 'Avisos de pedidos y mensajes', true, '#16a34a'],
  ['Ubicación', 'Mejora las recomendaciones cercanas', false],
]

export default function SwitchDemo() {
  return (
    <View style={{ gap: 18, width: 320 }}>
      {rows.map(([t, d, v, col]) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text bold size="sm">{t}</Text>
            <Text size="xs" muted>{d}</Text>
          </View>
          <Switch defaultValue={v} trackColor={col} />
        </View>
      ))}
    </View>
  )
}
