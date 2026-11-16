import { Button } from "@reg/coss/button/button";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@reg/coss/menu/menu";

export function Menu8() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Open menu</MenuTrigger>
      <MenuPopup>
        <MenuItem closeOnClick>Profile</MenuItem>
        <MenuItem closeOnClick>Settings</MenuItem>
        <MenuItem closeOnClick>Log out</MenuItem>
      </MenuPopup>
    </Menu>
  );
}
