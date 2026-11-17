import { Button } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperButtonProps = {
  children?: string
  mode?: 'contained' | 'outlined' | 'text' | 'elevated' | 'contained-tonal'
  /** nombre de ícono Material Community (ej. "send", "plus") */
  icon?: string
  disabled?: boolean
  loading?: boolean
  compact?: boolean
  onPress?: () => void
}

/** Button de React Native Paper (MD3) con su provider. */
export function PaperButton({ children = 'Continuar', mode = 'contained', icon, ...rest }: PaperButtonProps) {
  return (
    <PaperRoot style={{ alignItems: 'center' }}>
      <Button mode={mode} icon={icon || undefined} {...rest}>
        {children}
      </Button>
    </PaperRoot>
  )
}
