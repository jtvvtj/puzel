import { Button } from "@reg/coss/button/button";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@reg/coss/menu/menu";

export function Menu2() {
  return (
    <Menu>
      <MenuTrigger openOnHover render={<Button variant="outline" />}>
        Hover me
      </MenuTrigger>
      <MenuPopup>
        <MenuItem>Item one</MenuItem>
        <MenuItem>Item two</MenuItem>
      </MenuPopup>
    </Menu>
  );
}
