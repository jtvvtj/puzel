import { View } from 'react-native-web'
import { ProgressBar, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperProgressBarProps = {
  label?: string
  /** 0 a 1 */
  progress?: number
  indeterminate?: boolean
  color?: string
}

/** Barra de progreso lineal MD3 con etiqueta y porcentaje. */
export function PaperProgressBar({ label = 'Subiendo fotos', progress = 0.64, indeterminate = false, color }: PaperProgressBarProps) {
  return (
    <PaperRoot style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="bodyMedium">{label}</Text>
        {!indeterminate ? <Text variant="bodyMedium">{Math.round(progress * 100)}%</Text> : null}
      </View>
      <ProgressBar progress={progress} indeterminate={indeterminate} color={color || undefined} style={{ borderRadius: 4, height: 6 }} />
    </PaperRoot>
  )
}
