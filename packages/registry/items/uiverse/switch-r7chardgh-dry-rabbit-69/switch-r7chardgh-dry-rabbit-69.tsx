export interface SwitchR7chardghDryRabbit69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchR7chardghDryRabbit69({ text = "off", className }: SwitchR7chardghDryRabbit69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-r7chardgh-dry-rabbit-69 " + className : "puzel-uiverse-switch-r7chardgh-dry-rabbit-69"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" className="cb" />
        {" "}
        <span className="toggle">
          <span className="left">{text}</span>
          {" "}
          <span className="right">on</span>
        </span>
      </label>
    </div>
  )
}
