export interface SwitchCosnametvPoliteTurtle80Props {
  /** Clase CSS */
  className?: string
}

export function SwitchCosnametvPoliteTurtle80({ className }: SwitchCosnametvPoliteTurtle80Props) {
  return (
    <div
      className={className ? "tgh-uiverse-switch-cosnametv-polite-turtle-80 " + className : "tgh-uiverse-switch-cosnametv-polite-turtle-80"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <div className="toggle-switch">
          <input id="switch" type="checkbox" />
          {" "}
          <label htmlFor="switch" />
        </div>
      </label>
    </div>
  )
}
