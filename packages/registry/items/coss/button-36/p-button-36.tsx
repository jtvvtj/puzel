"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useCopyToClipboard } from "./use-copy-to-clipboard";
import { Button } from "@reg/coss/button/button";

export function Button36() {
  const { copyToClipboard, isCopied } = useCopyToClipboard();

  return (
    <Button onClick={() => copyToClipboard("Text copied!")} variant="outline">
      {isCopied ? (
        <>
          <CheckIcon aria-hidden="true" />
          Copied
        </>
      ) : (
        <>
          <CopyIcon aria-hidden="true" />
          Copy
        </>
      )}
    </Button>
  );
}
