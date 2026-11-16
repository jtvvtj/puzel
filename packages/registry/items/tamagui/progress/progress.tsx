import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Progress, Text, XStack } from 'tamagui'

export type TamaguiProgressProps = {
  label?: string
  /** 0 a 100 */
  value?: number
  theme?: 'none' | 'accent' | 'brand' | 'green' | 'red'
}

/** Barra de progreso de Tamagui con etiqueta y porcentaje. */
export function TamaguiProgress({ label = 'Perfil completado', value = 72, theme = 'accent' }: TamaguiProgressProps) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <TamaguiRoot gap={8}>
      <XStack justifyContent="space-between">
        <Text fontSize={14} color="color">
          {label}
        </Text>
        <Text fontSize={14} color="color-11">
          {`${Math.round(v)}%`}
        </Text>
      </XStack>
      <Progress value={v} max={100} height={8} backgroundColor="color-4" theme={theme === 'none' ? undefined : theme}>
        <Progress.Indicator backgroundColor="color-9" />
      </Progress>
    </TamaguiRoot>
  )
}
