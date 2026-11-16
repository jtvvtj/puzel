import { View } from 'react-native-web'
import { Button, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperRootDemo() {
  return (
    <PaperRoot surface style={{ padding: 20, borderRadius: 16, gap: 12 }}>
      <Text variant="headlineSmall">Material Design 3</Text>
      <Text variant="bodyMedium">
        PaperRoot aplica el tema claro u oscuro de Material 3 y los íconos a todos los componentes de React Native Paper.
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button mode="contained" icon="check">Aceptar</Button>
        <Button mode="outlined">Cancelar</Button>
      </View>
    </PaperRoot>
  )
}
