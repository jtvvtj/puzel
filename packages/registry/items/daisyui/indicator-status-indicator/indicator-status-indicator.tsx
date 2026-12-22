export interface IndicatorStatusIndicatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorStatusIndicator({ text = "content", className }: IndicatorStatusIndicatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="indicator">
        <span className="indicator-item status status-success" />
        <div className="bg-base-300 grid h-32 w-32 place-items-center">{text}</div>
      </div>
    </div>
  )
}
