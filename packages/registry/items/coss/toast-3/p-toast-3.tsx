"use client";

import { Button } from "@reg/coss/button/button";
import { toastManager } from "@reg/coss/toast/toast";

export function Toast3() {
  return (
    <Button
      onClick={() => {
        toastManager.add({
          description: "Please wait while we process your request.",
          title: "Loading…",
          type: "loading",
        });
      }}
      variant="outline"
    >
      Loading Toast
    </Button>
  );
}
