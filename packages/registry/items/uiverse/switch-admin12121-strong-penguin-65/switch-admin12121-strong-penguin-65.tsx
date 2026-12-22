export interface SwitchAdmin12121StrongPenguin65Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchAdmin12121StrongPenguin65({ text = "Power", className }: SwitchAdmin12121StrongPenguin65Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-admin12121-strong-penguin-65 " + className : "puzel-uiverse-switch-admin12121-strong-penguin-65"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input role="switch" type="checkbox" className="switch__input" />
        {" "}
        <span className="switch__bg" />
        {" "}
        <span className="switch__label">{text}</span>
      </label>
    </div>
  )
}
