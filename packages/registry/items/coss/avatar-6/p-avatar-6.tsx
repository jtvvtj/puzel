import { UserIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@reg/coss/avatar/avatar";

export function Avatar6() {
  return (
    <Avatar>
      <AvatarFallback>
        <UserIcon className="size-4" />
      </AvatarFallback>
    </Avatar>
  );
}
