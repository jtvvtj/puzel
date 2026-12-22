import type { CSSProperties } from "react"

export interface RadialProgressBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadialProgressBasico({ text = "70%", className }: RadialProgressBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div
        className="radial-progress"
        style={{ "--value": "70" } as CSSProperties}
        aria-valuenow={70}
        role="progressbar"
      >
        {text}
      </div>
    </div>
  )
}
