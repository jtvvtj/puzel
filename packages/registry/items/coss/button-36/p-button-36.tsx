"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useCopyToClipboard } from "./use-copy-to-clipboard";
import { Button } from "@reg/coss/button/button";

export function Button36({
  text = "¡Texto copiado!",
  label = "Copiar",
  copiedLabel = "Copiado",
}: {
  text?: string;
  label?: string;
  copiedLabel?: string;
}) {
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  return (
    <Button onClick={() => copyToClipboard(text)} variant="outline">
      {isCopied ? (
        <>
          <CheckIcon aria-hidden="true" />
          {copiedLabel}
        </>
      ) : (
        <>
          <CopyIcon aria-hidden="true" />
          {label}
        </>
      )}
    </Button>
  );
}
