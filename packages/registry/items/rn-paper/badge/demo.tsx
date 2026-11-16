import { View } from 'react-native-web'
import { Badge, IconButton, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

function ConBadge({ icon, n, label }: { icon: string; n?: number; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <View>
        <IconButton icon={icon} size={26} mode="contained-tonal" onPress={() => {}} accessibilityLabel={label} />
        <Badge visible={n !== 0} size={n === undefined ? 8 : 18} style={{ position: 'absolute', top: 4, right: 4 }}>
          {n}
        </Badge>
      </View>
      <Text variant="labelSmall">{label}</Text>
    </View>
  )
}

export default function PaperBadgeDemo() {
  return (
    <PaperRoot style={{ flexDirection: 'row', gap: 20, justifyContent: 'center' }}>
      <ConBadge icon="message-outline" n={4} label="Chats" />
      <ConBadge icon="bell-outline" label="Avisos" />
      <ConBadge icon="cart" n={120} label="Carrito" />
      <ConBadge icon="email-outline" n={0} label="Correo" />
    </PaperRoot>
  )
}
