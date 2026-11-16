import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button, Separator, Text, XStack, YStack } from 'tamagui'

const STATS = [
  { k: 'Pasos', v: '8.412' },
  { k: 'Km', v: '6,1' },
  { k: 'Kcal', v: '412' },
]

export default function TamaguiStacksDemo() {
  return (
    <TamaguiRoot surface padding={16} gap={14} borderRadius={16} borderWidth={1} borderColor="border-color">
      <XStack alignItems="center" justifyContent="space-between">
        <YStack>
          <Text fontSize={13} color="color-11">
            Hoy, martes
          </Text>
          <Text fontSize={20} fontWeight="700" color="color">
            Actividad diaria
          </Text>
        </YStack>
        <Button size="sm" variant="outlined">
          Ver semana
        </Button>
      </XStack>
      <Separator />
      <XStack gap={10}>
        {STATS.map((s) => (
          <YStack key={s.k} flex={1} padding={12} borderRadius={12} backgroundColor="color-2" alignItems="center" gap={2}>
            <Text fontSize={20} fontWeight="700" color="color">
              {s.v}
            </Text>
            <Text fontSize={12} color="color-11">
              {s.k}
            </Text>
          </YStack>
        ))}
      </XStack>
      <YStack gap={6}>
        <XStack justifyContent="space-between">
          <Text fontSize={13} color="color">
            Meta de pasos
          </Text>
          <Text fontSize={13} color="color-11">
            84 %
          </Text>
        </XStack>
        <XStack height={8} borderRadius={4} backgroundColor="color-4" overflow="hidden">
          <YStack width="84%" theme="accent" backgroundColor="background" />
        </XStack>
      </YStack>
    </TamaguiRoot>
  )
}
