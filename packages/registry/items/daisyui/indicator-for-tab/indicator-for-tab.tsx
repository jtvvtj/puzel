export interface IndicatorForTabProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorForTab({ text = "Notifications", className }: IndicatorForTabProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tabs tabs-lift">
        <a className="tab">Messages</a>
        {" "}
        <a className="indicator tab tab-active">
          {text}
          {" "}
          <span className="indicator-item badge">8</span>
        </a>
        {" "}
        <a className="tab">Requests</a>
      </div>
    </div>
  )
}
