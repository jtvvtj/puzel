import { Group, GroupSeparator, GroupText } from "@reg/coss/group/group";
import { Input } from "@reg/coss/input/input";
import { Label } from "@reg/coss/label/label";

export function Group17() {
  return (
    <Group aria-label="Price input">
      <Input
        aria-label="Enter the amount"
        className="text-right"
        defaultValue="100"
        id="amount"
        type="text"
      />
      <GroupSeparator />
      <GroupText render={<Label aria-label="Currency" htmlFor="amount" />}>
        USD
      </GroupText>
    </Group>
  );
}
