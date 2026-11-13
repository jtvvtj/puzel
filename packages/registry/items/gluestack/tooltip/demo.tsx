import { Text as RNText, View } from 'react-native-web'
import { Tooltip } from '@reg/gluestack/tooltip/tooltip'

export default function TooltipDemo() {
  return (
    <View style={{ flexDirection: 'row', gap: 32, paddingVertical: 60, alignItems: 'center' }}>
      <Tooltip defaultOpen />
      <Tooltip placement="bottom" content="Se compartirá con tu equipo" defaultOpen>
        <View style={{ backgroundColor: '#4f46e5', paddingHorizontal: 16, height: 38, borderRadius: 8, justifyContent: 'center' }}>
          <RNText style={{ color: '#fff', fontFamily: 'Inter, system-ui', fontSize: 14, fontWeight: '600' }}>Compartir</RNText>
        </View>
      </Tooltip>
    </View>
  )
}
