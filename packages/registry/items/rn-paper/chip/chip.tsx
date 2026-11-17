import { useState } from 'react'
import { Chip } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperChipProps = {
  children?: string
  mode?: 'flat' | 'outlined'
  icon?: string
  selected?: boolean
  closable?: boolean
  elevated?: boolean
}

/** Chip de React Native Paper (filtro, sugerencia o entrada). */
export function PaperChip({ children = 'Vegetariano', mode = 'outlined', icon, selected = false, closable = false, elevated = false }: PaperChipProps) {
  const [on, setOn] = useState(selected)
  return (
    <PaperRoot style={{ alignItems: 'center' }}>
      <Chip
        mode={mode}
        icon={icon || undefined}
        selected={on}
        showSelectedOverlay
        elevated={elevated}
        onPress={() => setOn((v) => !v)}
        onClose={closable ? () => {} : undefined}
      >
        {children}
      </Chip>
    </PaperRoot>
  )
}
