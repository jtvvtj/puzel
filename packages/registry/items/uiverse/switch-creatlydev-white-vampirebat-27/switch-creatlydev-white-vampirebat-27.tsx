export interface SwitchCreatlydevWhiteVampirebat27Props {
  /** Clase CSS */
  className?: string
}

export function SwitchCreatlydevWhiteVampirebat27({ className }: SwitchCreatlydevWhiteVampirebat27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-creatlydev-white-vampirebat-27 " + className : "puzel-uiverse-switch-creatlydev-white-vampirebat-27"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" name="check-toggle" id="checkbox" hidden />
      <label htmlFor="checkbox" className="toggle"><div className="toggle__circle" /></label>
    </div>
  )
}
