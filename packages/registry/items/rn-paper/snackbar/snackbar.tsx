import { useEffect, useState } from 'react'
import { Button, Snackbar } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperSnackbarProps = {
  message?: string
  actionLabel?: string
  /** ms; 0 = no se oculta solo */
  duration?: number
  visible?: boolean
}

/** Snackbar MD3 con acción, anclado al borde inferior. */
export function PaperSnackbar({ message = 'Mensaje archivado', actionLabel = 'Deshacer', duration = 0, visible = true }: PaperSnackbarProps) {
  const [open, setOpen] = useState(visible)
  useEffect(() => setOpen(visible), [visible])
  return (
    <PaperRoot fill surface style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Button mode="outlined" onPress={() => setOpen(true)}>
        Mostrar snackbar
      </Button>
      <Snackbar
        visible={open}
        onDismiss={() => setOpen(false)}
        duration={duration > 0 ? duration : Number.POSITIVE_INFINITY}
        action={actionLabel ? { label: actionLabel, onPress: () => setOpen(false) } : undefined}
      >
        {message}
      </Snackbar>
    </PaperRoot>
  )
}
