import { View } from 'react-native-web'
import { Skeleton } from '@reg/rn-reusables/skeleton/skeleton'

export default function SkeletonDemo() {
  return (
    <View style={{ gap: 18, padding: 8, width: '100%' }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Skeleton width={48} height={48} radius={24} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="70%" />
            <Skeleton width="45%" height={12} />
          </View>
        </View>
      ))}
    </View>
  )
}
