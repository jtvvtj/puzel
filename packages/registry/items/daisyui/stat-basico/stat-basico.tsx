export interface StatBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StatBasico({ text = "21% more than last month", className }: StatBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="stats shadow">
        <div className="stat">
          <div className="stat-title">Total Page Views</div>
          <div className="stat-value">89,400</div>
          <div className="stat-desc">{text}</div>
        </div>
      </div>
    </div>
  )
}
