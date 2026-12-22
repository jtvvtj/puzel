import type { CSSProperties } from "react"

export interface CountdownLargeTextWithLabelsUnderProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CountdownLargeTextWithLabelsUnder({ text = "15", className }: CountdownLargeTextWithLabelsUnderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="grid auto-cols-max grid-flow-col gap-5 text-center">
        <div className="flex flex-col">
          <span className="countdown font-mono text-5xl">
            <span style={{ "--value": "15" } as CSSProperties} aria-live="polite" aria-label="15">
              {text}
            </span>
          </span>
          {" "}days
        </div>
        <div className="flex flex-col">
          <span className="countdown font-mono text-5xl">
            <span style={{ "--value": "10" } as CSSProperties} aria-live="polite" aria-label="10">
              10
            </span>
          </span>
          {" "}hours
        </div>
        <div className="flex flex-col">
          <span className="countdown font-mono text-5xl">
            <span style={{ "--value": "24" } as CSSProperties} aria-live="polite" aria-label="24">
              24
            </span>
          </span>
          {" "}min
        </div>
        <div className="flex flex-col">
          <span className="countdown font-mono text-5xl">
            <span style={{ "--value": "59" } as CSSProperties} aria-live="polite" aria-label="59">
              59
            </span>
          </span>
          {" "}sec
        </div>
      </div>
    </div>
  )
}
