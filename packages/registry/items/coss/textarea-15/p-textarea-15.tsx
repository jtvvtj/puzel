import { Button } from "@reg/coss/button/button";
import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea15() {
  return (
    <div className="flex flex-col gap-2">
      <Textarea placeholder="Type your message here" />
      <Button className="self-start">Send</Button>
    </div>
  );
}
