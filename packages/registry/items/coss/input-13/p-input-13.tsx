import { useId } from "react";
import { Input } from "@reg/coss/input/input";
import { Label } from "@reg/coss/label/label";

export function Input13() {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        Email <span className="text-destructive">*</span>
      </Label>
      <Input id={id} placeholder="Email" required type="email" />
    </div>
  );
}
