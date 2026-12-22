import type { CSSProperties } from "react"

export interface RadialProgressCustomSizeAndCustomThicknessProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadialProgressCustomSizeAndCustomThickness({ text = "70%", className }: RadialProgressCustomSizeAndCustomThicknessProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div
        className="radial-progress"
        style={{ "--value": "70", "--size": "12rem", "--thickness": "2px" } as CSSProperties}
        aria-valuenow={70}
        role="progressbar"
      >
        {text}
      </div>
      <div
        className="radial-progress"
        style={{ "--value": "70", "--size": "12rem", "--thickness": "2rem" } as CSSProperties}
        aria-valuenow={70}
        role="progressbar"
      >
        70%
      </div>
    </div>
  )
}
