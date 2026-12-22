import type { CSSProperties } from "react"

export interface CountdownBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CountdownBasico({ text = "59", className }: CountdownBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="countdown">
        <span style={{ "--value": "59" } as CSSProperties} aria-live="polite" aria-label="59">
          {text}
        </span>
      </span>
    </div>
  )
}
