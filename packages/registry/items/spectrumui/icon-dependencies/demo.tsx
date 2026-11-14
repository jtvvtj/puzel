import type * as React from "react";

import { Icons } from "@reg/spectrumui/icon-dependencies/icon-dependencies";

export default function IconsDemo() {
  const entries = Object.entries(Icons) as [string, (props: { className?: string }) => React.ReactNode][];
  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
      {entries.map(([name, Icon]) => (
        <div key={name} className="flex flex-col items-center gap-2 rounded-lg border p-3 text-xs text-muted-foreground">
          <Icon className="size-6 text-foreground" />
          {name}
        </div>
      ))}
    </div>
  );
}
