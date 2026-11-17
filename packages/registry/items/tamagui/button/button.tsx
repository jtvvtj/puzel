import { TamaguiRoot } from '@reg/tamagui/provider/provider'
import { Button } from 'tamagui'

export type TamaguiButtonProps = {
  children?: string
  variant?: 'default' | 'outlined' | 'quiet'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  /** sub-tema de color */
  theme?: 'none' | 'accent' | 'brand' | 'red' | 'green' | 'yellow'
  disabled?: boolean
  onPress?: () => void
}

/** Button de Tamagui (skin por defecto) con variantes, tamaños y sub-temas. */
export function TamaguiButton({ children = 'Continuar', variant = 'default', size = 'md', theme = 'accent', disabled = false, onPress }: TamaguiButtonProps) {
  return (
    <TamaguiRoot alignItems="center">
      <Button
        size={size}
        variant={variant === 'default' ? undefined : variant}
        theme={theme === 'none' ? undefined : theme}
        disabled={disabled}
        onPress={onPress}
      >
        {children}
      </Button>
    </TamaguiRoot>
  )
}
