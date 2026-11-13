import { View } from 'react-native-web'
import { Box } from '@reg/gluestack/box/box'
import { Text } from '@reg/gluestack/text/text'

export default function BoxDemo() {
  return (
    <View style={{ gap: 12 }}>
      <Box padding={16} background="card" bordered rounded="xl">
        <Text bold>Caja con borde</Text>
        <Text size="sm" muted>Box es el bloque base de gluestack: un View con atajos de estilo.</Text>
      </Box>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Box padding={16} background="#6366f1" rounded="lg" style={{ flex: 1 }}><Text style={{ color: '#fff' }} bold>Índigo</Text></Box>
        <Box padding={16} background="#10b981" rounded="lg" style={{ flex: 1 }}><Text style={{ color: '#fff' }} bold>Esmeralda</Text></Box>
        <Box padding={16} background="#f59e0b" rounded="lg" style={{ flex: 1 }}><Text style={{ color: '#fff' }} bold>Ámbar</Text></Box>
      </View>
    </View>
  )
}
