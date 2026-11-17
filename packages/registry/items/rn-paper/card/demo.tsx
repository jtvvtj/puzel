import { Avatar, Button, Card, IconButton, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperCardDemo() {
  return (
    <PaperRoot style={{ gap: 12 }}>
      <Card mode="elevated">
        <Card.Cover source={{ uri: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=640&q=80' }} />
        <Card.Title title="Ensalada mediterránea" subtitle="Receta · 20 min" left={(p) => <Avatar.Icon {...p} icon="food" />} />
        <Card.Content>
          <Text variant="bodyMedium">Tomate, pepino, aceitunas, queso feta y aceite de oliva.</Text>
        </Card.Content>
        <Card.Actions>
          <Button mode="outlined">Guardar</Button>
          <Button mode="contained">Cocinar</Button>
        </Card.Actions>
      </Card>
      <Card mode="outlined">
        <Card.Title
          title="Camila Rojas"
          subtitle="Te envió un archivo"
          left={(p) => <Avatar.Text {...p} label="CR" />}
          right={(p) => <IconButton {...p} icon="dots-vertical" accessibilityLabel="Más opciones" />}
        />
      </Card>
    </PaperRoot>
  )
}
