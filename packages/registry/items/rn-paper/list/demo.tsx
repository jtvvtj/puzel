import { useState } from 'react'
import { Avatar, Divider, List } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperListDemo() {
  const [abierto, setAbierto] = useState(true)
  return (
    <PaperRoot surface style={{ borderRadius: 16 }}>
      <List.Section>
        <List.Subheader>Mensajes recientes</List.Subheader>
        <List.Item title="Camila Rojas" description="¿Nos juntamos el viernes?" left={() => <Avatar.Text size={40} label="CR" style={{ marginLeft: 16 }} />} />
        <List.Item title="Equipo de diseño" description="Nuevos íconos listos para revisar" left={(p) => <List.Icon {...p} icon="folder" />} />
        <Divider />
        <List.Accordion
          title="Ajustes"
          left={(p) => <List.Icon {...p} icon="cog" />}
          expanded={abierto}
          onPress={() => setAbierto((a) => !a)}
        >
          <List.Item title="Notificaciones" description="Correo y push" />
          <List.Item title="Idioma" description="Español (Chile)" />
        </List.Accordion>
      </List.Section>
    </PaperRoot>
  )
}
