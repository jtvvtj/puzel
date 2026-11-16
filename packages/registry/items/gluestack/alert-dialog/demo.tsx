import { useState } from 'react'
import { View } from 'react-native-web'
import { AlertDialog } from '@reg/gluestack/alert-dialog/alert-dialog'
import { Button } from '@reg/gluestack/button/button'

export default function AlertDialogDemo() {
  const [open, setOpen] = useState(true)
  return (
    <View style={{ position: 'relative', width: 380, height: 400, alignItems: 'center', justifyContent: 'center', borderRadius: 16, overflow: 'hidden' }}>
      <Button variant="destructive" onPress={() => setOpen(true)}>Eliminar publicación</Button>
      <AlertDialog isOpen={open} onClose={() => setOpen(false)} />
    </View>
  )
}
