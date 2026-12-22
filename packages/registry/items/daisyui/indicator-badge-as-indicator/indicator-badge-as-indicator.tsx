export interface IndicatorBadgeAsIndicatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorBadgeAsIndicator({ text = "New", className }: IndicatorBadgeAsIndicatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="indicator">
        <span className="indicator-item badge badge-primary">{text}</span>
        <div className="bg-base-300 grid h-32 w-32 place-items-center">content</div>
      </div>
    </div>
  )
}
