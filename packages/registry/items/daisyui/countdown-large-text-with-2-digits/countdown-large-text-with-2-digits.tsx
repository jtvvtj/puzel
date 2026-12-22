import type { CSSProperties } from "react"

export interface CountdownLargeTextWith2DigitsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CountdownLargeTextWith2Digits({ text = "59", className }: CountdownLargeTextWith2DigitsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="countdown font-mono text-6xl">
        <span
          style={{ "--value": "59", "--digits": "2" } as CSSProperties}
          aria-live="polite"
          aria-label="59"
        >
          {text}
        </span>
      </span>
    </div>
  )
}
