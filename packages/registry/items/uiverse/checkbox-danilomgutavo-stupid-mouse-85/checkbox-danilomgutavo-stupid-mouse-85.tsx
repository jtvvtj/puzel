export interface CheckboxDanilomgutavoStupidMouse85Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxDanilomgutavoStupidMouse85({ className }: CheckboxDanilomgutavoStupidMouse85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-danilomgutavo-stupid-mouse-85 " + className : "puzel-uiverse-checkbox-danilomgutavo-stupid-mouse-85"}
      style={{ display: "contents" }}
    >
      <label className="checkbox-container">
        <input className="custom-checkbox" defaultChecked type="checkbox" />
        {" "}
        <span className="checkmark" />
      </label>
    </div>
  )
}
