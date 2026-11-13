import { Textarea } from "@reg/coss/textarea/textarea";

export function Textarea9() {
  return (
    <Textarea
      aria-label="Message"
      className="border-transparent bg-muted shadow-none before:hidden"
      placeholder="Type your message here"
    />
  );
}
