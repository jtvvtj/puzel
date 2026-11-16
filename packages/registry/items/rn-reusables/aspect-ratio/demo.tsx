import { View } from 'react-native-web'
import { AspectRatio } from '@reg/rn-reusables/aspect-ratio/aspect-ratio'
import { Text } from '@reg/rn-reusables/text/text'

export default function AspectRatioDemo() {
  return (
    <View style={{ width: '100%', maxWidth: 360, gap: 8 }}>
      <AspectRatio ratio={16 / 9} style={{ borderRadius: 14 }}>
        <View style={{ flex: 1, backgroundImage: 'linear-gradient(135deg,#6366f1,#ec4899 60%,#f59e0b)', justifyContent: 'flex-end', padding: 16 }}>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>Torres del Paine</Text>
          <Text style={{ color: '#ffffffcc', fontSize: 13 }}>16:9 · portada de destino</Text>
        </View>
      </AspectRatio>
    </View>
  )
}
