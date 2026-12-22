export interface CheckboxLucaasbreStrongStingray2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxLucaasbreStrongStingray2({ text = "A", className }: CheckboxLucaasbreStrongStingray2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-lucaasbre-strong-stingray-2 " + className : "puzel-uiverse-checkbox-lucaasbre-strong-stingray-2"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="checkbox" />
      <span className="button-menu" />
      <button className="option-a option">{text}</button>
      <button className="option-b option">B</button>
      <button className="option-c option">C</button>
    </div>
  )
}
