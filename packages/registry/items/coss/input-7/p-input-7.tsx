import { Button } from "@reg/coss/button/button";
import { Group } from "@reg/coss/group/group";
import { Input } from "@reg/coss/input/input";

export function Input7() {
  return (
    <Group aria-label="Email subscription" className="gap-2">
      <Input
        aria-label="Email"
        className="flex-1"
        placeholder="you@example.com"
        type="email"
      />
      <div>
        <Button variant="outline">Send</Button>
      </div>
    </Group>
  );
}
