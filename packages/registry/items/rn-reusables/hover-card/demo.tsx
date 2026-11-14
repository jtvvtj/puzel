import { View } from 'react-native-web'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@reg/rn-reusables/hover-card/hover-card'
import { Avatar } from '@reg/rn-reusables/avatar/avatar'
import { Button } from '@reg/rn-reusables/button/button'
import { Text } from '@reg/rn-reusables/text/text'

export default function HoverCardDemo() {
  return (
    <View style={{ height: 260, width: 340, alignItems: 'center', paddingTop: 8 }}>
      <HoverCard defaultOpen style={{ alignSelf: 'center' }}>
        <HoverCardTrigger>
          <Button variant="link">@expo-chile</Button>
        </HoverCardTrigger>
        <HoverCardContent width={300}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Avatar fallback="EC" size={44} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '600' }}>@expo-chile</Text>
              <Text style={{ fontSize: 14 }}>Comunidad de desarrolladores React Native en Santiago. Meetups mensuales y talleres.</Text>
              <Text variant="muted" style={{ fontSize: 12 }}>Se unió en marzo de 2024</Text>
            </View>
          </View>
        </HoverCardContent>
      </HoverCard>
    </View>
  )
}
