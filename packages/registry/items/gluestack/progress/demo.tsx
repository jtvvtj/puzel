import { View } from 'react-native-web'
import { Progress } from '@reg/gluestack/progress/progress'
import { Text } from '@reg/gluestack/text/text'

const rows: [string, number, string][] = [
  ['Perfil completado', 80, '#16a34a'],
  ['Subiendo fotos', 45, '#0284c7'],
  ['Almacenamiento', 92, '#dc2626'],
]

export default function ProgressDemo() {
  return (
    <View style={{ gap: 16, width: 300 }}>
      {rows.map(([t, v, c]) => (
        <View key={t} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text size="sm" bold>{t}</Text>
            <Text size="sm" muted>{v}%</Text>
          </View>
          <Progress value={v} color={c} size="sm" />
        </View>
      ))}
    </View>
  )
}
