import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@reg/coss/avatar/avatar";
import { Button } from "@reg/coss/button/button";

export function Button28() {
  return (
    <Button className="rounded-full ps-1">
      <Avatar className="[--avatar-size:--spacing(6)]">
        <AvatarImage
          alt="Luke Tracy"
          src="https://images.unsplash.com/photo-1628157588553-5eeea00af15c?w=128&h=128&dpr=2&q=80"
        />
        <AvatarFallback>LT</AvatarFallback>
      </Avatar>
      @georgelucas
    </Button>
  );
}
