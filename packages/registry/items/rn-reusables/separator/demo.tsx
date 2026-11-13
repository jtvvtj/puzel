import { View } from 'react-native-web'
import { Separator } from '@reg/rn-reusables/separator/separator'
import { Text } from '@reg/rn-reusables/text/text'

export default function SeparatorDemo() {
  return (
    <View style={{ padding: 8, width: '100%' }}>
      <Text variant="large">React Native Reusables</Text>
      <Text variant="muted">Componentes universales al estilo shadcn/ui.</Text>
      <Separator style={{ marginVertical: 14 }} />
      <View style={{ flexDirection: 'row', height: 20, alignItems: 'center', gap: 12 }}>
        <Text variant="small">Blog</Text>
        <Separator orientation="vertical" />
        <Text variant="small">Docs</Text>
        <Separator orientation="vertical" />
        <Text variant="small">Código</Text>
      </View>
    </View>
  )
}
