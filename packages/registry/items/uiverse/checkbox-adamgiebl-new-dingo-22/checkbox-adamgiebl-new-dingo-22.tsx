export interface CheckboxAdamgieblNewDingo22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxAdamgieblNewDingo22({ text = "Checkbox", className }: CheckboxAdamgieblNewDingo22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-adamgiebl-new-dingo-22 " + className : "puzel-uiverse-checkbox-adamgiebl-new-dingo-22"}
      style={{ display: "contents" }}
    >
      <label className="checkbox" htmlFor="checkbox1">
        <span className="label">{text}</span>
        {" "}
        <input defaultChecked id="checkbox1" type="checkbox" />
        {" "}
        <span className="checkmark" />
      </label>
    </div>
  )
}
