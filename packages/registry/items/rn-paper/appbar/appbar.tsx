import { Appbar } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperAppbarProps = {
  title?: string
  mode?: 'small' | 'medium' | 'large' | 'center-aligned'
  back?: boolean
  elevated?: boolean
}

/** Barra superior (Appbar.Header) de React Native Paper con acciones. */
export function PaperAppbar({ title = 'Mis pedidos', mode = 'small', back = true, elevated = false }: PaperAppbarProps) {
  return (
    <PaperRoot>
      <Appbar.Header mode={mode} elevated={elevated} statusBarHeight={0}>
        {back ? <Appbar.BackAction onPress={() => {}} /> : null}
        <Appbar.Content title={title} />
        <Appbar.Action icon="magnify" onPress={() => {}} accessibilityLabel="Buscar" />
        <Appbar.Action icon="dots-vertical" onPress={() => {}} accessibilityLabel="Más opciones" />
      </Appbar.Header>
    </PaperRoot>
  )
}
