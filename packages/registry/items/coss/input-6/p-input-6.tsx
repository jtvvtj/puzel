import { useId } from "react";
import { Input } from "@reg/coss/input/input";
import { Label } from "@reg/coss/label/label";

export function Input6() {
  const id = useId();
  return (
    <div className="flex flex-col items-start gap-2">
      <Label htmlFor={id}>Email</Label>
      <Input
        aria-label="Email"
        id={id}
        placeholder="you@example.com"
        type="email"
      />
    </div>
  );
}
