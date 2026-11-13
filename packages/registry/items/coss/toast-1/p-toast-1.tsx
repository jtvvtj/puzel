"use client";

import { Button } from "@reg/coss/button/button";
import { toastManager } from "@reg/coss/toast/toast";

export function Toast1() {
  return (
    <Button
      onClick={() => {
        toastManager.add({
          description: "Monday, January 3rd at 6:00pm",
          title: "Event has been created",
        });
      }}
      variant="outline"
    >
      Default Toast
    </Button>
  );
}
