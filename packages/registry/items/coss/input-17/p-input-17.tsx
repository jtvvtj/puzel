import { useId } from "react";
import { Input } from "@reg/coss/input/input";

export function Input17() {
  const id = useId();
  return (
    <Input
      className="read-only:bg-muted"
      defaultValue="This is a read-only input"
      id={id}
      readOnly
      type="text"
    />
  );
}
