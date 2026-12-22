export interface SwitchVikramsinghnegiEvilLion15Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchVikramsinghnegiEvilLion15({ text = "Check", className }: SwitchVikramsinghnegiEvilLion15Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-vikramsinghnegi-evil-lion-15 " + className : "puzel-uiverse-switch-vikramsinghnegi-evil-lion-15"}
      style={{ display: "contents" }}
    >
      <div>
        <div className="switch">
          <input type="checkbox" id="switch1" className="switch-check" />
          {" "}
          <label htmlFor="switch1" className="switch-label">{text} <span /></label>
        </div>
      </div>
    </div>
  )
}
