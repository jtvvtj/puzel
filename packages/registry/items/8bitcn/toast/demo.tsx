import { Toaster } from "sonner";

import { Button } from "@reg/8bitcn/button/button";
import { Toast, toast } from "@reg/8bitcn/toast/toast";

export default function ToastDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <Toast title="Vista previa: ¡Nivel completado!" />
      <Button onClick={() => toast("¡Partida guardada!")}>Mostrar aviso</Button>
      <Toaster />
    </div>
  );
}
