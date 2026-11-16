import { Group, GroupSeparator, GroupText } from "@reg/coss/group/group";
import { Input } from "@reg/coss/input/input";
import { Label } from "@reg/coss/label/label";

export function Group8() {
  return (
    <Group aria-label="Domain input">
      <Input
        aria-label="Domain"
        defaultValue="coss"
        id="domain-suffix"
        type="text"
      />
      <GroupSeparator />
      <GroupText
        render={<Label aria-label="Domain suffix" htmlFor="domain-suffix" />}
      >
        .com
      </GroupText>
    </Group>
  );
}
