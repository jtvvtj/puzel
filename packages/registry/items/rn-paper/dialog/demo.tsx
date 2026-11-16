import { useState } from 'react'
import { Button, Dialog, Portal, RadioButton, Text } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

const TONOS = ['Predeterminado', 'Campanas', 'Marimba', 'Silencio']

export default function PaperDialogDemo() {
  const [open, setOpen] = useState(true)
  const [tono, setTono] = useState('Campanas')
  return (
    <PaperRoot fill surface style={{ alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Text variant="bodyMedium">Tono actual: {tono}</Text>
      <Button mode="contained" icon="bell" onPress={() => setOpen(true)}>
        Cambiar tono
      </Button>
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={{ maxWidth: 380, alignSelf: 'center', width: '90%' }}>
          <Dialog.Title>Tono de notificación</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group value={tono} onValueChange={setTono}>
              {TONOS.map((t) => (
                <RadioButton.Item key={t} label={t} value={t} mode="android" />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>Cancelar</Button>
            <Button onPress={() => setOpen(false)}>Aceptar</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </PaperRoot>
  )
}
