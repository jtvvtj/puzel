import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@reg/coss/avatar/avatar";
import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger,
} from "@reg/coss/tooltip/tooltip";

export function Avatar20() {
  return (
    <Tooltip>
      <TooltipTrigger render={<Avatar />}>
        <AvatarImage
          alt="Frida Kahlo"
          src="https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=96&h=96&dpr=2&q=80"
        />
        <AvatarFallback>FK</AvatarFallback>
      </TooltipTrigger>
      <TooltipPopup>Frida Kahlo</TooltipPopup>
    </Tooltip>
  );
}
