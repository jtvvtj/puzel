import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Avatar, Text, XStack, YStack } from 'tamagui'

const EQUIPO = [
  { iniciales: 'CR', color: 'blue-200' },
  { iniciales: 'JP', color: 'green-200' },
  { iniciales: 'MS', color: 'orange-200' },
  { iniciales: 'AL', color: 'purple-200' },
]

export default function TamaguiAvatarDemo() {
  return (
    <TamaguiRoot alignItems="center" gap={16}>
      <XStack gap={16} alignItems="center">
        <Avatar circular size={72}>
          <Avatar.Image src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&q=80" width={72} height={72} alt="Camila" />
          <Avatar.Fallback backgroundColor="color-5" />
        </Avatar>
        <Avatar size={56} borderRadius={12}>
          <Avatar.Fallback backgroundColor="color-5" alignItems="center" justifyContent="center">
            <Text fontSize={20} fontWeight="700" color="color">
              TG
            </Text>
          </Avatar.Fallback>
        </Avatar>
      </XStack>
      <YStack alignItems="center" gap={6}>
        <XStack>
          {EQUIPO.map((p, i) => (
            <Avatar key={p.iniciales} circular size={40} marginLeft={i ? -10 : 0} borderWidth={2} borderColor="background">
              <Avatar.Fallback backgroundColor={p.color} alignItems="center" justifyContent="center">
                <Text fontSize={13} fontWeight="700" color="gray-900">
                  {p.iniciales}
                </Text>
              </Avatar.Fallback>
            </Avatar>
          ))}
        </XStack>
        <Text fontSize={13} color="color-11">
          Equipo de diseño · 4 personas
        </Text>
      </YStack>
    </TamaguiRoot>
  )
}
