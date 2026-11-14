import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@reg/rn-reusables/alert-dialog/alert-dialog'
import { Button } from '@reg/rn-reusables/button/button'

export default function AlertDialogDemo() {
  return (
    <AlertDialog defaultOpen>
      <AlertDialogTrigger>
        <Button variant="outline">Eliminar cuenta</Button>
      </AlertDialogTrigger>
      <AlertDialogContent animationType="none">
        <AlertDialogHeader>
          <AlertDialogTitle>¿Seguro que quieres continuar?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción no se puede deshacer. Se eliminará tu cuenta y todos tus proyectos guardados de nuestros servidores.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction variant="destructive">Sí, eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
