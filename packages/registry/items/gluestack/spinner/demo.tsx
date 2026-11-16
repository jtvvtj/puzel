import { View } from 'react-native-web'
import { Spinner } from '@reg/gluestack/spinner/spinner'

export default function SpinnerDemo() {
  return (
    <View style={{ gap: 18, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 24 }}>
        <Spinner />
        <Spinner color="#4f46e5" />
        <Spinner color="#16a34a" size="large" />
        <Spinner color="#dc2626" size="large" />
      </View>
      <Spinner label="Cargando tu feed…" />
    </View>
  )
}
