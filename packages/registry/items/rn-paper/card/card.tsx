import { Avatar, Button, Card, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperCardProps = {
  title?: string
  subtitle?: string
  body?: string
  image?: string
  mode?: 'elevated' | 'outlined' | 'contained'
  primaryAction?: string
  secondaryAction?: string
}

/** Card de React Native Paper con portada, título, contenido y acciones. */
export function PaperCard({
  title = 'Ensalada mediterránea',
  subtitle = 'Receta · 20 min',
  body = 'Tomate, pepino, aceitunas, queso feta y aceite de oliva. Ideal para un almuerzo liviano.',
  image = 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=640&q=80',
  mode = 'elevated',
  primaryAction = 'Cocinar',
  secondaryAction = 'Guardar',
}: PaperCardProps) {
  return (
    <PaperRoot>
      <Card mode={mode}>
        {image ? <Card.Cover source={{ uri: image }} /> : null}
        <Card.Title title={title} subtitle={subtitle} left={(p) => <Avatar.Icon {...p} icon="food" />} />
        <Card.Content>
          <Text variant="bodyMedium">{body}</Text>
        </Card.Content>
        <Card.Actions>
          {secondaryAction ? <Button mode="outlined">{secondaryAction}</Button> : null}
          {primaryAction ? <Button mode="contained">{primaryAction}</Button> : null}
        </Card.Actions>
      </Card>
    </PaperRoot>
  )
}
