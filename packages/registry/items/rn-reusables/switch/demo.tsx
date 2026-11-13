import { View } from 'react-native-web'
import { Switch } from '@reg/rn-reusables/switch/switch'
import { Label } from '@reg/rn-reusables/label/label'
import { Text } from '@reg/rn-reusables/text/text'

export default function SwitchDemo() {
  const rows = [
    ['Notificaciones push', 'Avisos de pedidos y mensajes', true],
    ['Modo ahorro de datos', 'Carga imágenes en baja calidad', false],
    ['Face ID', 'Desbloquea la app con tu rostro', true],
  ] as const
  return (
    <View style={{ gap: 16, padding: 8, width: '100%' }}>
      {rows.map(([t, d, on]) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label>{t}</Label>
            <Text variant="muted">{d}</Text>
          </View>
          <Switch defaultChecked={on} />
        </View>
      ))}
    </View>
  )
}
