import { useEffect, useState } from 'react'
import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Progress, Spinner, Text, XStack, YStack } from 'tamagui'

function Barra({ titulo, valor, tema }: { titulo: string; valor: number; tema?: string }) {
  return (
    <YStack gap={6}>
      <XStack justifyContent="space-between">
        <Text fontSize={14} color="color">
          {titulo}
        </Text>
        <Text fontSize={14} color="color-11">
          {`${valor}%`}
        </Text>
      </XStack>
      <Progress value={valor} max={100} height={8} backgroundColor="color-4" theme={tema as never}>
        <Progress.Indicator backgroundColor="color-9" />
      </Progress>
    </YStack>
  )
}

export default function TamaguiProgressDemo() {
  const [subida, setSubida] = useState(20)
  useEffect(() => {
    const t = setInterval(() => setSubida((v) => (v >= 100 ? 10 : Math.min(100, v + 15))), 1200)
    return () => clearInterval(t)
  }, [])
  return (
    <TamaguiRoot gap={18} padding={4}>
      <Barra titulo="Subiendo video" valor={subida} tema="accent" />
      <Barra titulo="Almacenamiento usado" valor={83} tema="red" />
      <Barra titulo="Meta de ahorro" valor={45} tema="green" />
      <XStack gap={10} alignItems="center">
        <Spinner size="small" />
        <Text fontSize={14} color="color-11">
          Sincronizando…
        </Text>
      </XStack>
    </TamaguiRoot>
  )
}
