import { useState } from 'react'
import { View } from 'react-native-web'
import { Banner, Button, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperBannerDemo() {
  const [visible, setVisible] = useState(true)
  return (
    <PaperRoot surface style={{ borderRadius: 16, overflow: 'hidden' }}>
      <Banner
        visible={visible}
        icon="wifi"
        actions={[
          { label: 'Más tarde', onPress: () => setVisible(false) },
          { label: 'Activar', onPress: () => setVisible(false) },
        ]}
      >
        Activa la sincronización por Wi-Fi para respaldar tus fotos sin gastar datos móviles.
      </Banner>
      <View style={{ padding: 16, gap: 12 }}>
        <Text variant="bodyMedium">Galería · 1.284 fotos</Text>
        {!visible ? (
          <Button mode="outlined" onPress={() => setVisible(true)}>
            Mostrar aviso otra vez
          </Button>
        ) : null}
      </View>
    </PaperRoot>
  )
}
