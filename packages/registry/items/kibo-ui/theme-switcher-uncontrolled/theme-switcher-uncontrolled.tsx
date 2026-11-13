"use client";

import { ThemeSwitcher } from "@reg/kibo-ui/theme-switcher/theme-switcher";

const Example = () => (
  <ThemeSwitcher defaultValue="system" onChange={console.log} />
);

export default Example;

export { Example }
