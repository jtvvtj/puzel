import { useState } from 'react'
import { View } from 'react-native-web'
import { Modal, ModalBody, ModalCloseButton, ModalFooter, ModalHeader, ModalTitle } from '@reg/gluestack/modal/modal'
import { Button } from '@reg/gluestack/button/button'

export default function ModalDemo() {
  const [open, setOpen] = useState(true)
  return (
    <View style={{ position: 'relative', width: 380, height: 360, alignItems: 'center', justifyContent: 'center', borderRadius: 16, overflow: 'hidden' }}>
      <Button onPress={() => setOpen(true)}>Invitar al equipo</Button>
      <Modal isOpen={open} onClose={() => setOpen(false)}>
        <ModalHeader>
          <ModalTitle>Invitar al equipo</ModalTitle>
          <ModalCloseButton />
        </ModalHeader>
        <ModalBody>Enviaremos una invitación a laura@estudio.co para que colabore en “Rediseño app”. Podrá editar y comentar.</ModalBody>
        <ModalFooter>
          <Button variant="outline" onPress={() => setOpen(false)}>Cancelar</Button>
          <Button onPress={() => setOpen(false)}>Enviar invitación</Button>
        </ModalFooter>
      </Modal>
    </View>
  )
}
