import { View } from 'react-native-web'
import { ImageViewer } from '@reg/gluestack/image-viewer/image-viewer'
import { Text } from '@reg/gluestack/text/text'

export default function ImageViewerDemo() {
  return (
    <View style={{ gap: 10, padding: 8 }}>
      <Text size="sm" bold>Fotos del viaje a la Patagonia</Text>
      <ImageViewer defaultIndex={0} thumbSize={150} />
    </View>
  )
}
