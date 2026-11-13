import { View } from 'react-native-web'
import { Image } from '@reg/gluestack/image/image'

export default function ImageDemo() {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 380 }}>
      <Image size="xl" aspectRatio={0.8} src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=480&q=70" alt="Ensalada" />
      <View style={{ gap: 12 }}>
        <Image size="md" rounded="full" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=70" alt="Retrato" />
        <Image size="md" src="https://imagen-que-no-existe.invalid/x.png" alt="Rota" />
      </View>
    </View>
  )
}
