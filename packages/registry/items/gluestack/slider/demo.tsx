import { useState } from 'react'
import { View } from 'react-native-web'
import { Slider } from '@reg/gluestack/slider/slider'
import { Text } from '@reg/gluestack/text/text'

export default function SliderDemo() {
  const [vol, setVol] = useState(65)
  const [price, setPrice] = useState(40)
  return (
    <View style={{ gap: 20, width: 300 }}>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text size="sm" bold>Volumen</Text>
          <Text size="sm" muted>{vol}%</Text>
        </View>
        <Slider defaultValue={vol} onChange={setVol} />
      </View>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text size="sm" bold>Precio máximo</Text>
          <Text size="sm" muted>${price * 1000}</Text>
        </View>
        <Slider defaultValue={price} onChange={setPrice} step={5} color="#4f46e5" size="lg" />
      </View>
    </View>
  )
}
