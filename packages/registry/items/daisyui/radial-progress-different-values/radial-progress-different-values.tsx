import type { CSSProperties } from "react"

export interface RadialProgressDifferentValuesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadialProgressDifferentValues({ text = "100%", className }: RadialProgressDifferentValuesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div
        className="radial-progress"
        style={{ "--value": "0" } as CSSProperties}
        aria-valuenow={0}
        role="progressbar"
      >
        0%
      </div>
      <div
        className="radial-progress"
        style={{ "--value": "20" } as CSSProperties}
        aria-valuenow={20}
        role="progressbar"
      >
        20%
      </div>
      <div
        className="radial-progress"
        style={{ "--value": "60" } as CSSProperties}
        aria-valuenow={60}
        role="progressbar"
      >
        60%
      </div>
      <div
        className="radial-progress"
        style={{ "--value": "80" } as CSSProperties}
        aria-valuenow={80}
        role="progressbar"
      >
        80%
      </div>
      <div
        className="radial-progress"
        style={{ "--value": "100" } as CSSProperties}
        aria-valuenow={100}
        role="progressbar"
      >
        {text}
      </div>
    </div>
  )
}
