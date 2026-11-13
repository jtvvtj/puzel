import { Button } from "@reg/coss/button/button";
import {
  Menu,
  MenuLinkItem,
  MenuPopup,
  MenuTrigger,
} from "@reg/coss/menu/menu";

export function Menu5() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Open menu</MenuTrigger>
      <MenuPopup>
        <MenuLinkItem render={<a href="/docs" />}>Docs</MenuLinkItem>
        <MenuLinkItem render={<a href="/particles" />}>
          Particles
        </MenuLinkItem>
      </MenuPopup>
    </Menu>
  );
}
