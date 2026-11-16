"use client";

import { Button } from "@reg/coss/button/button";
import { toastManager } from "@reg/coss/toast/toast";

const ERROR_TOAST_ID = "coss-demo-error-upsert";

export function Toast11() {
  return (
    <Button
      onClick={() => {
        toastManager.add({
          description:
            "Repeated clicks update this toast; errors use a shake animation.",
          id: ERROR_TOAST_ID,
          title: "Something went wrong",
          type: "error",
        });
      }}
      variant="outline"
    >
      One Error Toast
    </Button>
  );
}
