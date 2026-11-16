import { useId } from "react";
import { Label } from "@reg/coss/label/label";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea5() {
  const id = useId();
  return (
    <div className="flex flex-col items-start gap-2">
      <Label htmlFor={id}>Message</Label>
      <Textarea id={id} placeholder="Type your message here" />
    </div>
  );
}
