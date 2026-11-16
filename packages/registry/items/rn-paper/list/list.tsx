import { List } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperListProps = {
  subheader?: string
  title?: string
  description?: string
  icon?: string
}

/** Sección de lista (List.Section + List.Item) de React Native Paper. */
export function PaperList({ subheader = 'Cuenta', title = 'Notificaciones', description = 'Correo, push y SMS', icon = 'bell' }: PaperListProps) {
  return (
    <PaperRoot surface>
      <List.Section>
        {subheader ? <List.Subheader>{subheader}</List.Subheader> : null}
        <List.Item
          title={title}
          description={description}
          left={(p) => <List.Icon {...p} icon={icon} />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => {}}
        />
        <List.Item title="Privacidad" description="Quién puede ver tu perfil" left={(p) => <List.Icon {...p} icon="lock" />} onPress={() => {}} />
      </List.Section>
    </PaperRoot>
  )
}
