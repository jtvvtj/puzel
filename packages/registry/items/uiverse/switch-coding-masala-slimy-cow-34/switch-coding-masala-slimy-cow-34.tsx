export interface SwitchCodingMasalaSlimyCow34Props {
  /** Clase CSS */
  className?: string
}

export function SwitchCodingMasalaSlimyCow34({ className }: SwitchCodingMasalaSlimyCow34Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-coding-masala-slimy-cow-34 " + className : "puzel-uiverse-switch-coding-masala-slimy-cow-34"}
      style={{ display: "contents" }}
    >
      <div className="toggle-switcher">
        <input type="checkbox" id="toggle-switch" className="toggle-input" />
        {" "}
        <label htmlFor="toggle-switch" className="toggle-label" />
      </div>
    </div>
  )
}
