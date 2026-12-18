import * as ImagePicker from 'expo-image-picker'
import { usePreventScreenCapture } from 'expo-screen-capture'
import { Alert, Button, Linking } from 'react-native'

export function Foto({ alElegir }: { alElegir: (uri: string) => void }) {
  usePreventScreenCapture()
  async function tomar() {
    const p = await ImagePicker.requestCameraPermissionsAsync()
    if (!p.granted) return Alert.alert('Sin permiso para la cámara', 'Puedes darlo en los ajustes del teléfono o elegir una foto que ya tengas.', [{ text: 'Abrir ajustes', onPress: () => void Linking.openSettings() }, { text: 'Cancelar' }])
    const r = await ImagePicker.launchCameraAsync()
    if (!r.canceled) alElegir(r.assets[0]!.uri)
  }
  return <Button title="Tomar una foto" onPress={() => void tomar()} />
}
