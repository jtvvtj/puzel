export interface SwitchKareemtolanTastySnail21Props {
  /** Clase CSS */
  className?: string
}

export function SwitchKareemtolanTastySnail21({ className }: SwitchKareemtolanTastySnail21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-kareemtolan-tasty-snail-21 " + className : "puzel-uiverse-switch-kareemtolan-tasty-snail-21"}
      style={{ display: "contents" }}
    >
      <label className="toggle-switch">
        <input type="checkbox" />
        {" "}
        <span className="toggle-switch__slider" />
      </label>
    </div>
  )
}
