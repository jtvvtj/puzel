import { FAB } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperFabProps = {
  icon?: string
  label?: string
  size?: 'small' | 'medium' | 'large'
  variant?: 'primary' | 'secondary' | 'tertiary' | 'surface'
  extended?: boolean
}

/** Botón de acción flotante (FAB) MD3. */
export function PaperFab({ icon = 'plus', label = 'Nuevo pedido', size = 'medium', variant = 'primary', extended = true }: PaperFabProps) {
  return (
    <PaperRoot style={{ alignItems: 'center' }}>
      <FAB icon={icon} label={extended ? label : undefined} size={size} variant={variant} onPress={() => {}} accessibilityLabel={label} />
    </PaperRoot>
  )
}
