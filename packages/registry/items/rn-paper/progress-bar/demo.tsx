import { useEffect, useState } from 'react'
import { View } from 'react-native-web'
import { ActivityIndicator, MD3Colors, ProgressBar, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperProgressDemo() {
  const [p, setP] = useState(0.35)
  useEffect(() => {
    const t = setInterval(() => setP((v) => (v >= 1 ? 0.1 : Math.min(1, v + 0.15))), 1200)
    return () => clearInterval(t)
  }, [])
  return (
    <PaperRoot style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="bodyMedium">Descargando mapa sin conexión</Text>
          <Text variant="bodyMedium">{Math.round(p * 100)}%</Text>
        </View>
        <ProgressBar progress={p} style={{ borderRadius: 4, height: 6 }} />
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="bodyMedium">Sincronizando contactos…</Text>
        <ProgressBar indeterminate color={MD3Colors.tertiary50} />
      </View>
      <View style={{ flexDirection: 'row', gap: 24, alignItems: 'center' }}>
        <ActivityIndicator size="small" />
        <ActivityIndicator />
        <ActivityIndicator size="large" color={MD3Colors.error50} />
      </View>
    </PaperRoot>
  )
}
