import { View } from 'react-native-web'
import { Badge, IconButton } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperBadgeProps = {
  count?: number
  icon?: string
  size?: number
  visible?: boolean
}

/** Badge de React Native Paper sobre un IconButton (contador de notificaciones). */
export function PaperBadge({ count = 3, icon = 'bell-outline', size = 18, visible = true }: PaperBadgeProps) {
  return (
    <PaperRoot style={{ alignItems: 'center' }}>
      <View>
        <IconButton icon={icon} size={28} onPress={() => {}} accessibilityLabel="Notificaciones" />
        <Badge visible={visible} size={size} style={{ position: 'absolute', top: 4, right: 4 }}>
          {count > 99 ? '99+' : count}
        </Badge>
      </View>
    </PaperRoot>
  )
}
