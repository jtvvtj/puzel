"use client";

import CountBadge from "./count-badge";
import SmoothButton from "@reg/smoothui/smooth-button/smooth-button";
import { Bell } from "lucide-react";
import { useState } from "react";

export default function CountBadgeDemo() {
  const [count, setCount] = useState(5);

  return (
    <div className="flex flex-col items-center gap-6">
      <CountBadge count={count} variant="count">
        <button className="rounded-xl bg-muted p-4" type="button">
          <Bell className="h-8 w-8" />
        </button>
      </CountBadge>

      <div className="flex gap-2">
        <SmoothButton
          onClick={() => setCount((c) => Math.max(0, c - 1))}
          size="icon"
          variant="outline"
        >
          −
        </SmoothButton>
        <SmoothButton
          onClick={() => setCount((c) => c + 1)}
          size="icon"
          variant="outline"
        >
          +
        </SmoothButton>
      </div>
    </div>
  );
}
