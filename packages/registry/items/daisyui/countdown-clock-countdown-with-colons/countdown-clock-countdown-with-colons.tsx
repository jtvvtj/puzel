import type { CSSProperties } from "react"

export interface CountdownClockCountdownWithColonsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CountdownClockCountdownWithColons({ text = "10", className }: CountdownClockCountdownWithColonsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="countdown font-mono text-2xl">
        <span style={{ "--value": "10" } as CSSProperties} aria-live="polite" aria-label="10">
          {text}
        </span>
        {" "}:{" "}
        <span
          style={{ "--value": "24", "--digits": "2" } as CSSProperties}
          aria-live="polite"
          aria-label="24"
        >
          24
        </span>
        {" "}:{" "}
        <span
          style={{ "--value": "59", "--digits": "2" } as CSSProperties}
          aria-live="polite"
          aria-label="59"
        >
          59
        </span>
      </span>
    </div>
  )
}
