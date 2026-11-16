import { useId } from "react";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea10() {
  const id = useId();
  return (
    <Textarea
      aria-label="Read-only text"
      className="read-only:bg-muted"
      defaultValue="This is a read-only textarea"
      id={id}
      readOnly
    />
  );
}
