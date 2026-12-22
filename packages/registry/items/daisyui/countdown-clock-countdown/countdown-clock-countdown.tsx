import type { CSSProperties } from "react"

export interface CountdownClockCountdownProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CountdownClockCountdown({ text = "10", className }: CountdownClockCountdownProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="countdown font-mono text-2xl">
        <span style={{ "--value": "10" } as CSSProperties} aria-live="polite" aria-label="10">
          {text}
        </span>
        {" "}h{" "}
        <span style={{ "--value": "24" } as CSSProperties} aria-live="polite" aria-label="24">24</span>
        {" "}m{" "}
        <span style={{ "--value": "59" } as CSSProperties} aria-live="polite" aria-label="59">59</span>
        {" "}s
      </span>
    </div>
  )
}
