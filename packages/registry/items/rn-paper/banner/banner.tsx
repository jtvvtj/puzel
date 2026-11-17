import { useEffect, useState } from 'react'
import { Banner } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperBannerProps = {
  message?: string
  icon?: string
  primaryAction?: string
  secondaryAction?: string
  visible?: boolean
}

/** Banner MD3: mensaje destacado con hasta dos acciones. */
export function PaperBanner({
  message = 'Estás sin conexión. Algunos datos pueden no estar actualizados.',
  icon = 'cloud-off-outline',
  primaryAction = 'Reintentar',
  secondaryAction = 'Cerrar',
  visible = true,
}: PaperBannerProps) {
  const [open, setOpen] = useState(visible)
  useEffect(() => setOpen(visible), [visible])
  const actions = [secondaryAction, primaryAction].filter(Boolean).map((label) => ({ label, onPress: () => setOpen(false) }))
  return (
    <PaperRoot>
      <Banner visible={open} icon={icon || undefined} actions={actions}>
        {message}
      </Banner>
    </PaperRoot>
  )
}
