import type { CSSProperties } from "react"

export interface RadialProgressCustomColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadialProgressCustomColor({ text = "70%", className }: RadialProgressCustomColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div
        className="radial-progress text-primary"
        style={{ "--value": "70" } as CSSProperties}
        aria-valuenow={70}
        role="progressbar"
      >
        {text}
      </div>
    </div>
  )
}
