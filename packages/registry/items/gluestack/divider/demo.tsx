import { View } from 'react-native-web'
import { Divider } from '@reg/gluestack/divider/divider'
import { Text } from '@reg/gluestack/text/text'

export default function DividerDemo() {
  return (
    <View style={{ width: 300, gap: 12 }}>
      <Text bold>Cuenta</Text>
      <Text size="sm" muted>Administra tu perfil y preferencias.</Text>
      <Divider />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 20 }}>
        <Text size="sm">Perfil</Text>
        <Divider orientation="vertical" />
        <Text size="sm">Seguridad</Text>
        <Divider orientation="vertical" />
        <Text size="sm">Pagos</Text>
      </View>
    </View>
  )
}
