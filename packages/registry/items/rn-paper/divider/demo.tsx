import { View } from 'react-native-web'
import { Divider, List } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperDividerDemo() {
  return (
    <PaperRoot surface style={{ borderRadius: 16 }}>
      <List.Item title="Perfil" left={(p) => <List.Icon {...p} icon="account" />} />
      <Divider leftInset />
      <List.Item title="Pagos" left={(p) => <List.Icon {...p} icon="credit-card" />} />
      <Divider leftInset />
      <List.Item title="Direcciones" left={(p) => <List.Icon {...p} icon="map-marker" />} />
      <View style={{ paddingVertical: 8 }}>
        <Divider bold horizontalInset />
      </View>
      <List.Item title="Cerrar sesión" left={(p) => <List.Icon {...p} icon="logout" />} />
    </PaperRoot>
  )
}
