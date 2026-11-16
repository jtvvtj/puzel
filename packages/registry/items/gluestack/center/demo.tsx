import { Center } from '@reg/gluestack/center/center'
import { Text } from '@reg/gluestack/text/text'

export default function CenterDemo() {
  return (
    <Center height={180} style={{ backgroundColor: '#4f46e5', borderRadius: 16, gap: 4 }}>
      <Text size="xl" bold color="#ffffff">Contenido centrado</Text>
      <Text size="sm" color="#c7d2fe">en ambos ejes</Text>
    </Center>
  )
}
