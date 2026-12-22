export interface SwitchJaydipprajapati1910SpicyKangaroo63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchJaydipprajapati1910SpicyKangaroo63({ text = "Check", className }: SwitchJaydipprajapati1910SpicyKangaroo63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-jaydipprajapati1910-spicy-kangaroo-63 " + className : "puzel-uiverse-switch-jaydipprajapati1910-spicy-kangaroo-63"}
      style={{ display: "contents" }}
    >
      <div className="switch">
        <input className="switch-check" id="switch1" type="checkbox" />
        {" "}
        <label className="switch-label" htmlFor="switch1">{text} <span /></label>
      </div>
    </div>
  )
}
