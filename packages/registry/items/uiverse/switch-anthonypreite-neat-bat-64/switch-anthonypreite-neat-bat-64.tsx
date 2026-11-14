export interface SwitchAnthonypreiteNeatBat64Props {
  /** Clase CSS */
  className?: string
}

export function SwitchAnthonypreiteNeatBat64({ className }: SwitchAnthonypreiteNeatBat64Props) {
  return (
    <div
      className={className ? "tgh-uiverse-switch-anthonypreite-neat-bat-64 " + className : "tgh-uiverse-switch-anthonypreite-neat-bat-64"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input className="checkbox" type="checkbox" />
        {" "}
        <span className="slider round" />
      </label>
    </div>
  )
}
