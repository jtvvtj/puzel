import { Button } from "@reg/shadcn/button/button";
import {
  NativeDialog,
  NativeDialogClose,
  NativeDialogContent,
  NativeDialogDescription,
  NativeDialogFooter,
  NativeDialogHeader,
  NativeDialogTitle,
  NativeDialogTrigger,
} from "@reg/uitripled/native-dialog/native-dialog";

export default function NativeDialogDemo() {
  return (
    <NativeDialog>
      <NativeDialogTrigger asChild>
        <Button>Abrir diálogo</Button>
      </NativeDialogTrigger>
      <NativeDialogContent>
        <NativeDialogHeader>
          <NativeDialogTitle>¿Publicar los cambios?</NativeDialogTitle>
          <NativeDialogDescription>
            La nueva versión del sitio quedará visible para todos los visitantes.
          </NativeDialogDescription>
        </NativeDialogHeader>
        <NativeDialogFooter>
          <NativeDialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </NativeDialogClose>
          <NativeDialogClose asChild>
            <Button>Publicar</Button>
          </NativeDialogClose>
        </NativeDialogFooter>
      </NativeDialogContent>
    </NativeDialog>
  );
}
