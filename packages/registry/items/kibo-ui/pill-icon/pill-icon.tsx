"use client";

import { Pill, PillIcon } from "@reg/kibo-ui/pill/pill";
import { UsersIcon } from "lucide-react";

const Example = () => (
  <Pill>
    <PillIcon icon={UsersIcon} />
    17 users
  </Pill>
);

export default Example;

export { Example }
