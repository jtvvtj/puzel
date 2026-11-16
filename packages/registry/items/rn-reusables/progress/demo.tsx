import { useEffect, useState } from 'react'
import { View } from 'react-native-web'
import { Progress } from '@reg/rn-reusables/progress/progress'
import { Text } from '@reg/rn-reusables/text/text'

export default function ProgressDemo() {
  const [v, setV] = useState(13)
  useEffect(() => {
    const t = setTimeout(() => setV(66), 400)
    return () => clearTimeout(t)
  }, [])
  return (
    <View style={{ gap: 8, padding: 8, width: '100%' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="small">Subiendo fotos…</Text>
        <Text variant="muted">{v}%</Text>
      </View>
      <Progress value={v} />
    </View>
  )
}
