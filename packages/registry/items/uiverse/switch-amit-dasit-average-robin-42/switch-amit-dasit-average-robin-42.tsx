export interface SwitchAmitDasitAverageRobin42Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchAmitDasitAverageRobin42({ text = "Night", className }: SwitchAmitDasitAverageRobin42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-amit-dasit-average-robin-42 " + className : "puzel-uiverse-switch-amit-dasit-average-robin-42"}
      style={{ display: "contents" }}
    >
      <input id="checkbox_toggle" type="checkbox" className="check" />
      <div className="checkbox">
        <label className="slide" htmlFor="checkbox_toggle">
          <label className="toggle" htmlFor="checkbox_toggle" />
          {" "}
          <label className="text" htmlFor="checkbox_toggle">Day</label>
          {" "}
          <label className="text" htmlFor="checkbox_toggle">{text}</label>
        </label>
      </div>
    </div>
  )
}
