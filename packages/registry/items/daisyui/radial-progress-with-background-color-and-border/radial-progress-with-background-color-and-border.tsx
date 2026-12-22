import type { CSSProperties } from "react"

export interface RadialProgressWithBackgroundColorAndBorderProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadialProgressWithBackgroundColorAndBorder({ text = "70%", className }: RadialProgressWithBackgroundColorAndBorderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div
        className="radial-progress bg-primary text-primary-content border-primary border-4"
        style={{ "--value": "70" } as CSSProperties}
        aria-valuenow={70}
        role="progressbar"
      >
        {text}
      </div>
    </div>
  )
}
