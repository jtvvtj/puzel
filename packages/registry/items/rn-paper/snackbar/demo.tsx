import { useState } from 'react'
import { View } from 'react-native-web'
import { Button, Snackbar, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperSnackbarDemo() {
  const [mensaje, setMensaje] = useState<string | null>('Pedido #4821 confirmado')
  return (
    <PaperRoot fill surface style={{ alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 }}>
      <Text variant="titleMedium">Notificaciones breves</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button mode="contained" onPress={() => setMensaje('Mensaje archivado')}>
          Archivar
        </Button>
        <Button mode="outlined" onPress={() => setMensaje('Sin conexión. Reintentando…')}>
          Simular error
        </Button>
      </View>
      <Snackbar
        visible={mensaje !== null}
        onDismiss={() => setMensaje(null)}
        duration={Number.POSITIVE_INFINITY}
        onIconPress={() => setMensaje(null)}
        action={{ label: 'Deshacer', onPress: () => setMensaje(null) }}
      >
        {mensaje ?? ''}
      </Snackbar>
    </PaperRoot>
  )
}
