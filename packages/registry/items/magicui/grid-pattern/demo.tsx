"use client"

import { cn } from "@reg/lib/utils"
import { GridPattern } from "@reg/magicui/grid-pattern/grid-pattern"

export default function GridPatternDemo() {
  return (
    <div className="bg-background relative flex h-full min-h-[360px] w-full flex-col items-center justify-center overflow-hidden rounded-lg border">
      <GridPattern
        squares={[
          [4, 4],
          [5, 1],
          [8, 2],
          [5, 3],
          [5, 5],
          [10, 10],
          [12, 15],
          [15, 10],
          [10, 15],
          [2, 8],
          [13, 6],
        ]}
        className={cn(
          "[mask-image:radial-gradient(400px_circle_at_center,white,transparent)]",
          "inset-x-0 inset-y-[-30%] h-[200%] skew-y-12"
        )}
      />
    </div>
  )
}
