import { View } from 'react-native-web'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@reg/rn-reusables/dialog/dialog'
import { Button } from '@reg/rn-reusables/button/button'
import { Input } from '@reg/rn-reusables/input/input'

export default function DialogDemo() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger>
        <Button variant="outline">Editar perfil</Button>
      </DialogTrigger>
      <DialogContent animationType="none">
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>Haz cambios en tu perfil y guarda al terminar.</DialogDescription>
        </DialogHeader>
        <View style={{ gap: 10 }}>
          <Input defaultValue="Camila Vera" />
          <Input defaultValue="@camilav" />
        </View>
        <DialogFooter>
          <DialogClose>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <DialogClose>
            <Button>Guardar</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
