import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Separator, Tabs, Text, XStack, YStack } from 'tamagui'

const MOVIMIENTOS = [
  { glosa: 'Supermercado Líder', monto: '-$24.380' },
  { glosa: 'Transferencia de Javier', monto: '+$15.000' },
  { glosa: 'Metro de Santiago', monto: '-$3.200' },
]

export default function TamaguiTabsDemo() {
  return (
    <TamaguiRoot>
      <Tabs defaultValue="movimientos" orientation="horizontal" flexDirection="column" borderRadius={12} borderWidth={1} borderColor="border-color" overflow="hidden">
        <Tabs.List aria-label="Cuenta">
          <Tabs.Tab value="movimientos" flex={1} activeTheme="accent">
            Movimientos
          </Tabs.Tab>
          <Tabs.Tab value="saldo" flex={1} activeTheme="accent">
            Saldo
          </Tabs.Tab>
          <Tabs.Tab value="tarjetas" flex={1} activeTheme="accent">
            Tarjetas
          </Tabs.Tab>
        </Tabs.List>
        <Separator />
        <Tabs.Content value="movimientos" padding={16} backgroundColor="background" gap={10}>
          {MOVIMIENTOS.map((m) => (
            <XStack key={m.glosa} justifyContent="space-between">
              <Text fontSize={14} color="color">
                {m.glosa}
              </Text>
              <Text fontSize={14} fontWeight="600" color={m.monto.startsWith('+') ? 'green-600' : 'color'}>
                {m.monto}
              </Text>
            </XStack>
          ))}
        </Tabs.Content>
        <Tabs.Content value="saldo" padding={16} backgroundColor="background">
          <YStack gap={4}>
            <Text fontSize={13} color="color-11">
              Saldo disponible
            </Text>
            <Text fontSize={28} fontWeight="700" color="color">
              $482.910
            </Text>
          </YStack>
        </Tabs.Content>
        <Tabs.Content value="tarjetas" padding={16} backgroundColor="background">
          <Text fontSize={14} color="color">
            Visa terminada en 4821 · vence 08/28
          </Text>
        </Tabs.Content>
      </Tabs>
    </TamaguiRoot>
  )
}
