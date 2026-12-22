export interface SwitchCssbuttonsIoMeanDolphin24Props {
  /** Clase CSS */
  className?: string
}

export function SwitchCssbuttonsIoMeanDolphin24({ className }: SwitchCssbuttonsIoMeanDolphin24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-cssbuttons-io-mean-dolphin-24 " + className : "puzel-uiverse-switch-cssbuttons-io-mean-dolphin-24"}
      style={{ display: "contents" }}
    >
      <div className="toggle-border">
        <input id="one" type="checkbox" />
        {" "}
        <label htmlFor="one"><div className="handle" /></label>
      </div>
    </div>
  )
}
