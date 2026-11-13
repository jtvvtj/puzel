import { useId } from "react";
import { Label } from "@reg/coss/label/label";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea7() {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        Message <span className="text-destructive">*</span>
      </Label>
      <Textarea id={id} placeholder="Type your message here" required />
    </div>
  );
}
