export interface SwitchBernardocuevasOldGrasshopper54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchBernardocuevasOldGrasshopper54({ text = "OFF", className }: SwitchBernardocuevasOldGrasshopper54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-bernardocuevas-old-grasshopper-54 " + className : "puzel-uiverse-switch-bernardocuevas-old-grasshopper-54"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" className="cb" />
        {" "}
        <span className="toggle">
          <span className="left">{text}</span>
          {" "}
          <span className="right">ON</span>
        </span>
      </label>
    </div>
  )
}
