import { View } from 'react-native-web'
import { Skeleton, SkeletonText } from '@reg/gluestack/skeleton/skeleton'

export default function SkeletonDemo() {
  return (
    <View style={{ width: 320, gap: 14, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(127,127,127,0.2)' }}>
      <Skeleton height={150} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Skeleton variant="circular" width={40} height={40} />
        <View style={{ flex: 1, gap: 6 }}>
          <Skeleton height={12} width="70%" />
          <Skeleton height={10} width="40%" />
        </View>
      </View>
      <SkeletonText _lines={3} />
    </View>
  )
}
