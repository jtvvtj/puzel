export interface SwitchErcnersoyEvilEel92Props {
  /** Clase CSS */
  className?: string
}

export function SwitchErcnersoyEvilEel92({ className }: SwitchErcnersoyEvilEel92Props) {
  return (
    <div
      className={className ? "tgh-uiverse-switch-ercnersoy-evil-eel-92 " + className : "tgh-uiverse-switch-ercnersoy-evil-eel-92"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input className="ch" type="checkbox" />
        {" "}
        <span className="slider" />
      </label>
    </div>
  )
}
