"use client";

import { Button } from "@reg/coss/button/button";
import { toastManager } from "@reg/coss/toast/toast";

export function Toast1({
  title = "Evento creado",
  description = "Lunes, 3 de enero a las 18:00",
  buttonLabel = "Mostrar notificación",
}: {
  title?: string;
  description?: string;
  buttonLabel?: string;
}) {
  return (
    <Button
      onClick={() => {
        toastManager.add({
          description,
          title,
        });
      }}
      variant="outline"
    >
      {buttonLabel}
    </Button>
  );
}
