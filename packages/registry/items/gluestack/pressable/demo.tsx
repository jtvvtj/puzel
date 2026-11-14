import { useState } from 'react'
import { View } from 'react-native-web'
import { Pressable } from '@reg/gluestack/pressable/pressable'
import { Text } from '@reg/gluestack/text/text'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export default function PressableDemo() {
  const c = useGsTheme()
  const [count, setCount] = useState(0)
  return (
    <View style={{ width: 320, gap: 12 }}>
      <Pressable onPress={() => setCount(count + 1)} accessibilityLabel="Abrir pedido">
        {({ hovered, pressed }) => (
          <View style={{ gap: 4 }}>
            <Text bold>Pedido #4821</Text>
            <Text size="sm" muted>
              {pressed ? 'Soltar para abrir…' : hovered ? 'Toca para ver el detalle' : 'En camino · llega mañana'}
            </Text>
            <Text size="xs" color={c.info}>Abierto {count} {count === 1 ? 'vez' : 'veces'}</Text>
          </View>
        )}
      </Pressable>
      <Pressable isDisabled>
        <Text bold>Pedido #4790</Text>
        <Text size="sm" muted>Cancelado · no disponible</Text>
      </Pressable>
    </View>
  )
}
