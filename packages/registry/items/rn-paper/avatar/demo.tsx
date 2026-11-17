import { View } from 'react-native-web'
import { Avatar, Badge, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperAvatarDemo() {
  return (
    <PaperRoot style={{ gap: 16, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
        <Avatar.Image size={72} source={{ uri: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=80' }} />
        <Avatar.Text size={56} label="CR" />
        <Avatar.Icon size={48} icon="account" />
        <View>
          <Avatar.Text size={40} label="JP" style={{ backgroundColor: '#7d5260' }} />
          <Badge size={16} style={{ position: 'absolute', top: -2, right: -2 }}>
            2
          </Badge>
        </View>
      </View>
      <Text variant="bodyMedium">Camila, Javier y 12 personas más</Text>
    </PaperRoot>
  )
}
