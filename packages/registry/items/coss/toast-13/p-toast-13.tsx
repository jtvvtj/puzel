"use client";

import { SaveIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "@reg/coss/button/button";
import { anchoredToastManager } from "@reg/coss/toast/toast";
import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger,
} from "@reg/coss/tooltip/tooltip";

const ANCHORED_SAVE_ERROR_TOAST_ID = "coss-demo-anchored-save-error-toast";

export function Toast13() {
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const toastTimeout = 2000;

  function handleSave() {
    if (!saveButtonRef.current) return;
    anchoredToastManager.add({
      data: {
        tooltipStyle: true,
      },
      id: ANCHORED_SAVE_ERROR_TOAST_ID,
      positionerProps: {
        anchor: saveButtonRef.current,
        sideOffset: 6,
      },
      timeout: toastTimeout,
      title: "Couldn't save draft",
      type: "error",
    });
  }

  return (
    <Tooltip>
      <TooltipTrigger
        delay={0}
        render={
          <Button
            aria-label="Save"
            onClick={handleSave}
            ref={saveButtonRef}
            size="icon"
            variant="outline"
          />
        }
      >
        <SaveIcon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipPopup>
        <p>Save</p>
      </TooltipPopup>
    </Tooltip>
  );
}
