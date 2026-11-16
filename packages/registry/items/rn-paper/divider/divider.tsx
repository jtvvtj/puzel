import { Divider, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperDividerProps = {
  bold?: boolean
  horizontalInset?: boolean
  leftInset?: boolean
}

/** Divisor MD3 entre dos bloques de texto. */
export function PaperDivider({ bold = false, horizontalInset = false, leftInset = false }: PaperDividerProps) {
  return (
    <PaperRoot style={{ gap: 12 }}>
      <Text variant="bodyLarge">Datos personales</Text>
      <Divider bold={bold} horizontalInset={horizontalInset} leftInset={leftInset} />
      <Text variant="bodyLarge">Dirección de despacho</Text>
    </PaperRoot>
  )
}
