import { ArrowRightIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";

export function Button30() {
  return (
    <Button>
      Get Started
      <ArrowRightIcon
        aria-hidden="true"
        className="in-[[data-slot=button]:hover]:translate-x-0.5 transition-transform"
      />
    </Button>
  );
}
