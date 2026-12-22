export interface SwitchSimontheonlyoneBadMole99Props {
  /** Clase CSS */
  className?: string
}

export function SwitchSimontheonlyoneBadMole99({ className }: SwitchSimontheonlyoneBadMole99Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-simontheonlyone-bad-mole-99 " + className : "puzel-uiverse-switch-simontheonlyone-bad-mole-99"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" />
        {" "}
        <span className="slider" />
        <div className="battery" />
      </label>
    </div>
  )
}
