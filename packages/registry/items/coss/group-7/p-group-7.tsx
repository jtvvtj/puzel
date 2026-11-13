import { Group, GroupSeparator, GroupText } from "@reg/coss/group/group";
import { Input } from "@reg/coss/input/input";
import { Label } from "@reg/coss/label/label";

export function Group7() {
  return (
    <Group aria-label="Domain input">
      <GroupText render={<Label aria-label="Domain" htmlFor="domain" />}>
        https://
      </GroupText>
      <GroupSeparator />
      <Input
        aria-label="Domain"
        defaultValue="coss.com"
        id="domain"
        type="text"
      />
    </Group>
  );
}
