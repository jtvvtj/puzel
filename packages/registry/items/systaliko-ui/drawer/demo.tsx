import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from './drawer';
import { Button } from '@reg/systaliko-ui/badge/badge';

export default function DrawerDemo() {
  return (
    <Drawer shouldScaleBackground={false}>
      <DrawerTrigger asChild>
        <Button variant="outline">Abrir panel</Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>Objetivo diario</DrawerTitle>
            <DrawerDescription>Define cuántos minutos quieres entrenar cada día.</DrawerDescription>
          </DrawerHeader>
          <div className="p-4 text-center text-5xl font-bold tracking-tight">30 min</div>
          <DrawerFooter>
            <Button>Guardar</Button>
            <DrawerClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
