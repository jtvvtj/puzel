import { View } from 'react-native-web'
import { Appbar, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperAppbarDemo() {
  return (
    <PaperRoot surface style={{ gap: 16, paddingBottom: 16, borderRadius: 16, overflow: 'hidden' }}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction onPress={() => {}} />
        <Appbar.Content title="Mis pedidos" />
        <Appbar.Action icon="magnify" onPress={() => {}} accessibilityLabel="Buscar" />
        <Appbar.Action icon="dots-vertical" onPress={() => {}} accessibilityLabel="Más opciones" />
      </Appbar.Header>
      <Appbar.Header mode="center-aligned" elevated statusBarHeight={0}>
        <Appbar.Action icon="menu" onPress={() => {}} accessibilityLabel="Menú" />
        <Appbar.Content title="Inicio" />
        <Appbar.Action icon="account-circle" onPress={() => {}} accessibilityLabel="Perfil" />
      </Appbar.Header>
      <View style={{ paddingHorizontal: 16 }}>
        <Text variant="bodyMedium">Tienes 3 pedidos en camino.</Text>
      </View>
      <Appbar style={{ justifyContent: 'space-around' }}>
        <Appbar.Action icon="home" onPress={() => {}} accessibilityLabel="Inicio" />
        <Appbar.Action icon="heart-outline" onPress={() => {}} accessibilityLabel="Favoritos" />
        <Appbar.Action icon="cart" onPress={() => {}} accessibilityLabel="Carrito" />
        <Appbar.Action icon="cog" onPress={() => {}} accessibilityLabel="Ajustes" />
      </Appbar>
    </PaperRoot>
  )
}
